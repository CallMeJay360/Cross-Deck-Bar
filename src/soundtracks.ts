// Steam soundtracks in the Music column: their track lists (Steam's own, so they're known
// before downloading). Downloaded tracks are played by the XMB's player (player.ts).
import { call } from "@decky/api";
import { signal } from "./signal";

export interface Track {
  title: string;
  disc: number;
  number: number;
  seconds: number; // 0 if unknown
  path: string | null; // null until downloaded
}

export interface Album {
  downloaded: boolean;
  tracks: Track[];
}

const REFRESH_MS = 10000; // re-read on opening after this, so finished downloads show up

const albums = new Map<number, { album: Album | null; at: number }>(); // null while loading
const changes = signal();

/** A soundtrack's tracks, or null while they load (asking again later refreshes them). */
export function albumTracks(appid: number): Album | null {
  const hit = albums.get(appid);
  if (!hit || (hit.album && Date.now() - hit.at > REFRESH_MS)) {
    albums.set(appid, { album: hit?.album ?? null, at: Date.now() });
    call<[number], Album>("get_soundtrack", appid)
      .then((a) => albums.set(appid, { album: { downloaded: !!a?.downloaded, tracks: Array.isArray(a?.tracks) ? a.tracks : [] }, at: Date.now() }))
      .catch(() => albums.set(appid, { album: { downloaded: false, tracks: [] }, at: Date.now() }))
      .finally(changes.notify);
  }
  return hit?.album ?? null;
}

/** Re-renders when track lists load; returns a counter that changes with them. */
export const useSoundtracks = changes.use;
