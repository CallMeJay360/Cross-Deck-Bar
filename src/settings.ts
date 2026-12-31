import { call } from "@decky/api";
import { signal } from "./signal";
import type { DateFormat, TimeFormat } from "./datetime";

export type ThemeKey = "monthly" | "silver" | "gold" | "lime" | "pink" | "green" | "magenta" | "teal" | "blue" | "violet" | "amber" | "brown" | "red" | "plum" | "black";

/** The columns a game can be moved to, besides its own. */
export type MovedTo = "music" | "video" | "network";
export type MusicRoom = "pause" | "lower" | "lower4" | "lower3" | "lower2" | "lower1"; // paused, or turned down ("lower": to 5)

export interface Settings {
  enabled: boolean;
  theme: ThemeKey;
  wave: boolean;
  backgrounds: boolean; // fade in the selected game's art
  gameArt: "capsule" | "logo"; // a game drawn as its capsule art, or as its logo (Theme Settings > Game Icons)
  clock: boolean;
  batteryPercent: boolean; // the status bar's battery with its charge beside it (System Settings > Battery Percentage)
  friendCard: "level" | "art"; // the selected friend's card: their Steam level, or their game's art (System Settings > Friend Card)
  profileBackground: boolean; // the animated background of a Steam mini-profile on profile cards (System Settings > Profile Background)
  startupText: string; // shown with a chime as a game starts (System Settings > Startup Text); "" = no splash
  startupStyle: "classic" | "gameboot"; // what's behind the splash's text: black, or the PS3's wave turning red (System Settings > Startup Style)
  startupSound: string; // the splash's sound, if not the built-in chime: the chosen file's name (the backend keeps a copy)
  inGame: boolean; // the Steam button in a game opens the XMB over it, as the PS button did
  sounds: boolean;
  ps3Notifications: boolean; // Steam's pop-ups as the PS3's banner, at the top right (notifications.tsx)
  notificationSound: boolean; // those play Steam's sounds (trophies chime either way)
  discordHoldSeconds: number; // Steam's wait before a Discord sender's next pop-up, bundling them (0 to 5, its own; 0: each at once)
  bannerTimes: Record<string, number>; // seconds each kind of banner stays up, where changed (bannerTime.ts)
  gameConfirm: "launch" | "menu" | "page"; // what ✕ does on a game (△ opens its options); renamed from gameAction, so the new default applies
  installedOnly: boolean; // Game column shows installed games only
  // Folders in the Game column besides All Games (△ there to choose): Favorites, installed games, Steam's other collections
  gameFavorites: boolean;
  storeHideOwned: boolean; // what you have left out of them
  seasonal: boolean; // what's put up for the time of year: snow on the Store in winter
  storeList: boolean; // the Store's categories as lists, not grids (its View Mode)
  addOnsList: boolean; // and a game's add-ons
  gameInstalled: boolean;
  gameCollections: boolean; // the Collections folder: every collection, and Collection Settings
  collectionsByDefault: boolean; // saved since the Collections folder has been on to start with: without it, off was no one's choice
  shownCollections: string[]; // collections (by id) set On there: a folder each in the Game column By Album, with or without that one
  inGameReopen: boolean; // over a game, the XMB opens where it was left, not on the game (System Settings)
  seamlessRefresh: boolean; // a still of the XMB held while the plugin is updated or reloaded (cover.ts)
  tvApps: string[]; // the web apps installed from TV/Video Services (tv.ts), when each was last used, and Sort By and Group Content
  tvUsed: Record<string, number>;
  tvSort: "recent" | "az" | "za";
  tvGroup: "none" | "category";
  tvAppBrowser: Record<string, string>; // the browser chosen for each web app (its .desktop file)
  tvShortcuts: Record<string, number>; // each web app's non-Steam shortcut (hidden from the library)
  tvLayouts: string[]; // "shortcut:controller type" given the Web Browser layout already
  tvServers: Record<string, string>; // the address of your own server, for the web apps that need one
  tvShows: "rest" | "press"; // the services: up by themselves once the TV is rested on, or on ✕
  gameDemos: boolean; // the Demos folder (not used By Album, which has its own)
  movedGames: Record<string, MovedTo>; // games moved to other columns (by app id), out of the Game column
  trophyCollection: "xmb" | "page"; // how a game's trophies were last shown (△ switches): listed in the XMB (as the PS3), or the trophy page
  trophyGroups: boolean; // Group Content (△ on a game's trophies): its trophies by the DLC they came with (Steam Hunters' groups)
  trophyHidden: number[]; // games hidden from Trophy Collection (△ on one: Hide Game), besides those found to have no achievements
  trophyShowHidden: boolean; // Trophy Collection lists its hidden games too (△ on a game: Show Hidden Games)
  gameSort: "recent" | "az" | "za"; // the Game column's order (△ > Sort By)
  gameGroup: "all" | "local" | "album" | "az" | "za"; // how it's grouped into folders (△ > Group Content, or □)
  friendSort: "all" | "steam" | "discord" | "steamOnly" | "discordOnly"; // the Friends column with Steamcord (△ > Group By, or □)
  friendOrder: "standard" | "az" | "za"; // its order (△ > Sort By)
  discordOrder: "standard" | "az" | "za" | "recent"; // Discord Only's own
  gameFolderViews: Record<string, { sort?: "recent" | "az" | "za"; group?: "all" | "local" | "album" | "az" | "za" }>; // each Game column folder's own (△)
  shotView: "all" | "local" | "uploaded" | "every"; // ("all" is By Game; "every" is All, no folders)
  // which screenshots the Screenshots column lists (□)
  videoGroup: "all" | "album" | "game"; // how the Video column is grouped into folders (△ > Group Content, or □)
  musicFolders: string[]; // folders searched for songs besides Music (Music Settings)
  musicSort: "artist" | "album"; // the Music column's Sort By (△)
  musicGroup: "album" | "artist" | "genre" | "track" | "year" | "all"; // and Group Content
  musicPlays: Record<string, { n: number; at: number }>; // each song played: how often, and last when
  musicLevel: number; // the XMB's player, 0-10
  musicRepeat: "off" | "all" | "one";
  musicShuffle: boolean;
  musicForVideos: MusicRoom; // what a video, or a call, does to the music
  musicForDiscordCalls: MusicRoom;
  musicForSteamCalls: MusicRoom;
  musicAppControls: boolean; // the control panel opens with a press on a Spotify or Apple Music song
  appleShortcut: number; // the non-Steam shortcut Apple Music is started from, 0 none yet
  appleSignedIn: boolean; // Apple Music was signed in when last looked: its folders are there
  videoFolders: string[]; // folders scanned for videos besides Videos (Video Settings)
  trophySort: "original" | "name" | "newest" | "oldest" | "unearned" | "grade"; // a game's trophies, in the XMB (△ > Sort By) and on the trophy page (□): as the game lists them, by name, by when earned (or those not yet earned first, then the latest earned), or rarest first
  music: boolean; // play the game's ThemeDeck track while it's selected
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  customTheme: string; // an installed PS3 theme's id; "" = Original (the wave)
  wallpaper: string; // a Wallpaper Engine wallpaper's id, on show in place of the theme; "" = none
  wallpaperVideo: "on" | "off"; // Video wallpapers listed in Theme
  wallpaperWeb: "on" | "off"; // Web wallpapers listed in Theme
  wallpaperHidden: string[]; // those unticked in Choose Wallpapers
  themeShuffle: "off" | "on"; // another theme as a game closes, the system wakes or Steam starts (shuffle.ts)
  colourShuffle: "off" | "on" | "minute"; // another colour at those times too; "minute": also each minute on the XMB
  brightness: string; // the background dimmed by this many steps: "0" (Normal) to "5" (-5)
  deepBlacks: "off" | "on"; // an installed theme's background with video levels (16 is black), as PS3 footage often shows it
  iconColor: "0" | "1" | "2" | "3" | "4" | "5"; // how much of the wave's color the white icons take on (0: white)
  iconGlow: "off" | "default" | "bright"; // the selected icon's and picture's glow; "bright": spread into a picture's corners
  themeResolution: "native" | "1080p"; // an animated theme drawn at the screen's resolution, or at most 1080p (scaled up: less work)
  waveGlow: "low" | "medium" | "high" | "native"; // how finely the original wave's glow is drawn ("native": at the wave's resolution)
  waveResolution: string; // the height the original wave is drawn at (resolution.ts); "" = the lowest on offer
  profileColour: string; // your colour (your profile, and your entry atop Friends): one of the PS3's twenty; "" = none chosen
  steamHold: string; // seconds the Steam button is held for its menu: "1" to "5" (Controller Settings > Steam Button Hold)
  controllerGlyphs: string; // the button images shown throughout Steam: "ds2" / "ds3" (DualShock 2 / 3), "xmb", or "steam" (Steam's own)
}

