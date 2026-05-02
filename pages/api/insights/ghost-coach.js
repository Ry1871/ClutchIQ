// pages/api/insights/ghost-coach.js  (Climb+ only)
import { withAuth } from "../../../lib/auth";
import { validate, GhostCoachSchema } from "../../../lib/validate";
import { limiters } from "../../../lib/rateLimit";

const SYSTEM = `You are Ghost Coach, an expert Clash Royale performance analyst inside ClutchIQ.
Analyze player data and give sharp, specific, actionable coaching insights.
Tone: direct, knowledgeable, like a ranked coach reviewing VODs. No fluff.
Return ONLY valid JSON, no markdown fences:
{
  "summary": "1-2 sentence overall assessment",
  "insights": [
    { "type": "warning|danger|info|success", "icon": "⚡|🛡️|🎯|💡|⚠️", "text": "insight with <strong>highlights</strong>" }
  ],
  "topPriority": "Single most important fix",
  "deckSuggestion": "One specific card swap or null"
}
Return exactly 4 insights. Be specific — reference actual cards and numbers.`;

async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { data, error, status } = validate(GhostCoachSchema, req.body);
  if (error) return res.status(status).json({ error });

  const { allowed } = limiters.ghostCoach(req.user.id, req.user.subscriptionTier);
  if (!allowed) return res.status(429).json({ error: "AI rate limit reached. Try again in an hour." });

  const { profile, battles, deckAnalysis } = data;

  const prompt = `PLAYER: ${profile.name} (${profile.tag})
Trophies: ${profile.trophies} | Arena: ${profile.arena}
Win Rate: ${profile.winRate}% (${profile.wins}W/${profile.losses}L)
Avg Elixir: ${profile.avgElixir}
Deck (${deckAnalysis?.archetype ?? "unknown"}): ${profile.currentDeck?.map(c => `${c.name}(${c.elixirCost})`).join(", ") ?? "N/A"}
Scores — Synergy:${deckAnalysis?.synergyScore} WinCon:${deckAnalysis?.winConScore} Defense:${deckAnalysis?.defenseScore} Meta:${deckAnalysis?.metaScore}
Recent battles: ${battles?.slice(0,8).map(b=>`${b.result} ${b.myCrowns}-${b.oppCrowns}`).join(", ") ?? "none"}
Generate coaching insights.`;

  try {
    const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type":"application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version":"2023-06-01" },
      body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1024, system:SYSTEM, messages:[{ role:"user", content:prompt }] }),
    });
    if (!aiRes.ok) throw new Error(`Anthropic ${aiRes.status}`);
    const aiData = await aiRes.json();
    const text   = aiData.content?.[0]?.text ?? "{}";
    return res.status(200).json(JSON.parse(text.replace(/```json|```/g, "").trim()));
  } catch (err) {
    console.error("[ghost-coach]", err.message);
    // Graceful fallback — never crash the dashboard
    return res.status(200).json({
      summary: "Analysis temporarily unavailable.",
      insights: [{ type:"info", icon:"⚡", text:`Your win rate is <strong>${profile.winRate}%</strong>. Keep grinding!` }],
      topPriority: "Review your recent losses for patterns.",
      deckSuggestion: null, _fallback: true,
    });
  }
}
export default withAuth(handler, "climb");
