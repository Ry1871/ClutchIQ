// pages/api/auth/login.js
import { prisma } from "../../../lib/prisma";
import { verifyPassword, createSession, setSessionCookie } from "../../../lib/auth";
import { validate, LoginSchema } from "../../../lib/validate";
import { limiters } from "../../../lib/rateLimit";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = (req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "unknown")
    .toString().split(",")[0].trim();
  const { allowed } = limiters.login(ip);
  if (!allowed) return res.status(429).json({ error: "Too many login attempts. Wait 15 minutes." });

  const { data, error, status } = validate(LoginSchema, req.body);
  if (error) return res.status(status).json({ error });

  const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  const valid = user?.passwordHash ? await verifyPassword(data.password, user.passwordHash) : false;

  // Same error for both cases — prevents user enumeration
  if (!user || !valid) return res.status(401).json({ error: "Invalid email or password." });

  const token = await createSession(user.id, req);
  setSessionCookie(res, token);

  return res.status(200).json({
    user: {
      id: user.id, email: user.email, name: user.name,
      playerTag: user.playerTag, subscriptionTier: user.subscriptionTier,
      subscriptionStatus: user.subscriptionStatus,
    },
  });
}
