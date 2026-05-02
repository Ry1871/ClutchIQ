// pages/api/insights/deck-builder.js  (Climb+ only)
import { withAuth } from "../../../lib/auth";
import { validate, DeckBuilderSchema } from "../../../lib/validate";
import { limiters } from "../../../lib/rateLimit";

const SYSTEM = `You are ClutchIQ's AI Deck Builder — an expert Clash Royale deck designer.
Build an optimized deck based on playstyle. Return ONLY valid JSON, no markdown:
{
  "deckName": "Creative name",
  "archetype": "cycle|control|beatdown|bait|siege",
  "avgElixir": 2.8,
  "cards": [{ "name": "Card Name", "cost": 4, "role": "win_condition|support|spell|building|cycle|tank|mini_tank" }],
  "synergyScore": 85, "winConScore": 90, "defenseScore": 72, "metaScore": 78,
  "winCondition": "Explanation of primary win condition",
  "howToPlay": "2-3 sentence guide",
  "strengths": ["vs beatdown"], "weaknesses": ["vs air"],
  "bestSubstitution": { "remove": "Card", "add": "Alternative", "reason": "Why" }
}
Rules: exactly 8 cards, avg elixir 2.5-4.5, must have 1 win condition + spells + defense.`;

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { data, error, status } = validate(DeckBuilderSchema, req.body);
  if (error) return res.status(status).json({ error });

  const { allowed } = limiters.deckBuilder(req.user.id, req.user.subscriptionTier);
  if (!allowed) return res.status(429).json({ error: "Deck builder rate limit reached. Try again in an hour." });

  const prompt = `Playstyle: "${data.playstyle}"\nPreferences: ${data.preferences.join(", ") || "none"}\nBuild an optimized deck.`;

  try {
    const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type":"application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version":"2023-06-01" },
      body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1200, system:SYSTEM, messages:[{ role:"user", content:prompt }] }),
    });
    if (!aiRes.ok) throw new Error(`Anthropic ${aiRes.status}`);
    const aiData = await aiRes.json();
    const text   = aiData.content?.[0]?.text ?? "{}";
    return res.status(200).json(JSON.parse(text.replace(/```json|```/g, "").trim()));
  } catch (err) {
    console.error("[deck-builder]", err.message);
    return res.status(500).json({ error: "Deck generation failed. Please try again." });
  }
}
export default withAuth(handler, "climb");
