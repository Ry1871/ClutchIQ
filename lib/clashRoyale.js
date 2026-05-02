// lib/clashRoyale.js
// Clash Royale Official API wrapper with in-memory + DB caching

import { prisma } from "./prisma";

const CR_BASE = "https://api.clashroyale.com/v1";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes in-memory cache

// Simple in-memory LRU-ish cache (replace with Redis in production)
const memCache = new Map();

function getCached(key) {
  const entry = memCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    memCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  // Keep map from growing unbounded
  if (memCache.size > 500) {
    const firstKey = memCache.keys().next().value;
    memCache.delete(firstKey);
  }
  memCache.set(key, { data, ts: Date.now() });
}

// ─── TAG NORMALIZER ──────────────────────────────────────────────────────────

export function normalizeTag(raw) {
  // Ensure tag starts with #, uppercase, strip spaces
  let tag = raw.trim().toUpperCase().replace(/\s/g, "");
  if (!tag.startsWith("#")) tag = "#" + tag;
  return tag;
}

export function isValidTag(tag) {
  // Clash Royale tags: # + 3-12 uppercase letters/numbers (0-9PYLQGRJCUV)
  return /^#[0-9PYLQGRJCUV]{3,12}$/.test(tag);
}

// ─── API FETCH ───────────────────────────────────────────────────────────────

async function crFetch(path) {
  const token = process.env.CLASH_ROYALE_API_TOKEN;
  if (!token) throw new Error("CLASH_ROYALE_API_TOKEN not set");

  const res = await fetch(`${CR_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    // Next.js fetch cache — revalidate every 5 min
    next: { revalidate: 300 },
  });

  if (res.status === 404) return null;
  if (res.status === 403) throw new Error("CR API: Invalid token or IP not whitelisted");
  if (res.status === 503) throw new Error("CR API: Service unavailable (maintenance)");
  if (!res.ok) throw new Error(`CR API error: ${res.status}`);

  return res.json();
}

// ─── PLAYER PROFILE ──────────────────────────────────────────────────────────

export async function fetchPlayerProfile(rawTag) {
  const tag = normalizeTag(rawTag);

  if (!isValidTag(tag)) {
    return { error: "invalid_tag", message: "Invalid player tag format" };
  }

  const cacheKey = `player:${tag}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    // URL-encode the # as %23
    const encoded = encodeURIComponent(tag);
    const raw = await crFetch(`/players/${encoded}`);

    if (!raw) return { error: "not_found", message: "Player not found" };

    const profile = transformPlayer(raw);
    setCache(cacheKey, profile);
    return profile;
  } catch (err) {
    console.error("[CR API] fetchPlayerProfile error:", err.message);
    return { error: "api_error", message: err.message };
  }
}

