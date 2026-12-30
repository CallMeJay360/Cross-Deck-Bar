// Comparing trophies with a friend: the games you both own that have them, and which of a game's they've earned. Counts
// and what's earned come from Steam's Player service; when each was earned only from their public achievements page
// (main.py), so a profile that isn't public shows "Earned" without a date. What was last read is kept, to show at once.
import { call } from "@decky/api";
import { useEffect, useState } from "react";
import type { Trophy } from "./library";
import { ask } from "./profile";

declare const SteamClient: any;

export interface Count {
  got: number;
  total: number;
}
export interface SharedGame {
  appid: number;
  name: string;
  mine: Count;
  theirs: Count;
  played: number; // when you last played it
}
export type Shared = SharedGame[] | "private" | "error" | null; // (null: being read)

const LIST_KEY = "DeckyXMB.compare";
const UNLOCKS_KEY = "DeckyXMB.compareUnlocks";
const FRESH_MS = 10 * 60000;
const PER_CALL = 100;

interface Kept<T> {
  at: number;
  data: T;
}
const recall = <T>(key: string, id: string): Kept<T> | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}")[id];
  } catch {
    return undefined;
  }
};
function keep<T>(key: string, id: string, data: T, most: number) {
  try {
    const all: Record<string, Kept<T>> = JSON.parse(localStorage.getItem(key) ?? "{}");
    delete all[id];
    all[id] = { at: Date.now(), data };
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-most))));
  } catch {
    /* not kept */
  }
}

async function owned(steamid: string): Promise<any[]> {
  const r = await ask("GetOwnedGames", { steamid, include_appinfo: true, include_played_free_games: true, skip_unvetted_apps: false });
  return r?.games ?? [];
}

async function progress(steamid: string, ids: number[]): Promise<Map<number, any>> {
  const out = new Map<number, any>();
  for (let i = 0; i < ids.length; i += PER_CALL) {
    const r = await ask("GetAchievementsProgress", { steamid, language: "english", appids: ids.slice(i, i + PER_CALL) });
    if (!r) throw new Error("achievement counts not read");
    for (const a of r.achievement_progress ?? []) out.set(a.appid, a);
  }
  return out;
}

async function readShared(me: string, friend: string): Promise<Shared> {
  const [mine, theirs] = await Promise.all([owned(me), owned(friend)]);
  if (!theirs.length) return "private";
  const has = new Set(theirs.map((g) => g.appid));
  const both = mine.filter((g) => has.has(g.appid));
  const ids = both.map((g) => g.appid);
  const [a, b] = await Promise.all([progress(me, ids), progress(friend, ids)]);
  return both
    .map((g): SharedGame => {
      const total = a.get(g.appid)?.total || b.get(g.appid)?.total || 0;
      return {
        appid: g.appid,
        name: String(g.name || g.appid),
        mine: { got: a.get(g.appid)?.unlocked ?? 0, total },
        theirs: { got: b.get(g.appid)?.unlocked ?? 0, total },
        played: g.rtime_last_played ?? 0,
      };
    })
    .filter((g) => g.mine.total > 0);
}

/** The games you both own that have trophies, with how many each of you has. */
export function useShared(me: string, friend: string): Shared {
  const [games, setGames] = useState<Shared>(() => recall<SharedGame[]>(LIST_KEY, friend)?.data ?? null);
  useEffect(() => {
    let live = true;
    const had = recall<SharedGame[]>(LIST_KEY, friend);
    if (had && Date.now() - had.at < FRESH_MS) return;
    readShared(me, friend)
      .then((g) => {
        if (Array.isArray(g)) keep(LIST_KEY, friend, g, 8);
        if (live) setGames(g);
      })
      .catch((e) => {
        console.warn("[DeckyXMB] games to compare not read", e);
        if (live) setGames((was) => was ?? "error");
      });
    return () => {
      live = false;
    };
  }, [friend]);
  return games;
}

/** Trophy id to when they earned it (0: earned, but when isn't shown). */
export type Unlocks = Record<string, number>;

async function readUnlocks(friend: string, appid: number, mine: Trophy[]): Promise<Unlocks> {
  const page = await call<[string, number], { unlocked?: Unlocks } | null>("get_friend_trophies", friend, appid).catch(() => null);
  if (page?.unlocked) return page.unlocked; // (by API name: a trophy's id)
  const r = await ask("GetTopAchievementsForGames", { steamid: friend, language: "english", max_achievements: 10000, appids: [appid] });
  if (!r) throw new Error("friend's achievements not read");
  const names = new Set((r.games ?? []).flatMap((g: any) => (g.achievements ?? []).map((a: any) => String(a.name))));
  return Object.fromEntries(mine.filter((t) => names.has(t.name)).map((t) => [t.id, 0]));
}

/** What a friend has of a game's trophies (`mine`: the game's list, as yours). */
export function useUnlocks(friend: string, appid: number, mine: Trophy[] | null): Unlocks | "error" | null {
  const id = `${friend}:${appid}`;
  const [theirs, setTheirs] = useState<Unlocks | "error" | null>(() => recall<Unlocks>(UNLOCKS_KEY, id)?.data ?? null);
  useEffect(() => {
    let live = true;
    const had = recall<Unlocks>(UNLOCKS_KEY, id);
    if (!mine?.length || (had && Date.now() - had.at < FRESH_MS)) return;
    readUnlocks(friend, appid, mine)
      .then((u) => {
        keep(UNLOCKS_KEY, id, u, 30);
        if (live) setTheirs(u);
      })
      .catch((e) => {
        console.warn("[DeckyXMB] friend's trophies not read", e);
        if (live) setTheirs((was) => was ?? "error");
      });
    return () => {
      live = false;
    };
  }, [id, !!mine?.length]);
  return theirs;
}

export interface GameFriend {
  steamid: string;
  count: Count | null; // (null: their profile doesn't show it)
}

// (Trophy Collection's "Compare with Friends", asked of the XMB, which shows it)
let show: ((appid: number, name: string) => void) | null = null;
export const compareWithFriends = (appid: number, name: string) => show?.(appid, name);
export function onCompareWithFriends(cb: NonNullable<typeof show>) {
  show = cb;
  return () => void (show === cb && (show = null));
}

/** The friends who have or have played a game (as Steam says), with how many of its trophies each has. */
export function useGameFriends(appid: number): GameFriend[] | "error" | null {
  const [friends, setFriends] = useState<GameFriend[] | "error" | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const ids: string[] = await SteamClient.Apps.GetFriendsWhoPlay(appid);
      return Promise.all(
        ids.map(async (steamid): Promise<GameFriend> => {
          const a = (await progress(steamid, [appid]).catch(() => null))?.get(appid);
          return { steamid, count: a?.total ? { got: a.unlocked ?? 0, total: a.total } : null };
        }),
      );
    })()
      .then((f) => live && setFriends(f))
      .catch((e) => {
        console.warn("[DeckyXMB] friends with the game not read", e);
        if (live) setFriends("error");
      });
    return () => {
      live = false;
    };
  }, [appid]);
  return friends;
}
