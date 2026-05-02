// pages/api/auth/logout.js
import { prisma } from "../../../lib/prisma";
import { clearSessionCookie } from "../../../lib/auth";
import { parse } from "cookie";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const token = parse(req.headers.cookie ?? "")["clutchiq_session"];
  if (token) await prisma.session.deleteMany({ where: { token } }).catch(() => {});
  clearSessionCookie(res);
  return res.status(200).json({ ok: true });
}
