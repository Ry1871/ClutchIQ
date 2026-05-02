// pages/api/stripe/webhook.js
// Raw body required — bodyParser disabled below
import { stripe, subscriptionToDbFields } from "../../../lib/stripe";
import { prisma } from "../../../lib/prisma";

export const config = { api: { bodyParser: false } };

async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end",  () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function isProcessed(id) {
  return !!(await prisma.webhookEvent.findUnique({ where: { stripeEventId: id } }));
}

async function markProcessed(id, type, userId) {
  await prisma.webhookEvent.create({ data: { stripeEventId: id, type, userId } });
}

async function findUser(customerId) {
  return prisma.user.findUnique({ where: { stripeCustomerId: customerId } });
}

// ── Handlers ────────────────────────────────────────────────────────────────

async function onCheckoutCompleted(event) {
  const session = event.data.object;
  if (session.mode !== "subscription") return;

  let user = null;
  if (session.metadata?.userId) {
    user = await prisma.user.findUnique({ where: { id: session.metadata.userId } });
  }
  if (!user) user = await findUser(session.customer);
  if (!user) { console.error("[webhook] checkout: user not found"); return; }

  const sub = await stripe.subscriptions.retrieve(session.subscription);
  await prisma.user.update({
    where: { id: user.id },
    data:  { stripeCustomerId: session.customer, ...subscriptionToDbFields(sub) },
  });
}

async function onSubscriptionUpsert(event) {
  const sub  = event.data.object;
  const user = await findUser(sub.customer);
  if (!user) return;

  const fields = subscriptionToDbFields(sub);
  // Revoke access immediately for non-active statuses
  if (!["active", "trialing"].includes(sub.status)) {
    fields.subscriptionTier = "free";
  }
  await prisma.user.update({ where: { id: user.id }, data: fields });
}

async function onSubscriptionDeleted(event) {
  const user = await findUser(event.data.object.customer);
  if (!user) return;
  await prisma.user.update({
    where: { id: user.id },
    data:  { subscriptionTier: "free", subscriptionStatus: "canceled", subscriptionId: null, subscriptionEndDate: new Date() },
  });
}

async function onPaymentFailed(event) {
  const user = await findUser(event.data.object.customer);
  if (!user) return;
  await prisma.user.update({
    where: { id: user.id },
    data:  { subscriptionStatus: "past_due", subscriptionTier: "free" },
  });
}

// ── Main handler ─────────────────────────────────────────────────────────────

export default async function webhookHandler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const sig    = req.headers["stripe-signature"];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return res.status(400).json({ error: "Missing signature" });

  let event;
  try {
    const raw = await getRawBody(req);
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (err) {
    console.error("[webhook] Signature failed:", err.message);
    return res.status(400).json({ error: `Invalid signature: ${err.message}` });
  }

  if (await isProcessed(event.id)) {
    return res.status(200).json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":          await onCheckoutCompleted(event);   break;
      case "customer.subscription.created":
      case "customer.subscription.updated":       await onSubscriptionUpsert(event);  break;
      case "customer.subscription.deleted":       await onSubscriptionDeleted(event); break;
      case "invoice.payment_failed":              await onPaymentFailed(event);       break;
      default: break;
    }
    await markProcessed(event.id, event.type);
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error(`[webhook] Error on ${event.type}:`, err);
    return res.status(500).json({ error: "Processing failed" });
  }
}
