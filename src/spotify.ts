// Spotify in the Music column: what the Deck's own Spotify app is doing (py_modules/spotify.py), and its library.
import { call, FileSelectionType, openFilePicker } from "@decky/api";
import { signal } from "./signal";

export interface SpotifyState {
  installed: boolean;
  removable?: boolean; // the Discover store's copy is there
  chosen?: string; // the executable or shortcut picked instead of it
  installing?: boolean;
  failed?: boolean; // the install didn't work
  starting?: boolean;
  running?: boolean;
  ready?: boolean; // signed in, its library readable
  login?: boolean; // it wants signing in
  status?: "Playing" | "Paused" | "Stopped";
  uri?: string; // the track's
  title?: string;
  artist?: string;
  album?: string;
  length?: number; // seconds
  position?: number; // seconds, when asked
  volume?: number; // 0-100
  shuffle?: boolean;
  repeat?: "off" | "all" | "one";
}
export interface Playlist {
  uri: string;
  name: string;
  sub: string;
  img: string;
}
export interface SpotifyTrack {
  uri: string;
  uid: string;
  name: string;
  artist: string;
  album: string;
  ms: number;
  img: string;
}

const ask = <T>(what: string, ...args: unknown[]) => call<[string, unknown[]], T | null>("spotify", what, args);

const changes = signal();
export const useSpotify = changes.use;
export const onSpotify = changes.subscribe;

let state: SpotifyState | null = null; // (null: not asked yet, "Checking for Spotify…")
let asked = 0; // when `state` was
let timer: number | undefined;
let asking = false;
let dismissed = false; // stopped from here: off the ring till it plays again
let signingIn = false;
let wantsIn = false; // opened before it was running: its sign-in screen comes up by itself if that's what's needed
// The track just asked for, shown until Spotify says it's on it (or has had long enough).
let asking_for: { until: number; state: Partial<SpotifyState> } | null = null;

export const spotifyState = () => state;

/** What it's playing or has paused, if anything. */
export function spotifyNow() {
  if (!state?.running || !state.title || dismissed || (state.status !== "Playing" && state.status !== "Paused")) return null;
  return { path: state.uri ?? "", title: state.title, artist: state.artist ?? "", album: state.album ?? "", paused: state.status === "Paused" };
}

export function spotifyProgress() {
  const played = state?.status === "Playing" ? (Date.now() - asked) / 1000 : 0;
  const of = state?.length ?? 0;
  return { at: Math.min(of, (state?.position ?? 0) + played), of };
}

/** Ask how it is; keeps asking while it's running, starting or installing. */
export async function refreshSpotify() {
  if (asking) return;
  asking = true;
  try {
    let next = await ask<SpotifyState>("state");
    if (next) {
      if (asking_for) {
        if (next.uri === asking_for.state.uri || Date.now() > asking_for.until) asking_for = null;
        else next = { ...next, ...asking_for.state };
      }
      const about = (s: SpotifyState | null) => JSON.stringify({ ...s, position: 0 });
      const changed = about(next) !== about(state);
      // (moved within the song from elsewhere)
      const jumped = Math.abs((next.position ?? 0) - spotifyProgress().at) > 3;
      // (just installed: started straight away, its sign-in screen up if it needs it)
      const installed = !!state?.installing && next.installed && !next.installing;
      state = next;
      asked = Date.now();
      if (installed) openSpotify();
      if (next.status === "Playing") dismissed = false;
      if (next.ready) signingIn = wantsIn = false;
      else if (next.login && wantsIn) {
        wantsIn = false;
        signingIn = true;
        changes.notify();
      }
      if (changed || jumped) changes.notify();
    }
  } catch (e) {
    console.warn("[DeckyXMB] Spotify's state", e);
  } finally {
    asking = false;
  }
  window.clearTimeout(timer);
  if (state && (state.running || state.starting || state.installing)) timer = window.setTimeout(() => void refreshSpotify(), state.status === "Playing" || signingIn || !state.ready ? 1500 : 4000);
}

