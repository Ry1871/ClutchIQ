// lib/stripe.js
// Stripe helpers — checkout sessions, customer portal, tier utilities

import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-04-10",
  telemetry: false,
});

// ─── PRICE IDs ───────────────────────────────────────────────────────────────
// Set these in your .env after creating products in Stripe dashboard

export const PRICE_IDS = {
  climb: process.env.STRIPE_PRICE_CLIMB, // $5/month
  pro: process.env.STRIPE_PRICE_PRO,     // $7/month
};

// ─── TIER HELPERS ────────────────────────────────────────────────────────────

export function tierFromPriceId(priceId) {
  if (priceId === PRICE_IDS.climb) return "climb";
  if (priceId === PRICE_IDS.pro)   return "pro";
  return "free";
}

export function tierRank(tier) {
  return { free: 0, climb: 1, pro: 2 }[tier] ?? 0;
}

export function hasAccess(userTier, requiredTier) {
  return tierRank(userTier) >= tierRank(requiredTier);
}

// ─── CREATE / GET STRIPE CUSTOMER ────────────────────────────────────────────

export async function getOrCreateStripeCustomer(user) {
  if (user.stripeCustomerId) {
    return user.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name ?? undefined,
    metadata: { userId: user.id },
  });

  // Persist immediately so we never double-create
  const { prisma } = await import("./prisma");
  await prisma.user.update({
    where: { id: user.id },
    data: { stripeCustomerId: customer.id },
  });

  return customer.id;
}

// ─── CHECKOUT SESSION ────────────────────────────────────────────────────────

export async function createCheckoutSession({ user, tier, successUrl, cancelUrl }) {
  const priceId = PRICE_IDS[tier];
  if (!priceId) throw new Error(`Unknown tier: ${tier}`);

  const customerId = await getOrCreateStripeCustomer(user);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    allow_promotion_codes: true,
    subscription_data: {
      metadata: {
        userId: user.id,
        tier,
      },
    },
    metadata: {
      userId: user.id,
      tier,
    },
  });

  return session;
}

// ─── CUSTOMER PORTAL ─────────────────────────────────────────────────────────

export async function createBillingPortalSession({ user, returnUrl }) {
  const customerId = await getOrCreateStripeCustomer(user);

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });

  return session;
}

// ─── SUBSCRIPTION STATUS SYNC ────────────────────────────────────────────────

/**
 * Given a Stripe subscription object, return the db fields to upsert.
 * Called from webhook handler.
 */
export function subscriptionToDbFields(sub) {
  const priceId = sub.items?.data?.[0]?.price?.id ?? null;
  const tier = tierFromPriceId(priceId);

  return {
    subscriptionId: sub.id,
    subscriptionTier: tier,
    subscriptionStatus: sub.status,           // Stripe status maps to our enum
    currentPeriodStart: new Date(sub.current_period_start * 1000),
    currentPeriodEnd:   new Date(sub.current_period_end   * 1000),
    subscriptionEndDate: sub.cancel_at
      ? new Date(sub.cancel_at * 1000)
      : sub.ended_at
      ? new Date(sub.ended_at * 1000)
      : null,
  };
}