export const DEFAULTS: Settings = {
  enabled: true,
  theme: "monthly",
  wave: true,
  backgrounds: true,
  gameArt: "capsule",
  clock: true,
  batteryPercent: false,
  friendCard: "level",
  profileBackground: true,
  startupText: "Steam Deck",
  startupStyle: "classic",
  startupSound: "",
  inGame: true,
  sounds: true,
  ps3Notifications: true,
  notificationSound: false,
  discordHoldSeconds: 5,
  bannerTimes: {},
  gameConfirm: "launch",
  installedOnly: true,
  gameFavorites: false,
  storeHideOwned: false,
  seasonal: true,
  storeList: false,
  addOnsList: false,
  gameInstalled: false,
  gameCollections: true,
  collectionsByDefault: true,
  shownCollections: [],
  seamlessRefresh: true,
  inGameReopen: false,
  gameDemos: false,
  movedGames: {},
  tvApps: [],
  tvUsed: {},
  tvSort: "recent",
  tvGroup: "none",
  tvShows: "rest",
  tvAppBrowser: {},
  tvServers: {},
  tvLayouts: [],
  tvShortcuts: {},
  trophyCollection: "xmb",
  trophyGroups: true,
  trophyHidden: [],
  trophyShowHidden: false,
  gameSort: "recent",
  gameGroup: "all",
  friendSort: "all",
  friendOrder: "standard",
  discordOrder: "standard",
  gameFolderViews: {},
  shotView: "all",
  musicFolders: [],
  musicSort: "album",
  musicGroup: "album",
  musicPlays: {},
  musicLevel: 5,
  musicRepeat: "off",
  musicShuffle: false,
  musicForVideos: "pause",
  musicForDiscordCalls: "pause",
  musicForSteamCalls: "pause",
  musicAppControls: true,
  appleShortcut: 0,
  appleSignedIn: false,
  videoFolders: [],
  videoGroup: "all",
  trophySort: "original",
  music: true,
  dateFormat: "DMY",
  timeFormat: "24h",
  customTheme: "",
  wallpaper: "",
  wallpaperVideo: "on",
  wallpaperWeb: "on",
  wallpaperHidden: [],
  themeShuffle: "off",
  colourShuffle: "off",
  brightness: "0",
  deepBlacks: "off",
  themeResolution: "native",
  iconColor: "0",
  iconGlow: "off",
  waveResolution: "",
  waveGlow: "medium",
  steamHold: "1",
  controllerGlyphs: "xmb",
  profileColour: "",
};

