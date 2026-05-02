// pages/api/auth/me.js
import { withAuth } from "../../../lib/auth";

async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const u = req.user;
  return res.status(200).json({
    user: {
      id: u.id, email: u.email, name: u.name,
      playerTag: u.playerTag, playerName: u.playerName,
      subscriptionTier: u.subscriptionTier, subscriptionStatus: u.subscriptionStatus,
      currentPeriodEnd: u.currentPeriodEnd, subscriptionEndDate: u.subscriptionEndDate,
      tagLastChangedAt: u.tagLastChangedAt ?? null,
    },
  });
}
export default withAuth(handler);
