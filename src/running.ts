// The games running, and which of them are frozen: the Pause Games plugin (SDH-PauseGames) stops a game's processes, so
// the backend looks at them (main.py). Without that plugin none is ever paused.
import { call } from "@decky/api";
import { useEffect, useState } from "react";
import { otherGames } from "./ingame";
import { signal } from "./signal";
import { runningWebApp } from "./webApp";

const WATCH_MS = 1000;

let paused = new Set<number>();
const changed = signal();

/** The app ids of the games running. */
export const runningIds = (): number[] => otherGames(0).map((a) => a.appid);

export const isPaused = (appid: number) => paused.has(appid);

async function look(ids: number[]) {
  try {
    const next = new Set(ids.length ? ((await call<[number[]], number[]>("paused_games", ids)) ?? []) : []);
    if (next.size === paused.size && [...next].every((id) => paused.has(id))) return;
    paused = next;
    changed.notify();
  } catch {
    /* not known: left as it was */
  }
}

// (web apps aren't among the games, but their starting and quitting is told of too)
const state = () => [...runningIds(), runningWebApp()?.appid ?? ""].join();

/** Watched while `shown()`; returns what changes as games start and quit. */
export function useRunningGames(shown: () => boolean): string {
  const [key, setKey] = useState(state);
  useEffect(() => {
    const check = () => {
      if (!shown()) return;
      setKey(state());
      void look(runningIds());
    };
    check();
    const id = setInterval(check, WATCH_MS);
    return () => clearInterval(id);
  }, []);
  return key;
}

/** Re-renders as a game is paused or resumed. */
export const usePaused = () => changed.use();
