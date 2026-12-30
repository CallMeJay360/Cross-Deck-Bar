// The XMB's music player: a queue (an album, or a folder's songs) with previous, next, pause, stop, repeat, shuffle
// and volume. Playing pauses the per-game hover music; it keeps playing when a game starts.
import { call } from "@decky/api";
import { tagsOf, readTags } from "./localMusic";
import { audioUrl, setMusicBlocked } from "./music";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";
import { appleNow, applePause, appleProgress, appleRepeat, appleShuffle, appleSkip, appleState, appleStop, appleToggle, appleVolume, closeApple, leaveApple, onApple, playAppleTrack, AppleTrack } from "./appleMusic";
import { closeSpotify, leaveSpotify, onSpotify, playSpotifyTrack, SpotifyTrack, spotifyNow, spotifyPause, spotifyProgress, spotifyRepeat, spotifyShuffle, spotifySkip, spotifyState, spotifyStop, spotifyToggle, spotifyVolume } from "./spotify";

export interface Entry {
  appid?: number; // the soundtrack it is from
  path: string;
  title: string; // till its tags are read, or if it has none
  album: string; // likewise
}

interface Playing {
  queue: Entry[];
  order: number[]; // the queue's indexes in the order they're played
  at: number; // where in `order`
  audio: HTMLAudioElement | null; // null while it loads
  url: string;
  paused: boolean;
}
let playing: Playing | null = null;
let generation = 0;
const changes = signal();
const notify = changes.notify;
// The next song, loaded while this one plays so it starts without a wait.
let upcoming: { path: string; url: Promise<string> } | null = null;

const load = (path: string) =>
  call<[string, string[]], { data: string; mime: string } | null>("load_soundtrack_audio", path, getSettings().musicFolders).then((r) => {
    if (!r) throw new Error("not readable");
    return audioUrl(r.data, r.mime);
  });

function dropUpcoming() {
  upcoming?.url.then(URL.revokeObjectURL, () => {});
  upcoming = null;
}

function urlFor(path: string): Promise<string> {
  if (upcoming?.path === path) {
    const url = upcoming.url;
    upcoming = null;
    return url;
  }
  dropUpcoming();
  return load(path);
}

// Spotify and Apple Music play in apps of their own: while the XMB plays nothing itself, what's shown is theirs.
const SPOTIFY = { now: spotifyNow, progress: spotifyProgress, state: spotifyState, toggle: spotifyToggle, pause: spotifyPause, skip: spotifySkip, stop: spotifyStop, repeat: spotifyRepeat, shuffle: spotifyShuffle, volume: spotifyVolume, close: closeSpotify };
const APPLE = { now: appleNow, progress: appleProgress, state: appleState, toggle: appleToggle, pause: applePause, skip: appleSkip, stop: appleStop, repeat: appleRepeat, shuffle: appleShuffle, volume: appleVolume, close: closeApple };
const APPS = [SPOTIFY, APPLE];
/** The one that's playing, else the one that's paused. */
const remote = () => APPS.find((a) => a.now()?.paused === false) ?? APPS.find((a) => a.now());

let remoteSounding = false;
function remoteChanged() {
  const sounding = !playing && remote()?.now()?.paused === false;
  if (!playing && (sounding || remoteSounding)) setMusicBlocked(sounding);
  remoteSounding = sounding;
  notify();
}
onApple(remoteChanged);
onSpotify(remoteChanged);

/** What's playing (or paused), if anything: the XMB's own song, or else Spotify's. */
export function nowPlaying(): { path: string; appid?: number; title: string; artist: string; album: string; paused: boolean } | null {
  if (!playing) return remote()?.now() ?? null;
  const e = playing.queue[playing.order[playing.at]];
  const t = tagsOf(e.path);
  return { path: e.path, appid: e.appid, title: t?.title || e.title, artist: t?.artist ?? "", album: t?.album || e.album, paused: playing.paused };
}

/** How far into the song, and how long it is (seconds; 0 while it loads). */
export function progress(): { at: number; of: number } {
  if (!playing) return remote()?.progress() ?? { at: 0, of: 0 };
  const a = playing?.audio;
  return { at: a?.currentTime || 0, of: a && isFinite(a.duration) ? a.duration : 0 };
}

const volume = () => level() / 10;

function silence() {
  const p = playing;
  if (!p?.audio) return;
  p.audio.pause();
  p.audio.removeAttribute("src");
  p.audio.load();
  URL.revokeObjectURL(p.url);
  p.audio = null;
}

