// lib/auth.js — Production auth with bcryptjs

import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import { serialize, parse } from "cookie";
import { randomBytes } from "crypto";

const SESSION_COOKIE  = "clutchiq_session";
const SESSION_TTL_DAYS = 30;
const BCRYPT_ROUNDS   = 12;

// ─── PASSWORD ─────────────────────────────────────────────────────────────────
export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// ─── SESSION ──────────────────────────────────────────────────────────────────
export async function createSession(userId, req) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_TTL_DAYS);

  await prisma.session.create({
    data: {
      userId, token, expiresAt,
      userAgent:  req.headers["user-agent"] ?? null,
      ipAddress: (req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? null)
        ?.toString().split(",")[0].trim() ?? null,
    },
  });
  return token;
}

export function setSessionCookie(res, token) {
  res.setHeader("Set-Cookie", serialize(SESSION_COOKIE, token, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: "lax",
    path:     "/",
    maxAge:   60 * 60 * 24 * SESSION_TTL_DAYS,
  }));
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", serialize(SESSION_COOKIE, "", {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: "lax",
    path:     "/",
    maxAge:   0,
  }));
}

// ─── GET CURRENT USER ─────────────────────────────────────────────────────────
export async function getCurrentUser(req) {
  const cookies = parse(req.headers.cookie ?? "");
  const token   = cookies[SESSION_COOKIE];
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where:   { token },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { token } }).catch(() => {});
    return null;
  }
  return session.user;
}

// ─── ROUTE GUARD ──────────────────────────────────────────────────────────────
const TIER_RANK = { free: 0, climb: 1, pro: 2 };

export function withAuth(handler, minimumTier = null) {
  return async (req, res) => {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized", code: "AUTH_REQUIRED" });

    if (minimumTier) {
      const userRank     = TIER_RANK[user.subscriptionTier] ?? 0;
      const requiredRank = TIER_RANK[minimumTier]           ?? 0;
      const isActive     = ["active", "trialing"].includes(user.subscriptionStatus);

      if (userRank < requiredRank || (userRank > 0 && !isActive)) {
        return res.status(403).json({
          error: "Subscription required", code: "TIER_REQUIRED",
          required: minimumTier, current: user.subscriptionTier,
        });
      }
    }

    req.user = user;
    return handler(req, res);
  };
}
