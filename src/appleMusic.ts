// Apple Music in the Music column (py_modules/applemusic.py): installing Sidra or choosing another program, and
// starting it out of sight.
import { call, openFilePicker, FileSelectionType } from "@decky/api";
import { getSettings, updateSettings } from "./settings";
import { playSound } from "./sound";
import { signal } from "./signal";

declare const SteamClient: any;

export interface AppleState {
  installed: boolean;
  installing: boolean;
  failed: boolean;
  removable: boolean; // Sidra is here to delete
  chosen: string;
  running: boolean;
  starting: boolean;
  // (the rest only once its page has loaded)
  signedIn?: boolean;
  status?: "Playing" | "Paused" | "Stopped";
  uri?: string;
  title?: string;
  artist?: string;
  album?: string;
  length?: number;
  position?: number;
  volume?: number;
  shuffle?: boolean;
  repeat?: "off" | "all" | "one";
}
let state: AppleState | null = null;
let asked = 0; // when `state` was
let dismissed = false; // stopped from here: off the ring till it plays again
// The song just asked for, shown until Apple says it's on it (without this the control panel had nothing to hold to).
let askingFor: { until: number; state: Partial<AppleState> } | null = null;
let timer: number | undefined;
const changes = signal();
let stopped = 0; // since when it has said "Stopped" while we had it playing
export const onApple = changes.subscribe;

const ask = <T>(what: string, ...args: unknown[]) => call<[string, unknown[]], T>("apple_music", what, args);

export async function refreshApple() {
  try {
    let next = await ask<AppleState | null>("state");
    if (next) {
      if (askingFor) {
        if ((next.uri === askingFor.state.uri && next.status === "Playing") || Date.now() > askingFor.until) askingFor = null;
        else next = { ...next, ...askingFor.state };
      }
      // (between songs it says "Stopped" for a moment, which closed the control panel)
      if (next.status !== "Stopped") stopped = 0;
      else if (state?.status === "Playing" && !dismissed && Date.now() - (stopped ||= Date.now()) < 3000) next = { ...state, position: appleProgress().at };
      const about = (s: AppleState | null) => JSON.stringify({ ...s, position: 0 });
      const changed = about(next) !== about(state);
      const jumped = Math.abs((next.position ?? 0) - appleProgress().at) > 3; // (moved within the song)
      state = next;
      asked = Date.now();
      // (kept, so its folders are there before Sidra has been started)
      if (next.signedIn !== undefined && next.signedIn !== getSettings().appleSignedIn) updateSettings({ appleSignedIn: next.signedIn });
      if (next.status === "Playing") dismissed = false;
      if (changed || jumped) changes.notify();
    }
  } catch (e) {
    console.warn("[DeckyXMB] Apple Music's state", e);
  }
  window.clearTimeout(timer);
  // (watched while it runs too: it can close by itself)
  if (state?.installing || state?.starting || state?.running) timer = window.setTimeout(() => void refreshApple(), state.running && state.status !== "Playing" && state.signedIn !== undefined ? 4000 : 1500);
}

export function appleState(): AppleState | null {
  if (!asked) {
    asked = 1;
    void refreshApple();
  }
  return state;
}

export async function installApple() {
  if (state) state = { ...state, installing: true, failed: false };
  changes.notify();
  await ask("install");
  await refreshApple();
}

// The sign-in screen (XMBHome draws it).
let signingIn = false;
export const appleSignInShown = () => signingIn;
export function showAppleSignIn(on: boolean) {
  signingIn = on;
  if (!on) {
    lists.clear();
    void refreshApple();
  }
  changes.notify();
}

interface AppleScreen {
  field: "email" | "password" | "code" | "";
  error: string;
  signedIn: boolean;
}
export type SignInResult = "done" | "code" | { error: string };

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const NO_ANSWER = { error: "Apple didn't answer. Try again." };

