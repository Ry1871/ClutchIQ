// pages/api/stripe/portal.js
import { withAuth } from "../../../lib/auth";
import { createBillingPortalSession } from "../../../lib/stripe";

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!req.user.stripeCustomerId) {
    return res.status(400).json({ error: "No billing account found. Subscribe first.", code: "NO_CUSTOMER" });
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  try {
    const session = await createBillingPortalSession({ user: req.user, returnUrl: `${appUrl}/` });
    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("[portal]", err.message);
    return res.status(500).json({ error: "Failed to open billing portal." });
  }
}
export default withAuth(handler);
