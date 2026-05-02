// pages/api/player/tag-change.js
// POST — change player tag with 30-day lock for non-Pro users
import { withAuth } from "../../../lib/auth";
import { validate, TagChangeSchema } from "../../../lib/validate";
import { prisma } from "../../../lib/prisma";

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { data, error, status } = validate(TagChangeSchema, req.body);
  if (error) return res.status(status).json({ error });

  const user = req.user;
  const tag  = data.tag;

  // Enforce 30-day lock for non-Pro users
  if (user.subscriptionTier !== "pro" && user.tagLastChangedAt) {
    const daysSince =
      (Date.now() - new Date(user.tagLastChangedAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 30) {
      const daysLeft = Math.ceil(30 - daysSince);
      return res.status(403).json({
        error: `Tag locked for ${daysLeft} more day${daysLeft === 1 ? "" : "s"}. Upgrade to Pro to change anytime.`,
        code: "TAG_LOCKED",
        daysLeft,
      });
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data:  { playerTag: tag, tagLastChangedAt: new Date() },
  });

  return res.status(200).json({ ok: true, tag });
}

export default withAuth(handler);
