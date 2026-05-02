// lib/validate.js
// Zod schemas — validate all API inputs at the boundary, never trust raw req.body

import { z } from "zod";

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export const RegisterSchema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name:     z.string().max(60).optional(),
});

export const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1, "Password is required"),
});

// ─── PLAYER ───────────────────────────────────────────────────────────────────
export const PlayerTagSchema = z.object({
  tag: z
    .string()
    .transform((v) => v.trim().toUpperCase().replace(/\s/g, ""))
    .transform((v) => (v.startsWith("#") ? v : "#" + v))
    .refine((v) => /^#[0-9PYLQGRJCUV]{3,12}$/.test(v), {
      message: "Invalid player tag — use letters/numbers only e.g. #2PP",
    }),
});

// ─── STRIPE ───────────────────────────────────────────────────────────────────
export const CheckoutSchema = z.object({
  tier: z.enum(["climb", "pro"], {
    errorMap: () => ({ message: "Tier must be 'climb' or 'pro'" }),
  }),
});

// ─── INSIGHTS ─────────────────────────────────────────────────────────────────
export const GhostCoachSchema = z.object({
  profile:      z.object({}).passthrough(),
  battles:      z.array(z.object({}).passthrough()).optional(),
  deckAnalysis: z.object({}).passthrough().optional(),
});

export const DeckBuilderSchema = z.object({
  playstyle:   z.string().min(10, "Describe your playstyle in at least 10 characters").max(500),
  preferences: z.array(z.string()).max(10).optional().default([]),
});

// ─── TAG CHANGE ───────────────────────────────────────────────────────────────
export const TagChangeSchema = z.object({
  tag: z
    .string()
    .transform((v) => v.trim().toUpperCase().replace(/\s/g, ""))
    .transform((v) => (v.startsWith("#") ? v : "#" + v))
    .refine((v) => /^#[0-9PYLQGRJCUV]{3,12}$/.test(v), {
      message: "Invalid player tag format",
    }),
});

// ─── HELPER ───────────────────────────────────────────────────────────────────
/**
 * Validate req.body against a Zod schema.
 * Returns { data } on success or { error, status } on failure.
 */
export function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.errors.map((e) => e.message).join(", ");
    return { error: message, status: 400 };
  }
  return { data: result.data };
}