/** △ > Choose Executable: a program, script or desktop shortcut, from Decky's file browser. */
export async function chooseSpotify() {
  let path: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FILE, "/home/deck/Desktop", true, true);
    path = picked.realpath || picked.path;
  } catch {
    return; // closed without choosing
  }
  await useSpotifyAt(path);
}
export async function useSpotifyAt(path: string) {
  const ok = await ask<boolean>("choose", path);
  lists.clear();
  await refreshSpotify();
  return !!ok;
}
export async function uninstallSpotify() {
  const ok = await ask<boolean>("uninstall");
  lists.clear();
  await refreshSpotify();
  return !!ok;
}

/** △ > Close, or □ on the player: Spotify itself is shut down. */
export async function closeSpotify() {
  starting = 0;
  wantsIn = false;
  asking_for = null;
  if (state) state = { ...state, running: false, ready: false, starting: false, status: "Stopped", title: "" };
  changes.notify();
  await ask("close");
  await refreshSpotify();
}

/** Close the Spotify started from here (leaving: the plugin off, another account, the desktop, a video or call). */
export async function leaveSpotify() {
  starting = 0;
  wantsIn = false;
  asking_for = null;
  if (state?.running) {
    state = { ...state, running: false, ready: false, starting: false, status: "Stopped", title: "" };
    changes.notify();
  }
  if (await ask<boolean>("leave")) await refreshSpotify();
}

export async function installSpotify() {
  if (state) state = { ...state, installing: true, failed: false };
  changes.notify();
  await ask("install");
  await refreshSpotify();
}

let starting = 0;
/** Start it (out of sight) if it isn't: ✕ on Spotify. */
export function openSpotify() {
  if (!state) return void refreshSpotify();
  if (!state.installed || state.ready || state.login || Date.now() - starting < 15000) return;
  starting = Date.now();
  wantsIn = true;
  void ask("start").then(refreshSpotify);
}

async function control(action: string, value?: number) {
  await ask("control", action, value ?? 0);
  await refreshSpotify();
}
export const spotifyToggle = () => void control("toggle");
export const spotifyPause = () => void control("pause");
export const spotifySkip = (way: 1 | -1) => void control(way > 0 ? "next" : "prev");
export function spotifyStop() {
  dismissed = true;
  changes.notify();
  void control("stop");
}
export const spotifyRepeat = () => void control("repeat", state?.repeat === "off" ? 1 : state?.repeat === "all" ? 2 : 0);
export const spotifyShuffle = () => void control("shuffle", state?.shuffle ? 0 : 1);
export const spotifyVolume = (percent: number) => void control("volume", Math.max(0, Math.min(100, percent)));

export async function playSpotifyTrack(context: string, t: SpotifyTrack) {
  dismissed = false;
  const shown = { uri: t.uri, title: t.name, artist: t.artist, album: t.album, length: t.ms / 1000, position: 0, status: "Playing" as const };
  asking_for = { until: Date.now() + 5000, state: shown };
  state = { ...state!, running: true, ...shown };
  asked = Date.now();
  changes.notify();
  await ask("play", context, t.uri, t.uid);
  await refreshSpotify();
}

// The library, read when it's first looked at and kept (null: still being read; "failed": couldn't be).
type Read<T> = T[] | null | "failed";
const lists = new Map<string, { at: number; value: Read<unknown> }>();
function read<T>(key: string, what: string, ...args: unknown[]): Read<T> {
  const had = lists.get(key);
  // (read again after a while, keeping what's shown meanwhile; a failure sooner)
  if (!had || Date.now() - had.at > (had.value === "failed" ? 10000 : 300000)) {
    const entry = { at: Date.now(), value: had?.value ?? null };
    lists.set(key, entry);
    const done = (value: Read<T>) => {
      entry.value = value;
      changes.notify();
    };
    ask<T[]>(what, ...args).then(
      (r) => done(r ?? "failed"),
      () => done("failed"),
    );
  }
  return lists.get(key)!.value as Read<T>;
}
export const playlists = () => read<Playlist>("", "library");
export const playlistTracks = (uri: string) => read<SpotifyTrack>(uri, "tracks", uri);

// The sign-in screen (XMBHome draws it).
export const signInShown = () => signingIn;
export function showSignIn(on: boolean) {
  signingIn = on;
  changes.notify();
  if (on) void refreshSpotify();
}
export const signInCode = () => ask<string>("qr");
