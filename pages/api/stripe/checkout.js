// pages/api/stripe/checkout.js
import { withAuth } from "../../../lib/auth";
import { createCheckoutSession, PRICE_IDS } from "../../../lib/stripe";
import { validate, CheckoutSchema } from "../../../lib/validate";

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { data, error, status } = validate(CheckoutSchema, req.body);
  if (error) return res.status(status).json({ error });

  const user = req.user;
  const tierRank = { free: 0, climb: 1, pro: 2 };

  if (
    tierRank[data.tier] <= tierRank[user.subscriptionTier] &&
    user.subscriptionTier !== "free"
  ) {
    return res.status(400).json({ error: "Use the billing portal to change or downgrade your plan.", code: "USE_PORTAL" });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const session = await createCheckoutSession({
      user,
      tier: data.tier,
      successUrl: `${appUrl}/?upgraded=1&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl:  `${appUrl}/?canceled=1`,
    });
    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("[checkout]", err.message);
    return res.status(500).json({ error: "Failed to create checkout session." });
  }
}

export default withAuth(handler);