/** Started out of sight and Apple's sign-in box opened: "signedin" if there's no need. */
export async function readyAppleSignIn(): Promise<"signedin" | "open" | ""> {
  if (!(await ask<boolean>("start").catch(() => false))) return "";
  void refreshApple();
  return (await ask<"signedin" | "open" | "">("signin").catch(() => "" as const)) || "";
}

/** Waits for Apple to move on to one of `want`, to say what's wrong, or to sign you in. */
async function next(want: AppleScreen["field"][]): Promise<AppleScreen | null> {
  for (let i = 0; i < 30; i++) {
    await pause(1000);
    const at = await ask<AppleScreen | null>("screen").catch(() => null);
    if (at && (at.signedIn || at.error || want.includes(at.field))) return at;
  }
  return null;
}

const outcome = (at: AppleScreen | null): SignInResult => (at?.signedIn ? "done" : at?.error ? { error: at.error } : at?.field === "code" ? "code" : NO_ANSWER);

/** The email, then the password, into Apple's own page. Neither is kept or logged. */
export async function appleSignIn(email: string, password: string): Promise<SignInResult> {
  let at = await next(["email"]);
  if (at?.field !== "email" || !(await ask<boolean>("enter", "email", email))) return NO_ANSWER;
  at = await next(["password", "code"]);
  if (at?.field !== "password" || at.error) return outcome(at);
  if (!(await ask<boolean>("enter", "password", password))) return NO_ANSWER;
  const after = await next(["code"]);
  // (a wrong password can leave Apple on the same box with nothing we can read)
  if (after?.signedIn || after?.error || after?.field === "code") return outcome(after);
  return { error: "Couldn't sign in. Check your email and password." };
}

export async function appleCode(code: string): Promise<SignInResult> {
  if (!(await ask<boolean>("enter", "code", code))) return NO_ANSWER;
  await pause(2000); // (the old screen, and any old complaint, gone first)
  const at = await next([]);
  return at?.signedIn ? "done" : { error: at?.error || NO_ANSWER.error };
}

export async function closeApple() {
  started = 0;
  askingFor = null;
  lists.clear(); // (read again next time: what Apple allows may have changed)
  unplayable.clear();
  askingFor = null;
  if (state) state = { ...state, running: false, starting: false, status: "Stopped", title: "" };
  changes.notify();
  await ask("close");
  await refreshApple();
}

/** A video or a call is taking over: closed, if it's running. */
export async function leaveApple() {
  if (state?.running) await closeApple();
}

/** Start it (out of sight) if it isn't. Only ever on a ✕ press, as Spotify. */
let started = 0;
export function openApple() {
  if (state?.running || appleStarting()) return;
  started = Date.now();
  changes.notify();
  void ask("start").then(refreshApple);
}
export const appleStarting = () => !!state?.starting || (!state?.running && Date.now() - started < 30000);

/** What it's playing or has paused, if anything. */
export function appleNow() {
  if (!state?.running || !state.title || dismissed || (state.status !== "Playing" && state.status !== "Paused")) return null;
  return { path: state.uri ?? "", title: state.title, artist: state.artist ?? "", album: state.album ?? "", paused: state.status === "Paused" };
}
export function appleProgress() {
  const played = state?.status === "Playing" ? (Date.now() - asked) / 1000 : 0;
  const of = state?.length ?? 0;
  return { at: Math.min(of, (state?.position ?? 0) + played), of };
}

async function control(action: string, value = 0) {
  askingFor = null; // (a skip or a pause moves on from the song asked for)
  await ask("control", action, value);
  await refreshApple();
}
export const appleToggle = () => void control("toggle");
export const applePause = () => void control("pause");
export const appleSkip = (way: 1 | -1) => void control(way > 0 ? "next" : "prev");
export function appleStop() {
  dismissed = true;
  changes.notify();
  void control("stop");
}
export const appleRepeat = () => void control("repeat", state?.repeat === "off" ? 1 : state?.repeat === "all" ? 2 : 0);
export const appleShuffle = () => void control("shuffle", state?.shuffle ? 0 : 1);
export const appleVolume = (percent: number) => void control("volume", Math.max(0, Math.min(100, percent)));