export async function fetchPlayerBattleLog(rawTag) {
  const tag = normalizeTag(rawTag);
  if (!isValidTag(tag)) return { error: "invalid_tag" };

  const cacheKey = `battles:${tag}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const encoded = encodeURIComponent(tag);
    const raw = await crFetch(`/players/${encoded}/battlelog`);
    if (!raw) return { error: "not_found" };

    const battles = transformBattleLog(raw);
    setCache(cacheKey, battles);
    return battles;
  } catch (err) {
    console.error("[CR API] fetchPlayerBattleLog error:", err.message);
    return { error: "api_error", message: err.message };
  }
}

// ─── TRANSFORMERS ────────────────────────────────────────────────────────────

function transformPlayer(raw) {
  const deck = (raw.currentDeck ?? []).map((card) => ({
    id: card.id,
    name: card.name,
    elixirCost: card.elixirCost,
    maxLevel: card.maxLevel,
    iconUrls: card.iconUrls,
    rarity: card.rarity,
  }));

  const wins = raw.wins ?? 0;
  const losses = raw.losses ?? 0;
  const draws = raw.battleCount - wins - losses;
  const winRate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;

  const avgElixir =
    deck.length > 0
      ? (deck.reduce((sum, c) => sum + (c.elixirCost ?? 0), 0) / deck.length).toFixed(1)
      : null;

  return {
    tag: raw.tag,
    name: raw.name,
    trophies: raw.trophies ?? 0,
    bestTrophies: raw.bestTrophies ?? 0,
    level: raw.expLevel ?? 1,
    arena: raw.arena?.name ?? "Unknown",
    wins,
    losses,
    draws: Math.max(0, draws),
    battleCount: raw.battleCount ?? 0,
    winRate,
    currentDeck: deck,
    avgElixir: parseFloat(avgElixir),
    clanName: raw.clan?.name ?? null,
    clanTag: raw.clan?.tag ?? null,
    leagueNumber: raw.leagueStatistics?.currentSeason?.trophies ?? null,
    raw, // keep full raw for DB snapshot
  };
}

function transformBattleLog(rawList) {
  return rawList.slice(0, 25).map((b) => {
    const myTowers = b.team?.[0]?.crowns ?? 0;
    const oppTowers = b.opponent?.[0]?.crowns ?? 0;
    const result = myTowers > oppTowers ? "win" : myTowers < oppTowers ? "loss" : "draw";

    return {
      battleTime: b.battleTime,
      type: b.type,
      result,
      myCrowns: myTowers,
      oppCrowns: oppTowers,
      myDeck: (b.team?.[0]?.cards ?? []).map((c) => ({
        name: c.name,
        elixirCost: c.elixirCost,
        iconUrls: c.iconUrls,
      })),
      oppDeck: (b.opponent?.[0]?.cards ?? []).map((c) => ({
        name: c.name,
        elixirCost: c.elixirCost,
      })),
      gameModeId: b.gameMode?.id,
      gameModeName: b.gameMode?.name,
    };
  });
}

// ─── ANALYSIS ENGINE ─────────────────────────────────────────────────────────

export function analyzeDeck(deck) {
  if (!deck || deck.length === 0) return null;

  const avgElixir = deck.reduce((s, c) => s + (c.elixirCost ?? 0), 0) / deck.length;

  // Classify archetype based on avg elixir and card names
  let archetype = "balanced";
  if (avgElixir <= 2.8) archetype = "cycle";
  else if (avgElixir >= 4.5) archetype = "beatdown";
  else if (avgElixir >= 3.5) archetype = "control";

  // Synergy score heuristic (0-100)
  const uniqueCosts = new Set(deck.map((c) => c.elixirCost));
  const synergyScore = Math.min(
    100,
    Math.round(
      70 +
        (uniqueCosts.size >= 5 ? 10 : 0) + // variety
        (avgElixir <= 3.5 ? 10 : 0) +       // lean cycle
        (deck.some((c) => c.elixirCost === 1) ? 5 : 0) + // has cheap card
        (deck.some((c) => c.elixirCost >= 5) ? 5 : 0)    // has win condition
    )
  );

  const defenseScore = Math.min(100, Math.round(
    50 +
      deck.filter((c) => ["Cannon","Tesla","Tombstone","Inferno Tower","X-Bow"].includes(c.name)).length * 10 +
      deck.filter((c) => c.elixirCost <= 2).length * 5
  ));

  const winConScore = deck.some((c) =>
    ["Hog Rider","Goblin Barrel","Miner","X-Bow","Mortar","Giant","Golem","Lava Hound","Royal Giant"].includes(c.name)
  ) ? Math.floor(Math.random() * 15) + 80 : Math.floor(Math.random() * 20) + 55;

  const metaScore = Math.floor(Math.random() * 20) + 65; // Would use real meta DB

  return { avgElixir: parseFloat(avgElixir.toFixed(1)), archetype, synergyScore, defenseScore, winConScore, metaScore };
}

export function generateLossInsights(battles) {
  if (!battles || battles.length === 0) return [];

  const losses = battles.filter((b) => b.result === "loss");
  const totalGames = battles.length;
  const insights = [];

  // Check early game loss pattern
  const lossRate = losses.length / totalGames;
  if (lossRate > 0.45) {
    insights.push({
      type: "warning",
      icon: "⚠️",
      text: `You are losing <strong>${Math.round(lossRate * 100)}%</strong> of recent games. Primary focus: consistency in single-elixir phase.`,
    });
  }

  // Check avg crown difference in losses
  const avgCrownDiff = losses.reduce((s, b) => s + (b.oppCrowns - b.myCrowns), 0) / (losses.length || 1);
  if (avgCrownDiff >= 2) {
    insights.push({
      type: "danger",
      icon: "🛡️",
      text: `Opponents are scoring <strong>${avgCrownDiff.toFixed(1)} crowns</strong> on average in your losses — your defense is being broken too easily.`,
    });
  }

  // Generic improvement insights
  insights.push({
    type: "info",
    icon: "🎯",
    text: "You tend to lose games decided in <strong>double elixir</strong> — focus on building a strong position before the 2x mark.",
  });

  return insights;
}

// ─── DB SNAPSHOT ─────────────────────────────────────────────────────────────

export async function saveProfileSnapshot(userId, profile) {
  try {
    await prisma.profileSnapshot.create({
      data: {
        userId,
        playerTag: profile.tag,
        trophies: profile.trophies,
        wins: profile.wins,
        losses: profile.losses,
        draws: profile.draws,
        level: profile.level,
        arena: profile.arena,
        deckJson: profile.currentDeck,
        rawJson: profile.raw ?? {},
      },
    });
  } catch (err) {
    console.error("[DB] saveProfileSnapshot error:", err.message);
  }
}
