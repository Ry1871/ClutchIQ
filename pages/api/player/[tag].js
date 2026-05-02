// pages/api/player/[tag].js
import { withAuth } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import {
  fetchPlayerProfile, fetchPlayerBattleLog,
  analyzeDeck, generateLossInsights, saveProfileSnapshot,
  normalizeTag, isValidTag,
} from "../../../lib/clashRoyale";
import { limiters } from "../../../lib/rateLimit";

async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();

  const tag = normalizeTag(req.query.tag ?? "");
  if (!isValidTag(tag)) {
    return res.status(400).json({ error: "Invalid player tag. Use format #2PP" });
  }

  const user = req.user;
  const isPaid = ["climb", "pro"].includes(user.subscriptionTier);

  // Rate limit free users
  if (!isPaid) {
    const { allowed } = limiters.playerLookupFree(user.id);
    if (!allowed) {
      return res.status(429).json({
        error: "Free users are limited to 3 lookups/hour. Upgrade to Climb for unlimited.",
        code: "TIER_REQUIRED", required: "climb",
      });
    }
  }

  try {
    const [profile, battles] = await Promise.all([
      fetchPlayerProfile(tag),
      isPaid ? fetchPlayerBattleLog(tag) : Promise.resolve(null),
    ]);

    if (profile.error) {
      return res.status(profile.error === "not_found" ? 404 : 400).json(profile);
    }

    const deckAnalysis = analyzeDeck(profile.currentDeck);
    const lossInsights = isPaid && battles && !battles.error
      ? generateLossInsights(battles)
      : null;

    // Save snapshot + update user tag (fire-and-forget)
    saveProfileSnapshot(user.id, profile).catch(() => {});
    if (!user.playerTag) {
      prisma.user.update({
        where: { id: user.id },
        data:  { playerTag: tag, playerName: profile.name },
      }).catch(() => {});
    }

    return res.status(200).json({
      profile: {
        tag: profile.tag, name: profile.name, trophies: profile.trophies,
        bestTrophies: profile.bestTrophies, level: profile.level, arena: profile.arena,
        wins: profile.wins, losses: profile.losses, draws: profile.draws,
        battleCount: profile.battleCount, winRate: profile.winRate,
        avgElixir: profile.avgElixir, currentDeck: profile.currentDeck,
        clanName: profile.clanName,
      },
      deckAnalysis,
      recentBattles: isPaid ? (battles?.error ? [] : battles?.slice(0, 10)) : null,
      lossInsights,
      meta: { tier: user.subscriptionTier, isPaid },
    });
  } catch (err) {
    console.error("[/api/player] Error:", err);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
}

export default withAuth(handler);