/** Songs found to be ones Apple won't play, since the plugin started. */
export const unplayable = new Set<string>();

export async function playAppleTrack(context: string, index: number, t: AppleTrack) {
  dismissed = false;
  const shown = { uri: t.uri, title: t.name, artist: t.artist, album: t.album, length: t.ms / 1000, position: 0, status: "Playing" as const };
  const mine = (askingFor = { until: Date.now() + 60000, state: { ...shown, running: true } });
  state = { ...state!, running: true, ...shown };
  asked = Date.now();
  changes.notify();
  const play = () => ask<boolean | "missing">("play", context, index, t.uri).catch(() => false as const);
  let result = await play();
  // It can have closed since its songs were listed: started again for this press, and asked till it's ready.
  if (result === false && askingFor === mine && (await ask<AppleState | null>("state").catch(() => null))?.running === false) {
    started = Date.now();
    await ask("start").catch(() => false);
    for (let n = 0; n < 15 && result === false && askingFor === mine && !dismissed; n++) {
      await new Promise((done) => window.setTimeout(done, 3000));
      result = await play();
    }
  }
  if (result === false && askingFor === mine) playSound("error");
  if (askingFor === mine && result !== true) askingFor = null; // (it didn't start: what's really there again)
  if (result === "missing") {
    unplayable.add(t.uri);
    playSound("error");
    changes.notify();
  }
  await refreshApple();
}

// The library, read when it's first looked at and kept (null: still being read; "failed": couldn't be).
export interface AppleList {
  uri: string;
  name: string;
  sub: string;
  img: string;
}
export interface AppleTrack {
  uri: string;
  name: string;
  artist: string;
  album: string;
  ms: number;
  img: string;
  playable: boolean; // (false: greyed out on Apple Music, such as explicit ones while restricted)
}
type Read<T> = T[] | null | "failed";
const lists = new Map<string, { at: number; value: Read<unknown> }>();
function read<T>(key: string, what: string, ...args: unknown[]): Read<T> {
  const had = lists.get(key);
  if (!had || Date.now() - had.at > (had.value === "failed" ? 10000 : 300000)) {
    const entry = { at: Date.now(), value: had?.value ?? null };
    lists.set(key, entry);
    const done = (value: Read<T>) => {
      entry.value = value;
      changes.notify();
    };
    // (just after Sidra starts, Apple's page isn't ready to be asked: tried for a while before "couldn't be read")
    void (async () => {
      for (let i = 0; i < 8; i++) {
        const r = await ask<T[] | null>(what, ...args).catch(() => null);
        if (r) return done(r);
        await pause(2500);
      }
      done("failed");
    })();
  }
  return lists.get(key)!.value as Read<T>;
}
export const appleLists = () => read<AppleList>("", "library");
export const appleTracks = (uri: string) => read<AppleTrack>(uri, "tracks", uri);

/** △ > Choose Executable. */
export async function chooseApple() {
  let path: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FILE, "/home/deck/Desktop", true, true);
    path = picked.realpath || picked.path;
  } catch {
    return; // closed without choosing
  }
  await useAppleAt(path);
}

export async function useAppleAt(path: string) {
  await ask("choose", path);
  await refreshApple();
}

/** △ > Delete: Sidra and its sign-in. */
export async function uninstallApple(): Promise<boolean> {
  const ok = await ask<boolean>("uninstall");
  const id = getSettings().appleShortcut;
  if (ok && id) {
    SteamClient.Apps.RemoveShortcut(id);
    updateSettings({ appleShortcut: 0 });
  }
  lists.clear();
  if (ok) updateSettings({ appleSignedIn: false });
  await refreshApple();
  return !!ok;
}