let current: Settings = { ...DEFAULTS };
let loaded = false;
const changes = signal();
const notify = changes.notify;

// Nothing is saved until the saved settings have been read: saving before then would put the defaults over them. Changes
// made meanwhile are held, then saved on top of what was read.
let read = false;
let held: Partial<Settings> = {};
let reading: Promise<void> | undefined;

function readSaved(): Promise<void> {
  reading ??= call<[], Partial<Settings> | null>("get_settings")
    .then((saved) => {
      // (up to 1.0.1 it was the Video column or none)
      const { videoGames, ...rest } = (saved ?? {}) as Partial<Settings> & { videoGames?: number[] };
      const next = { ...DEFAULTS, ...rest };
      if (videoGames?.length && !rest.movedGames) next.movedGames = Object.fromEntries(videoGames.map((id) => [id, "video" as const]));
      // (saved while it was off to start with: on now, and what's chosen from here is kept)
      if (!rest.collectionsByDefault) next.gameCollections = true;
      // (the glow was pictures' alone, and on to start with: off now, but Brighter was someone's choice)
      if (!rest.iconGlow && (rest as { pictureGlow?: string }).pictureGlow === "bright") next.iconGlow = "bright";
      current = { ...next, ...held };
      read = true;
      if (Object.keys(held).length) save();
      held = {};
      notify();
    })
    .finally(() => (reading = undefined));
  return reading;
}

const save = () => void call("set_settings", current).catch(() => {});

const RETRY_MS = [1000, 3000, 10000, 30000];

/** Reads the settings; if the backend can't be asked, the defaults are shown and it's tried again behind them. */
export async function initSettings() {
  const retry = (i: number) => {
    if (i < RETRY_MS.length) setTimeout(() => read || readSaved().catch(() => retry(i + 1)), RETRY_MS[i]);
  };
  await readSaved().catch(() => retry(0));
  loaded = true;
  notify();
}

export const getSettings = () => current;

export const subscribeSettings = changes.subscribe;

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  notify();
  if (read) return save();
  held = { ...held, ...patch };
  void readSaved().catch(() => {});
}

/** Whether the saved settings are in (till then they're the ones to begin with). */
export const settingsLoaded = () => loaded;

export function useSettings(): [Settings, boolean] {
  changes.use();
  return [current, loaded];
}
