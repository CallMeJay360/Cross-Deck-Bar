// What a profile card shows that takes real reading: how far the level is to the next (its public badges page, main.py)
// and trophies by grade (every unlocked achievement with its rarity, from Steam's Player service). Read when a profile
// is opened, kept across restarts, and read again only once 12 hours old: the badges page refuses whoever asks often.
import { call } from "@decky/api";
import { ask } from "./profile";
import { signal } from "./signal";
import { tierOf } from "./xmb/TrophyPage";

export interface CardStats {
  level: number | null; // (the level `percent` was read at)
  percent: number | null; // of the way to the next; null: the account doesn't show it
  tiers: { platinum: number; gold: number; silver: number; bronze: number } | null;
  levelAt: number;
  tiersAt: number;
}

const KEY = "DeckyXMB.cardStats";
const KEPT = 100;
const FRESH_MS = 12 * 3600000;
const RETRY_MS = 3600000; // (after one that couldn't be read)
const NONE: CardStats = { level: null, percent: null, tiers: null, levelAt: 0, tiersAt: 0 };

const saved = new Map<string, CardStats>(
  (() => {
    try {
      return Object.entries(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, CardStats>);
    } catch {
      return [];
    }
  })(),
);
const busy = new Set<string>(); // "level:<steamid>", "tiers:<steamid>"
const failed = new Map<string, number>();
const changed = signal();

function keep(steamid: string, patch: Partial<CardStats>) {
  const next = { ...NONE, ...saved.get(steamid), ...patch };
  saved.delete(steamid);
  saved.set(steamid, next);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...saved].slice(-KEPT))));
  } catch {
    /* not kept */
  }
}

function read(job: string, at: number, run: () => Promise<void>) {
  if (busy.has(job) || Date.now() - at < FRESH_MS || Date.now() - (failed.get(job) ?? 0) < RETRY_MS) return;
  busy.add(job);
  changed.notify();
  void run()
    .catch((e) => {
      failed.set(job, Date.now());
      console.warn("[DeckyXMB] profile numbers not read", job, e);
    })
    .finally(() => {
      busy.delete(job);
      changed.notify();
    });
}

async function levelProgress(steamid: string) {
  const r = await call<[string], { level?: number; percent?: number } | null>("get_level_progress", steamid);
  if (!r) throw new Error("badges page not read");
  keep(steamid, { level: r.level ?? null, percent: r.percent ?? null, levelAt: Date.now() });
}

async function trophyTiers(steamid: string) {
  const owned = await ask("GetOwnedGames", { steamid, include_appinfo: false, include_played_free_games: true, skip_unvetted_apps: false });
  const ids: number[] = (owned?.games ?? []).map((g: any) => g.appid);
  // (a private profile: nothing to count, and not asked about again for a while)
  if (!ids.length) return keep(steamid, { tiers: null, tiersAt: Date.now() });
  const tiers = { platinum: 0, gold: 0, silver: 0, bronze: 0 };
  const unlocked: number[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const r = await ask("GetAchievementsProgress", { steamid, language: "english", appids: ids.slice(i, i + 100) });
    if (!r) throw new Error("achievement counts not read");
    for (const a of r.achievement_progress ?? []) {
      if (a.unlocked) unlocked.push(a.appid);
      if (a.total && a.unlocked >= a.total) tiers.platinum++;
    }
  }
  for (let i = 0; i < unlocked.length; i += 20) {
    const r = await ask("GetTopAchievementsForGames", { steamid, language: "english", max_achievements: 10000, appids: unlocked.slice(i, i + 20) });
    if (!r) throw new Error("achievements not read");
    for (const g of r.games ?? [])
      for (const a of g.achievements ?? []) tiers[tierOf({ rarity: parseFloat(a.player_percent_unlocked) || 0 } as Parameters<typeof tierOf>[0]) as "gold" | "silver" | "bronze"]++;
  }
  keep(steamid, { tiers, tiersAt: Date.now() });
}

/** Reads whatever's missing or old for a profile that's been opened. */
export function refreshCardStats(steamid: string) {
  const known = saved.get(steamid) ?? NONE;
  read(`level:${steamid}`, known.levelAt, () => levelProgress(steamid));
  read(`tiers:${steamid}`, known.tiersAt, () => trophyTiers(steamid));
}

/** What's known of a profile (null till anything is), and whether its trophies are being counted. */
export function useCardStats(steamid: string): { stats: CardStats | null; loading: boolean } {
  changed.use();
  return { stats: saved.get(steamid) ?? null, loading: busy.has(`tiers:${steamid}`) };
}