/** Close (△ on the player, or □ on its control panel): the XMB's own song stops; Spotify is shut down. */
export function closePlayer() {
  if (playing) stopPlayer();
  else void remote()?.close();
}

/** Something else is taking over (a video, a call, the desktop...): your own song stops and Spotify is closed.
 *  Settles once that's done, or after a moment at most. */
export function hushMusic(): Promise<void> {
  unduck(); // (Spotify keeps its own volume: put back before it's closed)
  if (playing) stopPlayer();
  const closed = Promise.all([leaveSpotify(), leaveApple()]).then(() => {}).catch((e) => console.warn("[DeckyXMB] the music app not closed", e));
  return Promise.race([closed, new Promise<void>((done) => setTimeout(done, 2000))]);
}

/** What takes the music's place, and the setting that says how it makes room. */
const ROOM = { video: "musicForVideos", discord: "musicForDiscordCalls", steam: "musicForSteamCalls" } as const;
export type Taker = keyof typeof ROOM;

/** A video or a call: the music is paused, or turned down to 5 or less (Video Music Volume Control). */
export function makeRoom(what: Taker) {
  const how = getSettings()[ROOM[what]];
  if (how !== "pause") {
    const to = how === "lower" ? 5 : Number(how.slice(5));
    return what === "video" ? duck(to) : turnDown(to);
  }
  if (playing && !playing.paused) {
    playing.paused = true;
    playing.audio?.pause();
    notify();
  }
  const app = remote();
  if (app && !app.now()!.paused) app.pause();
}

// Never up: what's already quieter than the setting stays as it is.
let ducked: { to: number; app?: (typeof APPS)[number]; had?: number } | null = null; // (turned down for a video: to what, and an app's volume to put back, 0-100)

/** The music app's volume, 0-100, if it's louder than `to` (0-10). */
const louder = (to: number) => {
  const app = remote();
  const theirs = app ? (app.state()?.volume ?? 100) : 0;
  return theirs > to * 10 ? theirs : undefined;
};

// A video's: undone as it closes.
function duck(to: number) {
  ducked ??= { to };
  ducked.to = Math.min(ducked.to, to);
  const theirs = louder(ducked.to);
  if (theirs !== undefined) {
    ducked.app ??= remote();
    ducked.had ??= theirs;
    ducked.app!.volume(ducked.to * 10);
  }
  if (playing?.audio) playing.audio.volume = volume();
  notify();
}

// A call's: it stays, answered or not and after you leave, till you turn it up yourself.
function turnDown(to: number) {
  to = Math.min(to, ducked?.to ?? 10);
  ducked = null;
  if (louder(to) !== undefined) remote()!.volume(to * 10);
  if (playing && getSettings().musicLevel > to) updateSettings({ musicLevel: to });
  if (playing?.audio) playing.audio.volume = volume();
  notify();
}

/** The video closed: the volume as it was. */
export function unduck() {
  if (!ducked) return;
  const { app, had } = ducked;
  ducked = null;
  if (app && had !== undefined) app.volume(had);
  if (playing?.audio) playing.audio.volume = volume();
  notify();
}

/** The XMB's own song's level, 0-10. */
const level = () => Math.max(0, Math.min(ducked?.to ?? 10, getSettings().musicLevel));

export function stopPlayer() {
  generation++;
  dropUpcoming();
  if (!playing) return void remote()?.stop();
  silence();
  playing = null;
  setMusicBlocked(false);
  notify();
}

/** The place after `at` in the order (-1: that was the last), going round with Repeat on All. */
const after = (p: Playing, at: number) => (at + 1 < p.order.length ? at + 1 : getSettings().musicRepeat === "all" ? 0 : -1);

