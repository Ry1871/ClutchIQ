// pages/api/stripe/promo-validate.js
// POST — validate a promo code server-side before checkout
// The frontend also validates locally for UX, but this is the authoritative check.
import { withAuth } from "../../../lib/auth";

// ─── Promo Code Registry (source of truth — matches frontend PROMO_CODES) ────
const PROMO_CODES = {
  ELITES1: {
    type:        "free_tier",
    grantedTier: "pro",
    discount:    100,
    description: "Free Pro tier — no card required",
    expires:     null, // never
  },
  GRANDOPEN: {
    type:        "percent_off",
    grantedTier: null, // applied to selected tier
    discount:    10,
    description: "Grand Opening — 10% off any paid plan",
    expires:     null,
  },
};

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { code, tier } = req.body ?? {};
  if (!code) return res.status(400).json({ error: "Code is required." });

  const promo = PROMO_CODES[code.toUpperCase().trim()];
  if (!promo) return res.status(404).json({ valid: false, error: "Invalid promo code." });

  // Check expiry
  if (promo.expires && new Date(promo.expires) < new Date()) {
    return res.status(410).json({ valid: false, error: "This promo code has expired." });
  }

  const selectedTier = tier || "climb";
  const basePrices   = { climb: 5, pro: 10 };
  const basePrice    = basePrices[selectedTier] ?? 0;

  let finalPrice = basePrice;
  let grantedTier = promo.grantedTier ?? selectedTier;

  if (promo.type === "percent_off") {
    finalPrice = parseFloat((basePrice * (1 - promo.discount / 100)).toFixed(2));
  } else if (promo.type === "free_tier") {
    finalPrice  = 0;
    grantedTier = promo.grantedTier;
  }

  return res.status(200).json({
    valid: true,
    promo: {
      code:        code.toUpperCase().trim(),
      type:        promo.type,
      discount:    promo.discount,
      description: promo.description,
    },
    grantedTier,
    finalPrice,
  });
}

export default withAuth(handler);
