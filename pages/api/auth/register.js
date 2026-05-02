// pages/api/auth/register.js
import { prisma } from "../../../lib/prisma";
import { hashPassword, createSession, setSessionCookie } from "../../../lib/auth";
import { validate, RegisterSchema } from "../../../lib/validate";
import { limiters } from "../../../lib/rateLimit";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = (req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "unknown")
    .toString().split(",")[0].trim();
  const { allowed } = limiters.register(ip);
  if (!allowed) return res.status(429).json({ error: "Too many attempts. Try again later." });

  const { data, error, status } = validate(RegisterSchema, req.body);
  if (error) return res.status(status).json({ error });

  const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) return res.status(409).json({ error: "An account with that email already exists." });

  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: { email: data.email.toLowerCase(), passwordHash, name: data.name?.trim() || null },
  });

  const token = await createSession(user.id, req);
  setSessionCookie(res, token);

  return res.status(201).json({
    user: { id: user.id, email: user.email, name: user.name, subscriptionTier: user.subscriptionTier },
  });
}