/** Load and play the song at `playing.at`. */
async function start() {
  const p = playing!;
  const gen = ++generation;
  silence();
  const e = p.queue[p.order[p.at]];
  notify();
  void readTags([e.path]).then(notify);
  let url: string;
  try {
    url = await urlFor(e.path);
  } catch (err) {
    console.warn("[DeckyXMB] couldn't load the song", err);
    if (gen === generation) stopPlayer();
    return;
  }
  if (gen !== generation) return URL.revokeObjectURL(url);
  const audio = document.createElement("audio");
  audio.src = url;
  audio.volume = volume();
  audio.addEventListener("ended", () => {
    if (playing?.audio !== audio) return;
    if (getSettings().musicRepeat === "one") {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    const next = after(p, p.at);
    if (next < 0) return stopPlayer();
    p.at = next;
    void start();
  });
  p.audio = audio;
  p.url = url;
  const plays = getSettings().musicPlays;
  updateSettings({ musicPlays: { ...plays, [e.path]: { n: (plays[e.path]?.n ?? 0) + 1, at: Date.now() } } });
  if (!p.paused) audio.play().catch((err) => console.warn("[DeckyXMB] music playback blocked", err));
  notify();
  const next = after(p, p.at);
  const path = next >= 0 ? p.queue[p.order[next]].path : null;
  if (path && path !== e.path && upcoming?.path !== path) {
    dropUpcoming();
    upcoming = { path, url: load(path) };
    upcoming.url.catch(() => {}); // a failure shows when it's played
  }
}

/** The queue's indexes in order, or mixed up with `first` leading. */
function ordering(length: number, first: number, mixed: boolean): number[] {
  const all = Array.from({ length }, (_, i) => i);
  if (!mixed) return all;
  const rest = all.filter((i) => i !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [first, ...rest];
}

/** ✕ on a song: play it, the rest of its list after it (the one playing carries on; a paused one resumes). */
export function playSong(queue: Entry[], index: number) {
  const now = nowPlaying();
  if (now?.path === queue[index].path) return void (now.paused && togglePause());
  const order = ordering(queue.length, index, getSettings().musicShuffle);
  silence();
  playing = { queue, order, at: order.indexOf(index), audio: null, url: "", paused: false };
  setMusicBlocked(true);
  for (const a of APPS) if (a.now()?.paused === false) a.pause();
  void start();
}

/** ✕ on a Spotify song: the XMB's own stops, and Spotify plays it (the one playing carries on; a paused one resumes). */
export function playSpotify(context: string, track: SpotifyTrack) {
  if (playing) stopPlayer();
  if (appleNow()?.paused === false) applePause();
  const now = spotifyNow();
  if (now?.path === track.uri) return void (now.paused && spotifyToggle());
  void playSpotifyTrack(context, track);
}

/** The same for an Apple Music song. */
export function playApple(context: string, index: number, track: AppleTrack) {
  if (playing) stopPlayer();
  if (spotifyNow()?.paused === false) spotifyPause();
  const now = appleNow();
  if (now?.path === track.uri) return void (now.paused && appleToggle());
  void playAppleTrack(context, index, track);
}

/** Repeat, Shuffle and the volume (0-10), of whichever's playing. */
export function playModes(): { repeat: "off" | "all" | "one"; shuffle: boolean; volume: number } {
  const s = getSettings();
  const theirs = !playing ? remote()?.state() : null;
  if (theirs) return { repeat: theirs.repeat ?? "off", shuffle: !!theirs.shuffle, volume: Math.round((theirs.volume ?? 100) / 10) };
  return { repeat: s.musicRepeat, shuffle: s.musicShuffle, volume: level() };
}
/** The music app what's shown is from, if it isn't the XMB's own. */
const theirs = () => (playing ? undefined : remote());

export function togglePause() {
  if (theirs()) return theirs()!.toggle();
  if (!playing) return;
  playing.paused = !playing.paused;
  if (playing.paused) playing.audio?.pause();
  else playing.audio?.play().catch(() => {});
  notify();
}

/** The next song, or back: to this one's start, or if it has only just begun, the one before. */
export function skip(way: 1 | -1) {
  if (theirs()) return theirs()!.skip(way);
  if (!playing) return;
  if (way < 0 && progress().at > 3 && playing.audio) {
    playing.audio.currentTime = 0;
    return notify();
  }
  const n = playing.order.length;
  playing.at = (playing.at + way + n) % n;
  playing.paused = false;
  void start();
}

export function cycleRepeat() {
  if (theirs()) return theirs()!.repeat();
  const next = { off: "all", all: "one", one: "off" } as const;
  updateSettings({ musicRepeat: next[getSettings().musicRepeat] });
  notify();
}

export function toggleShuffle() {
  if (theirs()) return theirs()!.shuffle();
  const mixed = !getSettings().musicShuffle;
  updateSettings({ musicShuffle: mixed });
  if (playing) {
    const cur = playing.order[playing.at];
    playing.order = ordering(playing.queue.length, cur, mixed);
    playing.at = playing.order.indexOf(cur);
    dropUpcoming();
  }
  notify();
}

export function changeVolume(by: 1 | -1) {
  const to = Math.max(0, Math.min(10, playModes().volume + by));
  if (theirs()) {
    ducked = null; // (chosen by hand: it stays)
    return theirs()!.volume(to * 10);
  }
  ducked = null;
  updateSettings({ musicLevel: to });
  if (playing?.audio) playing.audio.volume = volume();
  notify();
}

/** Re-renders when what's playing changes; returns a counter that changes with it. */
export const usePlayer = changes.use;
