// The XMB's columns and items. Built fresh from Steam's stores each time the
// home is shown, so new installs / collections appear without a restart.
import { BANNER_KINDS, bannerSeconds, bannerSecondsChoices, setBannerSeconds } from "../bannerTime";
import { showAddFriend } from "../addFriend";
import { addVideoFolder, allVideos, openClip, removeVideoFolder, Video } from "../videos";
import { DATE_FORMATS, formatDateTime, TIME_FORMATS } from "../datetime";
import { hasSteamcord, openSteamcord } from "../discord";
import { callAccount, call as ringSteam, canInviteToGame, inviteToGame, leaveRoom, Party, placeNow, playsTogether, playTogether, sayDiscord, showParty } from "../party";
import { allFriends, discordOn, discordReady, discordStarting, FRIEND_SORTS, hasDiscordFriends, openCallView, openDiscordChat, refreshDiscordFriends, turnDiscord } from "../discordFriends";
import { isLive, leaveCall, onDiscordCallWith, ringDiscord, watchCalls } from "../partyCalls";
import { ChatEntry, clearInbox, dismissNotice, InboxEntry, loadChats, loadInbox, openChat } from "../inbox";
import { compareWithFriends } from "../compare";
import { askNewCollection } from "../collectionActions";
import { Friend, loadMe, MY_STATUSES, myStatus, friendJoin, openFriendGame, openProfile, setMyStatus } from "../friends";
import {
  allGameIds,
  allGamesByName,
  isShortcut,
  isDemo,
  CDN,
  collections,
  Collection,
  Game,
  gameByAppid,
  openAchievements,
  showTrophyPage,
  hideTrophyGame,
  trophyGameHidden,
  knownAchievementProgress,
  syncAchievements,
  openGamePage,
  recentGames,
  refreshAchievementProgress,
  Trophy,
  trophyList,
  canGroup,
  setTrophyGroups,
  trophySections,
  countOf,
  AchievementProgress,
  watchTrophyList,
  soundtracks,
  sortTrophies,
  TROPHY_SORTS,
} from "../library";
import {
  BluetoothDevice,
  bluetoothAvailable,
  bluetoothDevices,
  bluetoothEnabled,
  connectDevice,
  disconnectDevice,
  forgetDevice,
  setBluetoothEnabled,
  setDeviceTrusted,
  setDeviceWake,
  foundDevices,
  pairDevice,
  searchForDevices,
} from "../bluetooth";
import {
  connectionStatus,
  connectNetwork,
  connectWithDialog,
  disconnectNetwork,
  forgetNetwork,
  Network,
  networkAvailable,
  networkManaged,
  networks,
  scanForNetworks,
  setAutoconnect,
  setWifiEnabled,
  testConnection,
  testingLines,
  wifiAvailable,
  wifiEnabled,
} from "../network";
import { chatImages, deleteChatImage } from "../chatImages";
import { allScreenshots, Shot } from "../screenshots";
import { addAccount, loadAccounts, switchAccount } from "../accounts";
import { allWallpapers, applyWallpaper, listedWallpapers, toggleListed } from "../wallpapers";
import { resolutionName, waveHeight, waveHeights } from "../resolution";
import { MusicRoom, MovedTo, getSettings, Settings, ThemeKey, updateSettings } from "../settings";
import { addMusicFolder, allSongs, coverOf, readCovers, readTags, removeMusicFolder, Song, tagsOf } from "../localMusic";
import { hushMusic, nowPlaying, playApple, playSong, playSpotify } from "../player";
import { appleLists, appleStarting, appleState, appleTracks, unplayable, installApple, openApple, showAppleSignIn } from "../appleMusic";
import { installSpotify, openSpotify, playlists, playlistTracks, showSignIn, spotifyState } from "../spotify";
import { NO_COVER, songLength } from "./MusicScreens";
import { albumTracks, Track } from "../soundtracks";
import * as sys from "../system";
import { cartSummary } from "../cart";
import { allPaused, cancelDownload, Download, downloadingApps, downloads, moveDownload, pauseAll, pauseDownload, progressSummary, resumeDownload, watchDownloads } from "../downloads";
import {
  AUDIO_STEPS,
  AudioDirection,
  audioDevice,
  audioDeviceOptions,
  audioHas,
  audioVolume,
  changeHostname,
  changeStartupText,
  chooseStartupSound,
  useBuiltInStartupSound,
  developerMode,
  setAudioDevice,
  setAudioVolume,
  setUiSounds,
  uiSounds,
  adaptiveBrightness,
  adaptiveBrightnessAvailable,
  BRIGHTNESS_STEPS,
  brightnessAvailable,
  displayBrightness,
  displaySupported,
  gameResolution,
  gameResolutionAvailable,
  gameResolutions,
  hdrAvailable,
  hdrEnabled,
  MAGNIFIER_SCALES,
  magnifierAvailable,
  magnifierScale,
  NIGHT_TINTS,
  nightMode,
  nightModeEnd,
  nightModeHours,
  nightModeSchedule,
  nightModeStart,
  nightModeTint,
  setAdaptiveBrightness,
  setDisplayBrightness,
  setGameResolution,
  setHdrEnabled,
  setMagnifierScale,
  setNightMode,
  setNightModeEnd,
  setNightModeSchedule,
  setNightModeStart,
  setNightModeTint,
  languageNeedsRestart,
  setDeveloperMode,
  setSystemLanguage,
  systemHostname,
  systemInformation,
  systemLanguage,
  systemLanguages,
} from "../systemSettings";
import { playSound, playStartupChime } from "../sound";
import { updateStatus, UpdateState, updatesSupported } from "../updates";
import { selfUpdate, updateAvailable } from "../selfUpdate";
import { applyTheme, browseTheme, deleteTheme, installedThemes, themePreview } from "../themes";
import { closeInGame, openControllerSettings, otherGames, quitGame, backOverGame } from "../ingame";
import { gameWindowList, switchGameWindow } from "../windows";
import { IconName } from "./icons";
import { LOCKED_TROPHY } from "./locked";
import { Tier, tierOf } from "./TrophyPage";
import { GLYPH_SETS } from "../glyphs";
import { foundGames } from "../search";
import { runningIds } from "../running";
import { TV_CATEGORIES, TvService, tvArt, tvControls, tvDelete, tvInstalled, tvOn, tvShow, tvStart } from "../tv";
import { runningWebApp, webKey } from "../webApp";
import { BRIGHTNESS_OPTIONS, COLOUR_OPTIONS, rgb, swatchColor } from "./theme";

export interface Item {
  id: string;
  label: string;
  sub?: string;
  description?: string; // shown under the selected item (PS3 help text)
  live?: true; // its description shows whether it's selected or not (a call that's on)
  icon?: IconName;
  badge?: boolean; // the PS3's small wrench disc on Settings-column icons
  game?: Game;
  art?: string[]; // landscape art, drawn like a game's
  dot?: true; // the orb on its icon (Party Chat with a call on, a web app running)
  folderView?: string; // a Game column folder with a Sort By and Group Content of its own (△): its id
  folderArt?: true; // (in a folder's shape: a group of games, its first one's art in it)
  collection?: Collection; // one of Steam's collections' folders: △ can rename, hide or delete it, □ groups what's in it
  logo?: string[]; // (in place of art, with Game Icons: Logo) a game's logo, then its art
  cover?: string[]; // square art in place of the icon (a soundtrack's album cover)
  folderCover?: string[]; // a music folder's: the first cover among its songs, shown in the folder
  musicFolder?: { songs?: Song[]; dir?: string; loose?: boolean }; // △: Sort By, Group Content, then Play, Delete (your songs) and Information
  library?: true; // a song listed by Group Content's All, so △ and □ choose that here too
  file?: string; // one of your own songs' file (△ > Delete)
  trackPath?: string; // a soundtrack track's
  soundtrack?: number | "all"; // a soundtrack's folder, or the folder of them all
  song?: string; // one of your own songs: its "artist / album", over its title, its cover large while selected
  player?: true; // a song to play here: ✕ brings up the music's control panel with it
  spotify?: true; // Spotify itself: △ has Choose Executable and Delete
  apple?: true; // Apple Music: △ likewise
  onEnter?: () => void; // ✕ opening its folder (not a folder reopened by itself)
  unavailable?: boolean; // a song that can't be played: dimmed
  playing?: "on" | "paused"; // what's playing: the broken ring, its album over its title (✕: the small control panel)
  run?: () => void;
  ownSound?: true; // what running it opens makes its own sound (a second from the XMB would be a double click)
  confirm?: string; // ask before running (power actions)
  confirmScreen?: boolean; // ask it as the PS3 does turning off: the whole screen, not a dialog over the XMB
  opens?: "news" | "cart" | "store" | "update" | "plugin" | "tv"; // ✕ shows What's New, the shopping cart, the Store, System Update or Cross-Deck-Bar Update
  confirmNo?: true; // it starts on No (what's not saved is lost)
  children?: () => Item[]; // a folder: ✕ opens it as a nested column
  byLetter?: true; // (a folder in order of name: L1 R1 go through it a letter at a time)
  whileOpen?: () => () => void; // a folder: started as it's opened, the stop it returns called as it's left
  search?: true; // Search: a folder with a text box over it, listing what's found
  startAt?: () => string | undefined; // a folder: the id of the item it opens on (✕ on it), not the one last selected
  choices?: Choices; // a setting: ✕ opens its options in the side panel
  friend?: Friend; // a Steam friend: drawn as a PS3 friend entry
  mine?: true; // the account signed in (Users): the PS3's diamond beside it, and where the column starts
  me?: true; // you, atop the friends: ✕ shows your profile
  notice?: true; // one of Notifications' or Chats': drawn as a friend entry, but ✕ answers it (not their profile)
  dismiss?: () => void; // □ takes it off the list
  actions?: () => Action[]; // ✕ opens these in the side panel
  panel?: () => Action[]; // the same, read afresh as they change (switches), with `note` said under them
  note?: string;
  value?: string; // shown in the value column, as a setting's is (Hostname)
  screen?: { title: string; icon: IconName; lines: () => Promise<[string, string][]>; pending?: () => [string, string][]; download?: number; art?: string[] }; // ✕ shows a PS3 information screen (System Information); pending: its lines till then; download: a download's own (its app id), art: its game's
  trophy?: { tier: Tier; earned: boolean }; // one of a game's trophies, listed in the XMB: its cup beside its name
  options?: { label: string; run?: () => void; actions?: () => Action[] }; // △ does this, or opens these in the side panel
  trophies?: number; // a Trophy Collection entry (this app's): its name always shown, its progress beside it
  groupProgress?: AchievementProgress; // one of a game's trophy groups (a DLC's): shown as an entry, with its own progress
  download?: true; // one of Download Management's: its logo in a glass pill, its progress under its name
  video?: string; // a video file's path: ✕ plays it full screen
  picture?: string; // a screenshot: ✕ shows it full screen (◀ ▶ through the others beside it)
}

export interface Action {
  id: string;
  label: string;
  sub?: string;
  icon: IconName;
  checked?: boolean; // the current one of a choice; with tick, whether it's on
  tick?: true; // on or off: a little square beside it, filled while on
  head?: boolean; // listed apart, above the rest (Notifications' Clear All)
  confirm?: string; // ask before running (Forget)
  confirmScreen?: boolean; // ask it as the PS3 does turning off: the whole screen (a download's Cancel)
  select?: true; // does what ✕ on the item does (a download's Status: its information)
  value?: string; // shown at the right of it, in a plain list (On / Off)
  keepOpen?: boolean; // runs without closing the panel
  square?: boolean; // a grouping □ steps through too, shown beside it
  more?: SubOption[]; // its ▸ submenu, opened with ✕ or ▶ (a trophy's Sort By)
  zoom?: boolean; // while it's selected the list behind shows every row at full size, as the PS3 does under Sort By
  run: () => void;
}

// The Users column's accounts: yours (✕ opens Steam's menu), the others saved here (✕ asks, then switches to it) and Add
// Account. Both restart Steam, so with a game running the question warns of it and starts on No.
function accountItems(): Item[] {
  const playing = otherGames(0).length > 0;
  const ask = (text: string) => ({
    confirm: playing ? `${text}\nThe game you're playing will be closed.` : text,
    confirmScreen: true,
    ...(playing && { confirmNo: true as const }),
  });
  return [
    { id: "add-user", label: "Add Account", icon: "addUser", ...ask("Do you want to add another account?\nSteam will restart at its sign-in screen."), run: () => void addAccount() },
    ...loadAccounts().map((a): Item => ({
      id: a.current ? "user" : `user:${a.accountName}`,
      label: a.name,
      icon: "users", // (if it has no picture)
      ...(a.avatar.length && { cover: a.avatar }),
      ...(a.current ? { mine: true as const, sub: "Signed in", run: sys.openSteamMenu } : { ...ask("Are you sure you want to switch?"), run: () => void switchAccount(a.accountName) }),
    })),
  ];
}

const SORTS: [Settings["discordOrder"], string][] = [
  ["standard", "Standard"],
  ["az", "A to Z"],
  ["za", "Z to A"],
  ["recent", "Recents"],
];

/** △ on a friend, at the top, with Discord's among them: how they're sorted and grouped. */
function friendRows(): Action[] {
  if (!hasDiscordFriends()) return [];
  const s = getSettings();
  const own = s.friendSort === "discordOnly"; // (its own order, with Recents)
  const order = own ? s.discordOrder : s.friendOrder;
  const sortBy = (id: Settings["discordOrder"]) => {
    updateSettings(own ? { discordOrder: id } : { friendOrder: id as Settings["friendOrder"] });
    if (id === "recent") void refreshDiscordFriends();
  };
  return [
    { id: "sort", label: "Sort By", icon: "setting", head: true, zoom: true, more: SORTS.filter(([id]) => own || id !== "recent").map(([id, label]) => ({ id, label, checked: order === id, run: () => sortBy(id) })), run: () => {} },
    { id: "group", label: "Group By", icon: "setting", head: true, zoom: true, square: true, more: FRIEND_SORTS.map(([id, label]) => ({ id, label, checked: s.friendSort === id, run: () => updateSettings({ friendSort: id }) })), run: () => {} },
  ];
}

const sure = (name: string) => `Are you sure you want to call ${name}?`;

/** Call, into Party Chat's voice chat; Leave Call while you're on one with them. */
function steamCallAction(f: Friend): Action {
  const account = Number(BigInt.asUintN(32, BigInt(f.steamid)));
  if (callAccount() === account) return { id: "leave", label: "Leave Call", icon: "quit", run: leaveRoom };
  return {
    id: "call",
    label: "Call",
    icon: "headset",
    confirm: sure(f.name),
    run: () => callFriend(f),
  };
}

/** Into Party Chat's voice chat with a Steam friend, ringing them (unless you're on a call with them already). */
export function callFriend(f: Friend) {
  const account = Number(BigInt.asUintN(32, BigInt(f.steamid)));
  if (callAccount() !== account) ringSteam(account);
  showParty("steam");
}

/** Into the voice chat with them (rung, if you aren't) and invited: each only where the game being played has it. */
function steamInviteActions(f: Friend): Action[] {
  const account = Number(BigInt.asUintN(32, BigInt(f.steamid)));
  const invite = (id: string, label: string, icon: IconName, to: string, send: (account: number) => boolean): Action => ({
    id,
    label,
    icon,
    confirm: callAccount() === account ? `Invite ${f.name} to ${to}?` : `Are you sure you want to call ${f.name} and invite them to ${to}?`,
    run: () => {
      if (callAccount() !== account) ringSteam(account);
      showParty("steam");
      if (!send(account)) sayDiscord("Steam couldn't send the invitation");
    },
  });
  return [
    ...(playsTogether() ? [invite("together", "Remote Play Together", "game", "Remote Play Together", playTogether)] : []),
    ...(canInviteToGame() ? [invite("invite-game", "Invite to Game", "game", "your game", inviteToGame)] : []),
  ];
}

/** The same for Discord, with Steamcord's view of the call over the XMB (○ closes it). */
function discordCallAction(f: Friend): Action {
  if (onDiscordCallWith(f.steamid)) return { id: "leave", label: "Leave Call", icon: "quit", run: () => void leaveCall("discord") };
  return {
    id: "call",
    label: "Call",
    icon: "headset",
    confirm: sure(f.name),
    run: () =>
      void ringDiscord(f.steamid).then(
        () => openCallView(backOverGame()),
        (e) => {
          console.warn("[DeckyXMB] Discord call not started", e);
          sayDiscord("The call couldn't be started");
        },
      ),
  };
}

function friendItem(f: Friend): Item {
  return {
    id: `friend:${f.steamid}`,
    label: f.name,
    friend: f,
    // (✕ shows their profile, as yours)
    options: {
      label: "Options",
      actions: () => {
        const join = friendJoin(f); // (asked as the menu opens: what's joinable changes)
        return [
          ...friendRows(),
          ...(join ? [{ id: "join", label: "Join Game", sub: f.game, icon: "game" as IconName, run: join }] : []),
          { id: "profile", label: "View Profile", icon: "users", run: () => openProfile(f) },
          { id: "chat", label: "Open Chat", icon: "chat", run: () => openChat(Number(BigInt.asUintN(32, BigInt(f.steamid)))) },
          steamCallAction(f),
          ...steamInviteActions(f),
          ...(f.appid ? [{ id: "game", label: "Game Details", sub: f.game, icon: "game" as IconName, run: () => openFriendGame(f) }] : []),
        ];
      },
    },
  };
}

/** A Discord friend among Steam's (with Steamcord): ✕ opens your chat with them, Steamcord's. */
function discordFriendItem(f: Friend): Item {
  const chat = () => openDiscordChat(f, backOverGame());
  return {
    id: `dfriend:${f.steamid}`,
    label: f.name,
    friend: f,
    run: chat,
    ownSound: true,
    options: { label: "Options", actions: () => [...friendRows(), { id: "chat", label: "Open Chat", icon: "chat", run: chat }, discordCallAction(f)] },
  };
}

/** One of Notifications': ✕ on a message opens Steam's chat; on an invite or request, Accept or Decline. */
function noticeItem(n: InboxEntry): Item {
  const f = n.from;
  const profile: Action = { id: "profile", label: "View Profile", icon: "users", run: () => openProfile(f) };
  const actions = (): Action[] => [
    ...(n.accept ? [{ id: "accept", label: "Accept", icon: "check" as IconName, run: n.accept }] : []),
    ...(n.decline ? [{ id: "decline", label: "Decline", icon: "decline" as IconName, run: n.decline }] : []),
    profile,
  ];
  return {
    id: n.id,
    label: f.name,
    friend: f,
    notice: true,
    dismiss: () => dismissNotice(n),
    ...(n.open ? { run: n.open, ...(f.discord ? { ownSound: true as const } : {}) } : { actions }),
    options: {
      label: "Options",
      actions: () => [
        { id: "clear", label: "Clear All", icon: "decline", head: true, run: clearInbox }, // (apart, above the rest)
        ...(n.open ? [{ id: "chat", label: "Open Chat", icon: "chat" as IconName, run: n.open }, ...(f.discord ? [] : [profile])] : actions()),
        { id: "dismiss", label: "Dismiss", icon: "decline", run: () => dismissNotice(n) },
      ],
    },
  };
}

/** Notifications, atop Friends: a folder of what's waiting for you. */
function inboxItem(): Item {
  const waiting = loadInbox().length;
  return {
    id: "notifications",
    label: "Notifications",
    sub: waiting ? `${waiting} new` : undefined,
    icon: "bell",
    children: () => {
      const items = loadInbox().map(noticeItem);
      return items.length ? items : [{ id: "none", label: "No new notifications", icon: "bell" }];
    },
  };
}

/** One of Chats': ✕ opens the conversation. */
function chatItem({ account, from, open }: ChatEntry): Item {
  return {
    id: `chat:${account}`,
    label: from.name,
    friend: from,
    notice: true,
    run: open,
    options: {
      label: "Options",
      actions: () => [
        { id: "chat", label: "Open Chat", icon: "chat", run: open },
        { id: "profile", label: "View Profile", icon: "users", run: () => openProfile(from) },
      ],
    },
  };
}

/** Friends & Chat: your conversations, and Steam's own friends list in its side panel. */
function friendsChatItem(): Item {
  return {
    id: "friends",
    label: "Friends & Chat",
    icon: "mail",
    children: () => [
      {
        id: "chats",
        label: "Chats",
        icon: "chats",
        children: () => {
          const items = loadChats().map(chatItem);
          return items.length ? items : [{ id: "none", label: "No chats yet", icon: "chats" }];
        },
      },
      { id: "steam", label: "Steam Friends", icon: "steam", run: sys.openFriends },
    ],
  };
}

const liveMark = (which: Party) => (isLive(which) ? { description: "Active", live: true as const } : {});

/** Atop Party Chat while a call's on, and only then: ✕ leaves it (both, with two on). */
function leaveCallItems(): Item[] {
  const live = (["discord", "steam"] as const).filter(isLive);
  if (!live.length) return [];
  return [{ id: "leave-call", label: "Leave Call", icon: "quit", run: () => live.forEach((which) => void leaveCall(which)) }];
}

/** Party Chat: a voice call, on Steam or Discord. */
function partyItem(): Item {
  return {
    id: "party",
    label: "Party Chat",
    icon: "headset",
    options: { label: "Options" }, // (△: leave the call you're in: XMBHome)
    ...(isLive("steam") || isLive("discord") ? { dot: true as const } : {}),
    whileOpen: watchCalls,
    children: () => [
      ...leaveCallItems(),
      ...(hasSteamcord() ? [{ id: "discord-call", label: "Discord Call", icon: "discord" as IconName, run: () => showParty("discord"), ...liveMark("discord") }] : []),
      { id: "steam-call", label: "Steam Call", icon: "steam", run: () => showParty("steam"), ...liveMark("steam") },
    ],
  };
}

/** You, atop the friends: ✕ shows your profile, △ sets your status. */
function meItem(f: Friend): Item {
  return {
    id: "me",
    label: f.name,
    friend: f,
    me: true,
    options: {
      label: "Online Status",
      actions: () => [...friendRows(), ...MY_STATUSES.map(([id, label]): Action => ({ id, label, icon: "users", checked: myStatus() === id, run: () => setMyStatus(id) }))],
    },
  };
}

export interface Choices {
  options: { value: string; label: string; image?: string }[];
  current: () => string;
  set: (value: string) => void;
  swatch?: (value: string) => string; // colour choices: shown as the PS3's colour squares
  brightness?: boolean; // the background fades to each option's brightness as it's selected (Brightness)
  plain?: boolean; // shown as a plain list of names (as Theme's and Colour's are), not the options panel
  above?: () => Item | undefined; // a second head item, under head (Wallpaper Engine Settings)
  head?: Item; // shown as the PS3's plain list of names (Theme), with this apart above them (Install); ✕ opens it
  more?: (value: string) => SubOption[] | undefined; // an option's ▸ submenu, opened with ✕ or ▶ (Theme: Apply, Delete, Information)
  picture?: (value: string) => string | null | undefined; // shown while an option's submenu is open (a theme's preview)
}

/** An entry in an option's ▸ submenu. */
export interface SubOption {
  id: string;
  label: string;
  run?: () => void;
  checked?: boolean; // the current choice: the submenu opens on it (Sort By)
  tick?: true; // one of several to tick on or off (checked): ✕ does it, the list staying open
  disabled?: boolean; // shown dimmed, and can't be chosen
  confirm?: string; // ask first (Delete)
  confirmScreen?: boolean; // ask it as the PS3 does: the whole screen, not a dialog over the XMB (a theme's Delete)
  info?: () => { title: string; lines: [string, string][] }; // shows this instead (Information)
}

/** A setting with a fixed list of options; its current value shows in the value column. */
/** Theme Settings > Resolution of Original Wave: the sizes the screen it's on has. */
const waveResolutionItem: Item = {
  id: "th-wave-resolution",
  label: "Resolution of Original Wave",
  description: "Higher is sharper, but costs more performance, and more battery on a handheld.",
  icon: "setting",
  choices: {
    get options() {
      return waveHeights().map((h) => ({ value: String(h), label: resolutionName(h) }));
    },
    current: () => String(waveHeight()),
    set: (waveResolution) => updateSettings({ waveResolution }),
  },
};

function settingItem<K extends keyof Settings>(
  id: string,
  label: string,
  description: string,
  key: K,
  labels: Record<string, string>,
  swatch?: Choices["swatch"],
): Item {
  const choices: Choices = {
    options: Object.entries(labels).map(([value, l]) => ({ value, label: l })),
    current: () => String(getSettings()[key]),
    set: (value) => updateSettings({ [key]: value } as Partial<Settings>),
    swatch,
  };
  return { id, label, description, icon: "setting", choices };
}

const WALLPAPER = "we:"; // before a wallpaper's id among Theme's options

/** Theme > Wallpaper Engine Settings: which of the downloaded wallpapers Theme lists. */
const wallpaperSettings: Item = {
  id: "th-wallpapers",
  label: "Wallpaper Engine Settings",
  icon: "setting",
  note: "Wallpapers may affect performance and battery life.",
  panel: () => {
    const s = getSettings();
    const toggle = (id: string, label: string, key: "wallpaperVideo" | "wallpaperWeb"): Action => ({
      id,
      label,
      icon: "setting",
      value: s[key] === "on" ? "On" : "Off",
      keepOpen: true,
      run: () => updateSettings({ [key]: s[key] === "on" ? "off" : "on" }),
    });
    return [
      toggle("we-video", "Video Wallpapers", "wallpaperVideo"),
      toggle("we-web", "Web Wallpapers", "wallpaperWeb"),
      {
        id: "we-choose",
        label: "Choose Wallpapers",
        icon: "setting",
        more: allWallpapers().map((w) => ({ id: w.id, label: w.title, tick: true as const, checked: !s.wallpaperHidden.includes(w.id), run: () => toggleListed(w.id) })),
        run: () => {},
      },
    ];
  },
};

/** Theme Settings > Theme (as on the PS3): Install on its own above Original (the wave), then the installed PS3 themes. */
function themePicker(): Item {
  return {
    id: "th-theme",
    label: "Theme",
    icon: "setting",
    description: "Sets for use of a preset combination of elements such as colour, background or icons.",
    choices: {
      head: {
        id: "th-install",
        label: "Install",
        icon: "download",
        description: "Installs a PS3 theme (.p3t or .pkg). Choose a licence (.rap) for a theme that needs one.",
        run: () => void browseTheme(),
      },
      above: () => (allWallpapers().length ? wallpaperSettings : undefined),
      // (read as they're listed: wallpapers switched on or off, or newly downloaded)
      get options() {
        return [
          { value: "", label: "Original" },
          ...installedThemes().map((t) => ({ value: t.id, label: t.name, image: t.thumbData ?? undefined })),
          ...listedWallpapers().map((w) => ({ value: WALLPAPER + w.id, label: w.title })),
        ];
      },
      current: () => (getSettings().wallpaper ? WALLPAPER + getSettings().wallpaper : getSettings().customTheme),
      set: (value) => (value.startsWith(WALLPAPER) ? applyWallpaper(value.slice(WALLPAPER.length)) : void applyTheme(value)),
      more: (value) => {
        const t = installedThemes().find((t) => t.id === value);
        if (!t) return undefined; // Original
        return [
          { id: "apply", label: "Apply", run: () => void applyTheme(t.id) },
          { id: "delete", label: "Delete", confirm: `Do you want to delete "${t.name}"?`, confirmScreen: true, run: () => void deleteTheme(t.id) },
          { id: "info", label: "Information", info: () => ({ title: t.name, lines: [["Location", t.path ?? "Unknown"]] }) },
        ];
      },
      picture: (value) => (value ? themePreview(value) : undefined),
    },
  };
}

const themeFolder: Item = {
  id: "s-theme",
  label: "Theme Settings",
  icon: "theme",
  children: () => [
    themePicker(),
    plainItem(
      settingItem(
        "th-shuffle",
        "Theme Shuffle",
        "Whenever you close a game, wake or power on your device, or come back from desktop mode, your wallpaper shuffles.",
        "themeShuffle",
        { off: "Off", on: "On" },
      ),
    ),
    plainItem(
      settingItem(
        "th-colour-shuffle",
        "Colour Shuffle",
        "Whenever you close a game, wake or power on your device, or come back from desktop mode, your colour shifts.",
        "colourShuffle",
        { off: "Off", on: "On", minute: "On - 1 Minute" },
      ),
    ),
    settingItem("th-colour", "Colour", "Sets the colour of the background and options menu.", "theme", COLOUR_OPTIONS as Record<string, string>, (v) =>
      rgb(swatchColor(v as ThemeKey)),
    ),
    brightnessItem(),
    plainItem(
      settingItem("th-game-art", "Game Icons", "Shows each game as its capsule art, or as its logo.", "gameArt", {
        capsule: "Capsule",
        logo: "Logo",
      }),
    ),
    plainItem(waveResolutionItem),
    plainItem(
      settingItem("th-wave-glow", "Wave Glow Quality", "Higher is finer, but costs more performance and battery. Native is the wave's own resolution, best plugged in.", "waveGlow", {
        low: "Low",
        medium: "Medium",
        high: "High",
        native: "Native",
      }),
    ),
    plainItem(
      settingItem(
        "th-resolution",
        "Resolution",
        "Draws an animated theme at the screen's resolution, or at 1080p (as PS3 themes were made) for less work.",
        "themeResolution",
        { native: "Native", "1080p": "1080p" },
      ),
    ),
    plainItem(
      settingItem("th-deep", "Deep Blacks", "Deepens the darkest tones of a theme's background, as PS3 footage often shows them.", "deepBlacks", {
        off: "Off",
        on: "On",
      }),
    ),
    plainItem(
      settingItem("th-icon-color", "Icon Color Intensity", "How much of the wave's color the icons take on, with the original theme.", "iconColor", {
        "0": "0",
        "1": "1",
        "2": "2",
        "3": "3",
        "4": "4",
        "5": "5",
      }),
    ),
    plainItem(
      settingItem("th-glow", "Icon Glow Size", "Whether what's selected glows, and how far.", "iconGlow", {
        off: "Off",
        default: "Standard",
        bright: "Brighter",
      }),
    ),
  ],
};

function plainItem(it: Item): Item {
  it.choices!.plain = true;
  return it;
}

/** Theme Settings > Brightness: dims the background; each option previews as it's selected, as on the PS3. */
function brightnessItem(): Item {
  const it = plainItem(settingItem("th-brightness", "Brightness", "Adjusts the brightness of the background.", "brightness", BRIGHTNESS_OPTIONS));
  it.choices!.brightness = true;
  return it;
}

/** Settings > Controller Settings: the button symbols shown (here and throughout Steam), then Steam's own Controller page. */
const controllerFolder: Item = {
  id: "s-ctrl",
  label: "Controller Settings",
  icon: "controller",
  children: () => [
    {
      id: "ctrl-glyphs",
      label: "Controller Symbols",
      description: "Sets the button symbols shown on screen.",
      icon: "setting",
      choices: {
        options: [{ value: "steam", label: "Steam Default" }, ...GLYPH_SETS.map((g) => ({ value: g.id, label: g.label }))],
        current: () => getSettings().controllerGlyphs,
        set: (v) => updateSettings({ controllerGlyphs: v }),
        plain: true,
      },
    },
    steamSetting(
      "ctrl-hold",
      "Steam Button Hold",
      "How long Steam is held before its menu appears.",
      [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: n === 1 ? "1 second" : `${n} seconds` })),
      () => getSettings().steamHold,
      (v) => updateSettings({ steamHold: v }),
    ),
    {
      id: "ctrl-all",
      label: "All Controller Settings",
      description: "Opens Steam's Controller settings.",
      icon: "setting",
      run: sys.go("/settings/controller"),
    },
  ],
};

const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => ({ value: String(i), label: String(i) }));
const VOLUME_STEPS = steps(AUDIO_STEPS);

/** One of Steam's settings, chosen from a plain list (as System Settings' are); its value shows in the value column. */
function steamSetting(id: string, label: string, description: string, options: Choices["options"], current: () => string, set: (v: string) => void): Item {
  return { id, label, description, icon: "setting", choices: { options, current, set, plain: true } };
}
const onOffSetting = (id: string, label: string, description: string, get: () => boolean, set: (on: boolean) => void) =>
  steamSetting(
    id,
    label,
    description,
    ON_OFF,
    () => (get() ? "on" : "off"),
    (v) => set(v === "on"),
  );

/** Settings > System Settings: as Steam's own System page has them (set from here), then that page itself. */
const systemFolder: Item = {
  id: "s-system",
  label: "System Settings",
  icon: "system",
  children: () => [
    {
      id: "sys-hostname",
      label: "Hostname",
      description: "Sets the name for this system. You can use the name to distinguish multiple systems on a network.",
      value: systemHostname(),
      icon: "setting",
      run: changeHostname,
    },
    {
      id: "sys-startup",
      label: "Startup Text",
      description: "Sets the text shown with a chime as a game starts. Leave it empty to turn the splash off.",
      value: getSettings().startupText || "Off",
      icon: "setting",
      run: changeStartupText,
    },
    steamSetting(
      "sys-startup-style",
      "Startup Style",
      "What's behind the startup text: plain black, or the PS3's gameboot, its wave turning red, with its own sound.",
      [
        { value: "classic", label: "Classic" },
        { value: "gameboot", label: "Alternative" },
      ],
      () => getSettings().startupStyle,
      (v) => updateSettings({ startupStyle: v as "classic" | "gameboot" }),
    ),
    {
      id: "sys-startup-sound",
      label: "Startup Sound",
      description: "Your own sound for the startup text. (The Alternative style has its own.)",
      value: getSettings().startupSound || "Built-in",
      icon: "setting",
      run: () => void chooseStartupSound(),
      options: {
        label: "Options",
        actions: () => [
          { id: "play", label: "Play", icon: "setting" as IconName, run: playStartupChime },
          { id: "choose", label: "Choose File", icon: "setting" as IconName, run: () => void chooseStartupSound() },
          { id: "built-in", label: "Use Built-in", icon: "setting" as IconName, run: () => void useBuiltInStartupSound() },
        ],
      },
    },
    onOffSetting(
      "sys-battery",
      "Battery Percentage",
      "Shows the battery's charge beside its icon, past the clock.",
      () => getSettings().batteryPercent,
      (on) => updateSettings({ batteryPercent: on }),
    ),
    steamSetting(
      "sys-friend-card",
      "Friend Card",
      "What the selected friend's card shows: their Steam level in a trophy star, or the art of the game they're playing.",
      [
        { value: "level", label: "Level Star" },
        { value: "art", label: "Game Art" },
      ],
      () => getSettings().friendCard,
      (v) => updateSettings({ friendCard: v as "level" | "art" }),
    ),
    onOffSetting(
      "sys-profile-background",
      "Profile Background",
      "Plays the animated background chosen on a Steam profile at the top of its card.",
      () => getSettings().profileBackground,
      (on) => updateSettings({ profileBackground: on }),
    ),
    onOffSetting(
      "sys-seamless",
      "Seamless Refresh",
      "Keeps a still picture of the XMB on screen while Cross-Deck-Bar updates or reloads, so Steam's screens don't show.",
      () => getSettings().seamlessRefresh,
      (on) => updateSettings({ seamlessRefresh: on }),
    ),
    onOffSetting(
      "sys-reopen",
      "Open Game XMB on Last Location",
      "When you open the XMB while playing a game, it opens on the last place you left it, not on the game.",
      () => getSettings().inGameReopen,
      (on) => updateSettings({ inGameReopen: on }),
    ),
    steamSetting(
      "sys-language",
      "System Language",
      languageNeedsRestart() ? "Sets the language used by the system. The new language is used once Steam restarts." : "Sets the language used by the system.",
      systemLanguages(),
      systemLanguage,
      setSystemLanguage,
    ),
    onOffSetting("sys-devmode", "Enable Developer Mode", "Shows the Developer section in Steam's settings.", developerMode, setDeveloperMode),
    {
      id: "sys-info",
      label: "System Information",
      description: "Displays information about this system.",
      icon: "setting",
      screen: { title: "System Information", icon: "system", lines: systemInformation },
    },
    { id: "sys-all", label: "All System Settings", description: "Opens Steam's System settings.", icon: "setting", run: sys.go("/settings/system") },
  ],
};

/** Settings > Display Settings: as Steam's own Display page has them (those it shows on this screen), then that page itself. */
const displayFolder: Item = {
  id: "s-display",
  label: "Display Settings",
  icon: "display",
  children: () => [
    ...(brightnessAvailable()
      ? [
          steamSetting(
            "dsp-brightness",
            "Brightness",
            "Adjusts the brightness of the screen.",
            steps(BRIGHTNESS_STEPS),
            displayBrightness,
            setDisplayBrightness,
          ),
        ]
      : []),
    ...(adaptiveBrightnessAvailable()
      ? [
          onOffSetting(
            "dsp-adaptive",
            "Adaptive Brightness",
            "Adjusts the brightness of the screen to the light around it.",
            adaptiveBrightness,
            setAdaptiveBrightness,
          ),
        ]
      : []),
    ...(displaySupported()
      ? [
          onOffSetting("dsp-night", "Night Mode", "Tints the screen warmer, until the morning.", nightMode, setNightMode),
          onOffSetting(
            "dsp-night-schedule",
            "Schedule Night Mode",
            "Turns Night Mode on and off at set times each day.",
            nightModeSchedule,
            setNightModeSchedule,
          ),
          steamSetting("dsp-night-start", "Night Mode Start", "Sets the time Night Mode turns on.", nightModeHours(), nightModeStart, setNightModeStart),
          steamSetting("dsp-night-end", "Night Mode End", "Sets the time Night Mode turns off.", nightModeHours(), nightModeEnd, setNightModeEnd),
          steamSetting("dsp-night-tint", "Night Mode Tint", "Sets how warm Night Mode tints the screen.", NIGHT_TINTS, nightModeTint, setNightModeTint),
        ]
      : []),
    ...(hdrAvailable() ? [onOffSetting("dsp-hdr", "Enable HDR", "Shows games in HDR on this display.", hdrEnabled, setHdrEnabled)] : []),
    ...(gameResolutionAvailable()
      ? [
          steamSetting(
            "dsp-game-res",
            "Maximum Game Resolution",
            "Sets the highest resolution games run at. It's used from the next game you start.",
            gameResolutions(),
            gameResolution,
            setGameResolution,
          ),
        ]
      : []),
    ...(magnifierAvailable()
      ? [steamSetting("dsp-magnifier", "Magnifier Scale", "Sets how far the magnifier zooms in.", MAGNIFIER_SCALES, magnifierScale, setMagnifierScale)]
      : []),
    { id: "dsp-all", label: "All Display Settings", description: "Opens Steam's Display settings.", icon: "setting", run: sys.go("/settings/display") },
  ],
};

/** A paired Bluetooth device: whether it's connected (and its battery) beside it; ✕ for what can be done with it. */
function bluetoothItem(d: BluetoothDevice): Item {
  const status = [d.connected ? "Connected" : "Not Connected", d.battery !== undefined ? `${d.battery}%` : ""].filter(Boolean).join("  ");
  return {
    id: `bt:${d.id}`,
    label: d.name,
    value: status,
    icon: "bluetooth",
    actions: () => [
      d.connected
        ? { id: "disconnect", label: "Disconnect", icon: "bluetooth", run: () => disconnectDevice(d) }
        : { id: "connect", label: "Connect", icon: "bluetooth", run: () => connectDevice(d) },
      ...(d.wakeSupported
        ? [
            {
              id: "wake",
              label: "Allow Wake",
              sub: "This device can wake the system.",
              icon: "check" as IconName,
              tick: true as const,
              checked: d.wake,
              run: () => setDeviceWake(d, !d.wake),
            },
          ]
        : []),
      { id: "trusted", label: "Trusted", sub: "Connects without asking.", icon: "check", tick: true, checked: d.trusted, run: () => setDeviceTrusted(d, !d.trusted) },
      { id: "forget", label: "Forget", sub: "Unpairs this device.", icon: "setting", confirm: `Forget "${d.name}"?`, run: () => forgetDevice(d) },
    ],
  };
}

/**
 * Bluetooth Settings > Register New Device (as the PS3's): searches while it's open, listing the devices found nearby,
 * strongest first; ✕ pairs with one (it then joins the paired devices, a level up).
 */
const registerFolder: Item = {
  id: "bt-register",
  label: "Register New Device",
  description: "Searches for devices to pair with this system. Put the device in pairing mode first.",
  icon: "bluetooth",
  whileOpen: searchForDevices,
  children: () => {
    const near = foundDevices();
    if (!near.length) return [{ id: "bt-searching", label: "Searching...", icon: "bluetooth", description: "Put the device in pairing mode." }];
    return near.map((d) => ({
      id: `bt-found:${d.id}`,
      label: d.name,
      value: d.pairing ? "Pairing..." : undefined,
      icon: "bluetooth" as IconName,
      run: () => pairDevice(d),
    }));
  },
};

/** Settings > Bluetooth Settings: Bluetooth on or off and the devices paired with this system, then Steam's page itself. */
const bluetoothFolder: Item = {
  id: "s-bt",
  label: "Bluetooth Settings",
  icon: "bluetooth",
  children: () => [
    ...(bluetoothAvailable()
      ? [
          onOffSetting("bt-enable", "Enable Bluetooth", "Turns Bluetooth on or off.", bluetoothEnabled, setBluetoothEnabled),
          ...(bluetoothEnabled() ? [registerFolder, ...bluetoothDevices().map(bluetoothItem)] : []),
        ]
      : []),
    {
      id: "bt-all",
      label: "All Bluetooth Settings",
      description: "Opens Steam's Bluetooth settings.",
      icon: "setting",
      run: sys.go("/settings/bluetooth"),
    },
  ],
};

/** A network: whether it's connected (and a Wi-Fi network's signal) beside it; ✕ for what can be done with it. */
function networkItem(n: Network): Item {
  const icon: IconName = n.wireless ? "wifi" : "network";
  const actions: Action[] = [
    ...(n.disconnectable ? [{ id: "disconnect", label: "Disconnect", icon, run: () => disconnectNetwork(n) }] : []),
    ...(n.connectable
      ? [{ id: "connect", label: n.wireless && (n.saved || n.security === "None") ? "Connect" : "Connect...", icon, run: () => void connectNetwork(n) }]
      : []),
    ...(n.wireless && n.saved
      ? [
          {
            id: "auto",
            label: "Connect Automatically",
            sub: "Joins this network whenever it's in range.",
            icon: "check" as IconName,
            tick: true as const,
            checked: n.autoconnect,
            run: () => setAutoconnect(n, !n.autoconnect),
          },
        ]
      : []),
    ...(n.forgettable
      ? [
          {
            id: "forget",
            label: "Forget",
            sub: "Removes this network and its password.",
            icon: "setting" as IconName,
            confirm: `Forget "${n.name}"?`,
            run: () => forgetNetwork(n),
          },
        ]
      : []),
  ];
  return {
    id: `net:${n.key}`,
    label: n.name,
    value: [n.status, n.strength !== undefined ? `${n.strength}%` : ""].filter(Boolean).join("  "),
    description: n.wireless ? [n.security === "None" ? "No Security" : n.security, n.saved ? "Saved" : ""].filter(Boolean).join(" · ") : "Wired Connection",
    icon,
    ...(actions.length ? { actions: () => actions } : {}),
  };
}

/**
 * Network Settings > Internet Connection Settings: the networks this system can see, looked for while it's open
 * (as Steam's page does); then a network by its name (a hidden one), in Steam's own dialog.
 */
const connectionFolder: Item = {
  id: "net-connect",
  label: "Internet Connection Settings",
  description: "Choose a network to connect to.",
  icon: "setting",
  whileOpen: scanForNetworks,
  children: () => {
    const list = networks().map(networkItem);
    return [
      ...(list.length
        ? list
        : [{ id: "net-searching", label: wifiEnabled() || !wifiAvailable() ? "Searching..." : "Wi-Fi is turned off", icon: "wifi" as IconName }]),
      ...(wifiAvailable() && wifiEnabled()
        ? [
            {
              id: "net-other",
              label: "Other Network...",
              description: "Connects to a network by its name (a hidden network), in Steam's network dialog.",
              icon: "wifi" as IconName,
              run: () => void (connectWithDialog() || sys.go("/settings/internet")()),
            },
          ]
        : []),
    ];
  },
};

/** Settings > Network Settings, as the PS3's: Wi-Fi, Test Connection, the status list and the networks; then Steam's page. */
const networkFolder: Item = {
  id: "s-net",
  label: "Network Settings",
  icon: "wifi",
  children: () => [
    ...(wifiAvailable() ? [onOffSetting("net-wifi", "Wi-Fi", "Turns Wi-Fi on or off.", wifiEnabled, setWifiEnabled)] : []),
    ...(networkAvailable()
      ? [
          {
            id: "net-test",
            label: "Test Connection",
            description: "Tests the connection to the network, the Internet and Steam.",
            icon: "setting" as IconName,
            screen: { title: "Test Connection", icon: "network" as IconName, lines: testConnection, pending: testingLines },
          },
          {
            id: "net-status",
            label: "Settings and Connection Status List",
            description: "Shows the settings of the connection in use, and its status.",
            icon: "setting" as IconName,
            screen: { title: "Settings and Connection Status List", icon: "network" as IconName, lines: connectionStatus },
          },
        ]
      : []),
    ...(networkManaged() ? [connectionFolder] : []),
    { id: "net-all", label: "All Network Settings", description: "Opens Steam's Internet settings.", icon: "setting", run: sys.go("/settings/internet") },
  ],
};

/** A device's volume (output) or level (input), and the device itself; only if there's one that way to choose. */
function audioSettings(dir: AudioDirection, level: [string, string, string], device: [string, string, string]): Item[] {
  if (!audioHas(dir)) return [];
  return [
    steamSetting(
      ...level,
      VOLUME_STEPS,
      () => audioVolume(dir),
      (v) => setAudioVolume(dir, v),
    ),
    steamSetting(
      ...device,
      audioDeviceOptions(dir),
      () => audioDevice(dir),
      (v) => setAudioDevice(dir, v),
    ),
  ];
}

/** Settings > Notification Settings: the XMB's own. */
const notificationFolder: Item = {
  id: "s-notifications",
  label: "Notification Settings",
  icon: "message",
  children: () => [
    onOffSetting(
      "ntf-ps3",
      "PS3 Notifications",
      "Shows Steam's notifications as the PS3's banner, at the top right.",
      () => getSettings().ps3Notifications,
      (on) => updateSettings({ ps3Notifications: on }),
    ),
    onOffSetting(
      "ntf-sound",
      "Notification Sound",
      "Plays a sound with notifications. Trophies chime either way.",
      () => getSettings().notificationSound,
      (on) => updateSettings({ notificationSound: on }),
    ),
    ...(hasSteamcord()
      ? [
          steamSetting(
            "ntf-discord-hold",
            "Discord Notification Hold",
            "How long more messages from the same sender, within 30 seconds, are held to come as one notification. 0: each shows, one after another.",
            [0, 1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: n === 1 ? "1 second" : `${n} seconds` })),
            () => String(getSettings().discordHoldSeconds),
            (v) => updateSettings({ discordHoldSeconds: Number(v) }),
          ),
        ]
      : []),
    {
      id: "ntf-timer",
      label: "PS3 Notification Timer",
      description: "Sets how long each kind of PS3 banner stays on screen.",
      icon: "setting",
      children: () =>
        BANNER_KINDS.map((kind) =>
          steamSetting(
            `ntf-time-${kind.id}`,
            kind.label,
            "How long this banner stays on screen.",
            bannerSecondsChoices(kind),
            () => bannerSeconds(kind),
            (v) => setBannerSeconds(kind, v),
          ),
        ),
    },
  ],
};

/** Settings > Sound Settings: as Steam's own Audio page has them (set from here), then that page itself. */
const soundFolder: Item = {
  id: "s-audio",
  label: "Sound Settings",
  icon: "audio",
  children: () => [
    ...audioSettings(
      AudioDirection.Output,
      ["snd-volume", "Volume", "Adjusts the volume of the audio output device."],
      ["snd-output", "Output Device", "Sets the device used for audio output."],
    ),
    ...audioSettings(
      AudioDirection.Input,
      ["snd-mic", "Microphone Level", "Adjusts the input level of the microphone."],
      ["snd-input", "Input Device", "Sets the device used for audio input."],
    ),
    onOffSetting("snd-ui", "Enable UI Sounds", "Plays sounds as you move through Steam's menus.", uiSounds, setUiSounds),
    { id: "snd-all", label: "All Sound Settings", description: "Opens Steam's Audio settings.", icon: "setting", run: sys.go("/settings/audio") },
  ],
};

const dateTimeFolder: Item = {
  id: "s-datetime",
  label: "Date and Time Settings",
  icon: "clock",
  children: () => [
    settingItem("dt-date", "Date Format", "Sets the order of display for year, month and day.", "dateFormat", DATE_FORMATS),
    settingItem("dt-time", "Time Format", "Sets the display format for the time.", "timeFormat", TIME_FORMATS),
  ],
};

const duration = (s: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "");

/** The Music column: what's playing (only while something is), as the PS3's icon under Music. */
function nowPlayingItem(): Item[] {
  const now = nowPlaying();
  if (!now) return [];
  return [{ id: "mu-now", label: `${now.artist || "-"} / ${now.album || "-"}`, sub: now.title, icon: "music", playing: now.paused ? "paused" : "on" }];
}


export const MUSIC_SORTS = [["artist", "Artist Name"], ["album", "Album Name"]] as const;
export const MUSIC_GROUPS = [["album", "By Album"], ["artist", "By Artist"], ["genre", "By Genre"], ["track", "By Track"], ["year", "By Release Year"], ["all", "All"]] as const;
/** The Music column's Sort By and Group Content: its albums, by name, till chosen. */
export const musicView = () => ({ sort: getSettings().musicSort, group: getSettings().musicGroup });

const songTitle = (s: Song) => tagsOf(s.path)?.title || s.name;
const folderName = (dir: string) => dir.slice(dir.lastIndexOf("/") + 1);
/** A song's album: its tag's, or the folder it's in (not the Music folder itself, where the loose ones are). */
const albumOf = (s: Song) => tagsOf(s.path)?.album || (s.top ? "" : folderName(s.dir));
/** A-Z (numbers by their value), with nothing last. */
const byName = (a: string, b: string) => (!a || !b ? (a ? -1 : b ? 1 : 0) : a.localeCompare(b, undefined, { numeric: true }));

/** Whether the PS3's orb turns by this: what's playing now (paused too), and the folders it's in; Party Chat with a call on. */
export function hasOrb(item: Item): boolean {
  if (item.dot) return true;
  const now = nowPlaying();
  if (!now) return false;
  if (item.playing) return true;
  if (item.spotify) return now.path.startsWith("spotify:");
  if (item.apple) return now.path.startsWith("apple:");
  const own = item.file ?? item.trackPath;
  if (own) return own === now.path;
  if (item.musicFolder?.songs) return item.musicFolder.songs.some((s) => s.path === now.path);
  return item.soundtrack !== undefined && now.appid !== undefined && (item.soundtrack === "all" || item.soundtrack === now.appid);
}

/** A folder of songs: "1 Track  3'36''" under its name, as the PS3 said it (the length once every song's is known), a song's cover in it. */
function folderOf(id: string, label: string, list: Song[], children: () => Item[]): Item {
  const total = list.every((s) => tagsOf(s.path)) ? list.reduce((t, s) => t + (tagsOf(s.path)!.seconds || 0), 0) : 0;
  const sub = [`${list.length} ${list.length === 1 ? "Track" : "Tracks"}`, songLength(total)].filter(Boolean).join("   ");
  const cover = list.map((s) => coverOf(s.path)).find(Boolean);
  return { id, label, sub, icon: "musicFolder", folderCover: cover ? [cover] : undefined, children };
}

/**
 * The Music column's own songs, as Group Content has them: a folder for each album, artist, genre, first letter of the
 * track or release year (Unknown for those without one; Other for a number or symbol); or All, just the songs.
 * Sort By orders the albums, and the songs of All; the other groups go by their own names.
 */
function songFolders(): Item[] {
  const all = allSongs();
  if (!all.length) return [];
  void readTags(all.map((s) => s.path)); // (what they're grouped by, and how long each folder plays)
  void readCovers(all.map((s) => s.path)); // (and for the cover each shows)
  const { sort, group } = musicView();
  if (group === "all") {
    const of = (s: Song) => (sort === "artist" ? (tagsOf(s.path)?.artist ?? "") : albumOf(s));
    return songItems([...all].sort((a, b) => byName(of(a), of(b)) || byName(songTitle(a), songTitle(b)))).map((it) => ({ ...it, library: true }));
  }
  const keyOf = (s: Song): string => {
    if (group === "album") return albumOf(s);
    if (group === "track") {
      const first = songTitle(s).trim().charAt(0);
      return /\p{L}/u.test(first) ? first.toUpperCase() : "";
    }
    if (group === "year") return tagsOf(s.path)?.released.match(/\d{4}/)?.[0] ?? "";
    return tagsOf(s.path)?.[group] ?? "";
  };
  const folders = new Map<string, Song[]>();
  for (const s of all) folders.set(keyOf(s), [...(folders.get(keyOf(s)) ?? []), s]);
  const name = (k: string) => k || (group === "track" ? "Other" : "Unknown");
  // (an album's artist, when its songs share one)
  const artist = (k: string) => {
    const list = folders.get(k)!.map((s) => tagsOf(s.path)?.artist ?? "");
    return list.every((a) => a === list[0]) ? list[0] : "";
  };
  // (an album that's just what one folder on disk holds can be renamed and deleted as that folder)
  const diskOf = (k: string, list: Song[]) => {
    const dir = list[0].dir;
    const whole = group === "album" && folderName(dir) === k && list.every((s) => !s.top && s.dir === dir) && all.filter((s) => s.dir === dir).length === list.length;
    return whole ? dir : undefined;
  };
  return [...folders.keys()]
    .sort((a, b) => (group === "album" && sort === "artist" && byName(artist(a), artist(b))) || byName(a, b))
    .map((k) => {
      const list = [...folders.get(k)!].sort((a, b) => byName(songTitle(a), songTitle(b)));
      return {
        ...folderOf(`mug:${group}:${k}`, name(k), list, () => songItems(list)),
        musicFolder: { songs: list, dir: diskOf(k, list), loose: group === "album" && !k },
      };
    });
}

/** These songs, as listed. The list plays on from whichever's picked. */
function songItems(list: Song[]): Item[] {
  const queue = list.map((s) => ({ path: s.path, title: s.name, album: albumOf(s) }));
  const now = nowPlaying();
  return list.map((s, i) => {
    const t = tagsOf(s.path);
    const here = now?.path === s.path;
    const state = [songLength(t?.seconds ?? 0), here && (now!.paused ? "Paused" : "Playing")].filter(Boolean).join("  ·  ");
    const own = coverOf(s.path);
    return { id: `song:${s.path}`, label: songTitle(s), cover: own ? [own, NO_COVER] : [NO_COVER], song: `${t?.artist || "-"} / ${albumOf(s) || "-"}`, description: state || undefined, player: true as const, file: s.path, run: () => playSong(queue, i) };
  });
}

/** The soundtracks you own on Steam, in a folder of their own. */
function steamFolder(): Item[] {
  const list = soundtracks();
  if (!list.length) return [];
  const sub = `${list.length} ${list.length === 1 ? "Soundtrack" : "Soundtracks"}`;
  const cover = list.find((g) => g.cover?.length)?.cover;
  return [{ id: "muf:steam", label: "Steam Soundtracks", sub, icon: "musicFolder", folderCover: cover, soundtrack: "all", musicFolder: {}, children: soundtrackItems }];
}

/** Each soundtrack as its own folder (with its album cover), downloaded or not. */
function soundtrackItems(): Item[] {
  // Album covers, as on the PS3 (and Steam's Soundtracks shelf); the store banner if there's no cover.
  return [...soundtracks()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((g) => ({
      id: `st:${g.appid}`,
      label: g.name,
      ...(g.cover?.length ? { cover: [...g.cover, ...g.icon] } : { art: g.icon }),
      sub: "Soundtrack",
      soundtrack: g.appid,
      children: () => albumItems(g),
    }));
}

/** A soundtrack's tracks. Downloaded ones play here; the rest open its Steam page (to download it). */
function albumItems(g: Game): Item[] {
  const album = albumTracks(g.appid);
  if (!album) return [{ id: "sta-loading", label: "Loading…", icon: "info" }];
  if (!album.tracks.length)
    return [{ id: "sta-none", label: "No track list", icon: "info", description: "Open it in Steam to download it.", run: () => openGamePage(g) }];
  const now = nowPlaying();
  // (the downloaded ones are what plays on from whichever's picked)
  const here_ = (t: Track) => t.path !== null;
  const queue = album.tracks.filter(here_).map((t) => ({ path: t.path!, title: t.title, album: g.name, appid: g.appid }));
  return album.tracks.map((t, i) => {
    const here = !!t.path && now?.path === t.path;
    const state = here
      ? now!.paused
        ? "Paused"
        : "Playing"
      : t.path
        ? duration(t.seconds)
        : ["Not downloaded", duration(t.seconds)].filter(Boolean).join("  ·  ");
    return {
      id: `stt:${g.appid}:${i}`,
      label: t.title,
      trackPath: t.path ?? undefined,
      icon: here && !now!.paused ? "play" : "music",
      description: state || undefined,
      player: t.path ? (true as const) : undefined,
      run: t.path ? () => playSong(queue, queue.findIndex((q) => q.path === t.path)) : () => openGamePage(g),
    };
  });
}

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

/** The Screenshots column's views, in the order □ steps through them. */
export const SHOT_VIEWS: [Settings["shotView"], string][] = [
  ["all", "By Game"],
  ["local", "Local Only"],
  ["uploaded", "Uploaded to Steam"],
  ["every", "All"],
];
const NO_SHOTS: Record<Settings["shotView"], string> = {
  all: "Screenshots you take in games, and those on your Steam profile, are listed here.",
  local: "Screenshots on this device that haven't been uploaded are listed here.",
  uploaded: "Screenshots on your Steam profile are listed here.",
  every: "Screenshots you take in games, and those on your Steam profile, are listed here.",
};
/** Those the chosen view lists. */
function viewedScreenshots(): Shot[] {
  const view = getSettings().shotView;
  return view === "all" || view === "every" ? allScreenshots() : allScreenshots().filter((s) => s.uploaded === (view === "uploaded"));
}

function shotItem(s: Shot): Item {
  return {
    id: `shot:${s.id}`,
    label: s.caption || formatDateTime(s.created),
    sub: [s.caption ? formatDateTime(s.created) : s.width && s.height ? `${s.width} × ${s.height}` : "", s.cloud ? "Steam Cloud" : ""].filter(Boolean).join("  ·  ") || undefined,
    art: [s.thumb, s.url],
    picture: s.url,
  };
}

/** The Photo column's folders: a game's screenshots each, the game with the newest first; ✕ on one shows it. */
function screenshotFolders(): Item[] {
  const byGame = new Map<number, Shot[]>();
  for (const s of viewedScreenshots()) {
    const list = byGame.get(s.appid);
    if (list) list.push(s);
    else byGame.set(s.appid, [s]);
  }
  const saved = chatImagesFolder();
  // Group Content's All: every picture, chats' saved ones too, newest first.
  if (getSettings().shotView === "every" && (byGame.size || saved.length))
    return [
      ...viewedScreenshots().map((s): [number, Item] => [s.created, shotItem(s)]),
      ...chatImages().map((i, n): [number, Item] => [i.saved, saved[0].children!()[n]]),
    ]
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([, item]) => item);
  if (!byGame.size && saved.length) return saved;
  if (!byGame.size)
    return [
      {
        id: "shots-none",
        label: "No screenshots",
        icon: "info",
        description: NO_SHOTS[getSettings().shotView],
      },
    ];
  const games: Item[] = [...byGame].map(([appid, list]) => {
    const g = gameByAppid(appid);
    return {
      id: `shots:${appid}`,
      label: g?.name ?? (appid === STEAM_APPID ? "Steam" : `App ${appid}`),
      sub: count(list.length, "screenshot"),
      folderArt: true as const, // (drawn as the Game column's folders)
      icon: "photo" as const,
      // (Steam's own: the Steam app's header (753), a screenshot only offline)
      art: appid === STEAM_APPID && !g ? [`${CDN}/753/header.jpg`, list[0].thumb] : [...(g?.icon ?? [`${CDN}/${appid}/header.jpg`]), list[0].thumb],
      // (read again each time, so a folder left open shows screenshots taken or uploaded since)
      children: () =>
        viewedScreenshots()
          .filter((s) => s.appid === appid)
          .map(shotItem),
    };
  });
  return [...games, ...saved];
}

/** The folder of pictures saved from chats, once there's one. */
function chatImagesFolder(): Item[] {
  const list = chatImages();
  if (!list.length) return [];
  return [
    {
      id: "shots:chat",
      label: "Steam Chat Images",
      sub: count(list.length, "image"),
      folderArt: true as const,
      icon: "photo" as const,
      art: [list[0].url],
      children: () => {
        const items: Item[] = chatImages().map((i) => ({
          id: `chatimg:${i.name}`,
          label: formatDateTime(i.saved),
          art: [i.url],
          picture: i.url,
          options: {
            label: "Options",
            actions: () => [
              {
                id: "delete",
                label: "Delete",
                icon: "setting",
                confirm: "Do you want to delete this image?",
                confirmScreen: true,
                confirmNo: true,
                run: () => void deleteChatImage(i.name).catch((e) => console.warn("[DeckyXMB] chat picture not deleted", e)),
              },
            ],
          },
        }));
        // (the last one deleted while it's open)
        return items.length ? items : [{ id: "chatimg-none", label: "No images", icon: "info" }];
      },
    },
  ];
}
const STEAM_APPID = 7; // screenshots of Steam itself (Big Picture)

/** The Video column's views, in the order □ steps through them. */
export const VIDEO_GROUPS: [Settings["videoGroup"], string][] = [
  ["all", "All"],
  ["album", "By Album"],
  ["game", "By Game"],
];

/** The folder a video is in, as Group Content has them: its key and name. */
function videoFolderOf(v: Video, group: Settings["videoGroup"]): [string, string] {
  if (group === "album") return v.clip ? ["clips", "Steam Clips"] : [`a:${v.file!.album}`, v.file!.album];
  if (!v.clip) return ["files", "Other Videos"]; // (a file doesn't say its game)
  return [`g:${v.clip.appid}`, gameByAppid(v.clip.appid)?.name ?? `App ${v.clip.appid}`];
}

/** The Video column's own: Steam's recordings and the video files, newest first, or in folders. */
function videoItems(): Item[] {
  const group = getSettings().videoGroup;
  if (group === "all") return allVideos().map(videoItem);
  const folders = new Map<string, { name: string; list: Video[] }>();
  for (const v of allVideos()) {
    const [key, name] = videoFolderOf(v, group);
    const f = folders.get(key);
    if (f) f.list.push(v);
    else folders.set(key, { name, list: [v] });
  }
  return [...folders].map(([key, { name, list }]) => {
    const thumb = list[0].clip?.thumb ?? list[0].file?.thumb;
    return {
      id: `vgrp:${key}`,
      label: name,
      sub: count(list.length, "video"),
      icon: "video" as IconName,
      folderArt: true as const,
      art: thumb ? [thumb] : [],
      children: () => allVideos().filter((v) => videoFolderOf(v, group)[0] === key).map(videoItem),
    };
  });
}

function videoItem(v: Video): Item {
    if (v.clip) {
      const { id, appid, ms, thumb } = v.clip;
      const g = gameByAppid(appid);
      const secs = Math.round(ms / 1000);
      const long = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      return {
        id: v.id,
        label: g?.name ?? "Recording",
        sub: `${formatDateTime(v.created)}  ·  ${long}  ·  Steam Recording`,
        icon: "video" as IconName,
        art: [thumb],
        run: () => openClip(id),
      };
    }
    const mb = v.file!.size / 1e6;
    return {
      id: v.id,
      label: v.name,
      sub: `${formatDateTime(v.created)}  ·  ${mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${Math.max(1, Math.round(mb))} MB`}`,
      icon: "video" as IconName,
      video: v.file!.path,
      art: v.file!.thumb ? [v.file!.thumb] : undefined,
    };
}

/** Whether a video, or a call, pauses the music or turns it down. */
const roomSetting = (id: string, label: string, description: string, icon: IconName, key: "musicForVideos" | "musicForDiscordCalls" | "musicForSteamCalls"): Item => ({
  ...steamSetting(
    id,
    label,
    description,
    [
      { value: "pause", label: "Pause Music" },
      { value: "lower", label: "Lower to 5" },
      ...[4, 3, 2, 1].map((n) => ({ value: `lower${n}`, label: `Lower to ${n}` })),
    ],
    () => getSettings()[key],
    (v) => updateSettings({ [key]: v as MusicRoom }),
  ),
  icon,
});

/** Settings > Music Settings: the folders searched for songs, and what videos and calls do to the music. */
const musicFolder: Item = {
  id: "s-music",
  label: "Music Settings",
  icon: "musicSettings",
  children: () => [
    {
      id: "mus-room",
      label: "Video Music Volume Control",
      description: "Whether videos and calls pause your music or lower it.",
      icon: "musicSettings",
      children: () => [
        roomSetting("mus-videos", "Videos", "When you play or edit a video from the Video column.", "video", "musicForVideos"),
        roomSetting("mus-discord", "Discord Calls", "When you call a Discord friend.", "discord", "musicForDiscordCalls"),
        roomSetting("mus-steam", "Steam Calls", "When you ring or invite a friend to a call, from their menu or Party Chat.", "steam", "musicForSteamCalls"),
      ],
    },
    onOffSetting("mus-app-controls", "Spotify and Apple Music Controls", "Show the control panel when you select one of their songs.", () => getSettings().musicAppControls, (on) => updateSettings({ musicAppControls: on })),
    { id: "mus-add", label: "Add Folder", description: "Choose another folder to look for music in.", icon: "folder", run: () => void addMusicFolder() },
    { id: "mus-music", label: "Music", sub: "Always searched", icon: "folder" },
    ...getSettings().musicFolders.map((path) => ({
      id: `mus:${path}`,
      label: path.slice(path.lastIndexOf("/") + 1) || path,
      sub: path,
      icon: "folder" as IconName,
      options: {
        label: "Options",
        actions: () => [{ id: "remove", label: "Remove Folder", icon: "setting" as IconName, run: () => removeMusicFolder(path) }],
      },
    })),
  ],
};

/** Settings > Video Settings: the folders scanned for videos. */
const videoFolder: Item = {
  id: "s-video",
  label: "Video Settings",
  icon: "videoSettings",
  children: () => [
    { id: "vid-add", label: "Add Folder", description: "Choose another folder to look for videos in.", icon: "folder", run: () => void addVideoFolder() },
    { id: "vid-videos", label: "Videos", sub: "Always searched, with Steam's recordings", icon: "folder" },
    ...getSettings().videoFolders.map((path) => ({
      id: `vid:${path}`,
      label: path.slice(path.lastIndexOf("/") + 1) || path,
      sub: path,
      icon: "folder" as IconName,
      options: {
        label: "Options",
        actions: () => [{ id: "remove", label: "Remove Folder", icon: "setting" as IconName, run: () => removeVideoFolder(path) }],
      },
    })),
  ],
};

/** Settings > TV and Services Settings. */
const tvFolder: Item = {
  id: "s-tv",
  label: "TV and Services Settings",
  icon: "tvSettings",
  children: () => [settingItem("tv-shows", "Show Services", "When the streaming services come up beside the TV in TV/Video Services.", "tvShows", { rest: "When Highlighted", press: "When You Press ✕" })],
};

/** How long ago an update was looked for. */
function ago(t: number | null): string {
  if (!t) return "";
  const m = Math.max(0, Math.round((Date.now() / 1000 - t) / 60));
  return m < 1
    ? " (checked just now)"
    : m < 60
      ? ` (checked ${m} min ago)`
      : m < 1440
        ? ` (checked ${Math.round(m / 60)} h ago)`
        : ` (checked ${Math.round(m / 1440)} d ago)`;
}

/** Cross-Deck-Bar Update, under System Update (✕: PluginUpdateScreen.tsx). */
export function pluginUpdateItem(): Item {
  const u = selfUpdate();
  const base = { id: "s-plugin-update", label: "Cross-Deck-Bar Update", icon: "update" as IconName, opens: "plugin" as const };
  const err = u.error ? ` Last attempt failed: ${u.error}.` : "";
  if (u.checking) return { ...base, description: "Checking for updates…" };
  if (updateAvailable()) return { ...base, description: `Update available: Cross-Deck-Bar ${u.latest}.${err}` };
  return { ...base, description: `Updates Cross-Deck-Bar on this system.${u.checked ? ` Up to date${ago(u.checked)}.` : ""}${err}` };
}

/** The PS3 System Update item: how Steam / SteamOS / firmware updates are getting on (✕: UpdateScreen.tsx). */
export function systemUpdateItem(): Item {
  const u = updateStatus();
  const base = { id: "s-update", label: "System Update", icon: "update" as IconName };
  const err = u.error ? ` Last attempt failed: ${u.error}.` : "";
  const opens = "update" as const;
  switch (u.state) {
    case UpdateState.Checking:
      return { ...base, opens, description: "Checking for updates…" };
    case UpdateState.Available:
      return { ...base, opens, description: `Update available: ${u.available.join(", ") || "system software"}.${err}` };
    case UpdateState.Applying:
      return { ...base, opens, description: `Downloading and installing${u.percent != null ? ` (${u.percent}%)` : ""}…` };
    case UpdateState.ClientRestartPending:
      return { ...base, opens, description: "The update is ready. Steam needs to restart to finish it." };
    case UpdateState.SystemRestartPending:
    case UpdateState.RollBack:
      return { ...base, opens, description: "The update is ready. The system needs to restart to finish it." };
    default:
      return { ...base, opens, description: `Updates the system software on this system. Up to date${ago(u.checked)}.${err}` };
  }
}

const withBadge = (items: Item[]) => items.map((it) => ({ ...it, badge: true }));

export interface Category {
  id: string;
  label: string;
  icon: IconName;
  items: Item[];
}

const gameItem = (g: Game, prefix: string): Item => ({ id: `${prefix}:${g.appid}`, label: g.name, game: g });

/**
 * A game's trophies in the XMB, as the PS3 lists them opened from its Trophy Collection: each one's picture, its cup
 * and name; selected, what it's for and when it was earned. Hidden ones not yet earned keep their secret.
 */
function trophyItems(g: Game): Item[] {
  const list = trophyList(g.appid);
  const options = { label: "Options", actions: () => trophyOptions(g) };
  if (!list) return [{ id: "tro-loading", label: "Loading…", icon: "info", options }];
  if (!list.length) {
    // (it has some, by its progress, but they couldn't be read: not "none")
    const failed = !!knownAchievementProgress(g.appid)?.total;
    return [
      failed
        ? { id: "tro-none", label: "Couldn't read its achievements", icon: "info", description: "Try again later, or Sync with Server.", options }
        : { id: "tro-none", label: "No achievements", icon: "info", description: "This game has no achievements.", options },
    ];
  }
  // Group Content: a folder for the base game and one for each DLC (or update), as the PS3 lists a game's add-on packs.
  const sections = trophySections(g, list);
  if (sections)
    return sections.map((sec) => ({
      id: `grp:${sec.key}`,
      label: sec.name,
      art: sec.art,
      groupProgress: countOf(sec.trophies),
      options,
      children: () => {
        // (Group Content turned off in here: all of them)
        const now = trophyList(g.appid) ?? [];
        const secs = trophySections(g, now);
        return trophyRows(g, secs ? (secs.find((k) => k.key === sec.key)?.trophies ?? []) : now);
      },
    }));
  return trophyRows(g, list);
}

function trophyRows(g: Game, list: Trophy[]): Item[] {
  const options = { label: "Options", actions: () => trophyOptions(g) };
  return sortTrophies(list, getSettings().trophySort, trophyLabel).map((t) => {
    const secret = t.hidden && !t.achieved;
    return {
      id: `tro:${t.id}`,
      label: trophyLabel(t),
      icon: "trophy" as IconName,
      ...(!t.achieved ? { cover: [LOCKED_TROPHY] } : t.image ? { cover: [t.image] } : {}), // (the PS3's padlock till it's earned)
      description: [secret ? "" : t.description, t.achieved && t.unlocked ? formatDateTime(t.unlocked) : ""].filter(Boolean).join("\n") || undefined,
      trophy: { tier: tierOf(t), earned: t.achieved },
      options,
    };
  });
}

const trophyLabel = (t: Trophy) => (t.hidden && !t.achieved ? "Hidden Achievement" : t.name);

/** △ on a game's trophies: the PS3's options. Group Content only for a game whose trophies came in groups (DLC), or, off, one that could have (it isn't asked). */
function trophyOptions(g: Game): Action[] {
  const on = getSettings().trophyGroups;
  const grouped = on ? !!trophySections(g, trophyList(g.appid) ?? []) : canGroup(g.appid);
  return [
    ...(grouped
      ? [
          {
            id: "group",
            label: "Group Content",
            icon: "folder" as IconName,
            zoom: true,
            square: true,
            more: [
              { id: "on", label: "On", checked: on, run: () => setTrophyGroups(true, g.appid) },
              { id: "off", label: "Off", checked: !on, run: () => setTrophyGroups(false, g.appid) },
            ],
            run: () => {},
          },
        ]
      : []),
    {
      id: "sort",
      label: "Sort By",
      icon: "setting",
      zoom: true,
      more: TROPHY_SORTS.map(([id, label]) => ({ id, label, checked: getSettings().trophySort === id, run: () => updateSettings({ trophySort: id }) })),
      run: () => {},
    },
    { id: "page", label: "Trophy Page", icon: "trophy", run: () => showTrophyPage(g) },
  ];
}

/**
 * △ on a game in Trophy Collection: hide it (or unhide it, its achievements looked for again), the hidden games listed or
 * not, and Sync with Server. Games found to have no achievements are hidden by themselves.
 */
function collectionGameOptions(g: Game): Action[] {
  const hidden = trophyGameHidden(g.appid);
  const show = getSettings().trophyShowHidden;
  return [
    // (Steam knows nothing of friends' for non-Steam games)
    ...(g.appid < 0x80000000 ? [{ id: "compare", label: "Compare with Friends", icon: "users" as IconName, run: () => compareWithFriends(g.appid, g.name) }] : []),
    hidden
      ? {
          id: "unhide",
          label: "Unhide Game",
          ...(knownAchievementProgress(g.appid) === null ? { sub: "No achievements found" } : {}),
          icon: "trophy",
          run: () => hideTrophyGame(g.appid, false),
        }
      : { id: "hide", label: "Hide Game", icon: "trophy", run: () => hideTrophyGame(g.appid, true) },
    {
      id: "show",
      label: "Show Hidden Games",
      icon: "setting",
      more: [
        { id: "on", label: "On", checked: show, run: () => updateSettings({ trophyShowHidden: true }) },
        { id: "off", label: "Off", checked: !show, run: () => updateSettings({ trophyShowHidden: false }) },
      ],
      run: () => {},
    },
    { id: "sync", label: "Sync with Server", icon: "update", run: () => syncAchievements(allGameIds()) },
  ];
}

/** The games Trophy Collection lists: less those hidden, unless they're shown. */
const listedTrophyGames = (games: Game[]) => (getSettings().trophyShowHidden ? games : games.filter((g) => !trophyGameHidden(g.appid)));

/**
 * Steam Network > Trophy Collection: every game, by name, with how much of it you've earned beside it (asked for as each
 * comes on screen); ✕ opens its trophies, as they were last shown (△ switches). It opens on the game played last
 * (the Game column's order: not one moved to Video) that's listed and not known to have no achievements.
 * `games`: the library by name, read once as the column's built (not again as it opens, nor as each trophy list loads).
 */
const achievementFolder = (games: () => Game[]): Item => ({
  id: "achievements",
  label: "Trophy Collection",
  icon: "cup",
  startAt: () => {
    const s = getSettings();
    const last = unmoved(recentGames(s.installedOnly)).find(
      (g) => (s.trophyShowHidden || !trophyGameHidden(g.appid)) && knownAchievementProgress(g.appid) !== null,
    );
    return last && `ach:${last.appid}`;
  },
  options: {
    label: "Options",
    actions: () => [{ id: "sync", label: "Sync with Server", icon: "update", run: () => syncAchievements(allGameIds()) }],
  },
  // (by name, as they're listed: those not known yet are asked for in the order they're scrolled to)
  whileOpen: () => refreshAchievementProgress(listedTrophyGames(games()).map((g) => g.appid)),
  children: () =>
    listedTrophyGames(games()).map((g) => ({
      id: `ach:${g.appid}`,
      label: g.name,
      art: g.icon,
      logo: g.logo,
      trophies: g.appid,
      options: { label: "Options", actions: () => collectionGameOptions(g) },
      ...(getSettings().trophyCollection === "xmb"
        ? { whileOpen: () => watchTrophyList(g.appid), children: () => trophyItems(g) }
        : { run: () => openAchievements(g, true) }),
    })),
});

/** fn's result, worked out the first time it's wanted and kept. */
function once<T>(fn: () => T): () => T {
  let v: { value: T } | undefined;
  return () => (v ??= { value: fn() }).value;
}

/** Sort By's and Group Content's choices for the Game column, in the order they're listed (and □ goes through them). */
export const GAME_SORTS = [["recent", "Recently Played"], ["az", "A to Z"], ["za", "Z to A"]] as const;
export const GAME_GROUPS = [["all", "All"], ["local", "Locally Installed"], ["album", "By Album"], ["az", "A to Z"], ["za", "Z to A"]] as const;

// (by recently played they're left as they come: those on their way first)
function sortGames(games: Game[], by = getSettings().gameSort): Game[] {
  if (by === "recent") return games;
  return [...games].sort((a, b) => (by === "az" ? 1 : -1) * a.name.localeCompare(b.name));
}

/** The Game column's games as Group Content has them: one by one, or in folders (only those with games in). */
// (`within`: the folder they're in, if not the column itself; `order`: how they're sorted)
function groupGames(load: () => Game[], group: Settings["gameGroup"], within?: string, order: (games: Game[]) => Game[] = sortGames): Item[] {
  if (group === "all" || group === "local") return order(load().filter((g) => group === "all" || g.local)).map((g) => gameItem(g, within ?? "game"));
  const games = load();
  const groups: [string, string, (g: Game) => boolean][] =
    group === "album"
      ? [
          ["steam", "Steam Games", (g) => !isShortcut(g) && !isDemo(g) && !g.streamed],
          ["other", "Non-Steam Games", (g) => isShortcut(g) && !g.streamed],
          ["demos", "Demos", isDemo],
          ["stream", "Remote Play Games", (g) => g.streamed && !isDemo(g)],
        ]
      : [...new Set(games.map((g) => letterOf(g.name)))]
          .sort((a, b) => (group === "az" ? 1 : -1) * a.localeCompare(b))
          .map((l) => [l, l, (g: Game) => letterOf(g.name) === l]);
  return groups.flatMap(([key, label, has]) => {
    const own = () => order(load().filter(has));
    const list = own();
    if (!list.length) return [];
    const id = within ? `${within}/grp:${key}` : `grp:${key}`;
    const sub = `${list.length} ${list.length === 1 ? "Title" : "Titles"}`;
    return [{ id, label, sub, art: list[0].icon, folderArt: true as const, children: () => own().map((g) => gameItem(g, id)) }];
  });
}

/** A Game column folder: its games, less those moved to other columns. */
function gamesFolder(id: string, label: string, icon: IconName, load: () => Game[]): Item {
  const view = () => folderView(id);
  return {
    id,
    label,
    icon,
    sub: "Folder",
    folderView: id,
    // (L1/R1 go by letter only while it's in order of name, and not in folders)
    byLetter: (view().sort !== "recent" && (view().group === "all" || view().group === "local")) || undefined,
    children: () => groupGames(() => unmoved(load()), view().group, id, (games) => inOrder(games, view().sort)),
  };
}

/** Steam's collections that have no folder of their own: yours, and Uncategorized. */
const otherCollections = (cols = collections()) => cols.filter((c) => !NOT_COLLECTIONS.includes(c.id));

/** A collection's folder, as By Album's are: a game's art in it (empty: the controller). */
function collectionFolder(c: Collection): Item {
  const id = `col-${c.id}`;
  const games = inOrder(unmoved(c.games()), folderView(id).sort);
  const folder = gamesFolder(id, c.name, "folder", c.games);
  const sub = `${games.length} ${games.length === 1 ? "Title" : "Titles"}`;
  return { ...folder, icon: undefined, sub, art: games[0]?.icon ?? [], folderArt: true, collection: c };
}

/** The Collections folder: Create Collection, Collection Settings (which have a folder in the Game column; it opens on these), then every collection. */
function collectionsFolder(): Item {
  const note = "Collections set to On stay in the Game column By Album, even with the Collections folder hidden.";
  const toggles = () =>
    otherCollections().map((c): Item => {
      const on = getSettings().shownCollections.includes(c.id);
      return {
        id: `colset-${c.id}`,
        label: c.name,
        icon: "folder",
        value: on ? "On" : "Off",
        description: note,
        run: () => {
          const shown = getSettings().shownCollections;
          updateSettings({ shownCollections: on ? shown.filter((id) => id !== c.id) : [...shown, c.id] });
        },
      };
    });
  return {
    id: "collections",
    label: "Collections",
    icon: "folder",
    sub: "Folder",
    startAt: () => "collection-settings",
    children: () => [{ id: "collection-create", label: "Create Collection", icon: "folder", run: askNewCollection }, { id: "collection-settings", label: "Collection Settings", icon: "setting", description: note, children: toggles }, ...otherCollections().map(collectionFolder)],
  };
}

/** A folder's Sort By and Group Content: as it always was (by name, one by one) till chosen. */
export const folderView = (id: string): { sort: Settings["gameSort"]; group: Settings["gameGroup"] } => ({ sort: "az", group: "all", ...getSettings().gameFolderViews[id] });

// (a folder's games come by name, so recently played is put in order here)
function inOrder(games: Game[], by: Settings["gameSort"]): Game[] {
  if (by !== "recent") return sortGames(games, by);
  const at = new Map(recentGames(false).map((g, i) => [g.appid, i]));
  return [...games].sort((a, b) => (at.get(a.appid) ?? at.size) - (at.get(b.appid) ?? at.size));
}

/** What a name's listed under: its letter (an accent makes no difference), or "#" for a number or a sign; those of scripts without an alphabet are all together. */
function letterOf(name: string): string {
  const c = [...name.trim().normalize("NFD")][0]?.toUpperCase() ?? "";
  if (/\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Greek}/u.test(c)) return c;
  return /\p{L}/u.test(c) ? "…" : "#";
}
/** From one of a list in order of name, the first of the next letter; back (`by` -1), of its own, or from that of the one before. (The same one: there's none.) */
export function letterFrom(items: Item[], at: number, by: 1 | -1): number {
  const letter = (i: number) => letterOf(items[i].label);
  if (!items[at]) return at;
  if (by > 0) {
    for (let i = at + 1; i < items.length; i++) if (letter(i) !== letter(at)) return i;
    return at;
  }
  let i = at > 0 && letter(at - 1) !== letter(at) ? at - 1 : at;
  while (i > 0 && letter(i - 1) === letter(i)) i--;
  return i;
}

// Games moved to another column (△ on a game: Move Category), which the Game column leaves out.
const unmoved = (games: Game[], moved = getSettings().movedGames) => games.filter((g) => !moved[g.appid]);
/** The columns a game can be in, as they're along the bar. */
export const GAME_COLUMNS = ["music", "video", "game", "network"] as const;
export type GameColumn = (typeof GAME_COLUMNS)[number];
export const columnOf = (appid: number): GameColumn => getSettings().movedGames[appid] ?? "game";

// Steam's own collections that the Game column lists otherwise: installed games (a folder of its own) and soundtracks (not games: the Soundtracks column).
const NOT_COLLECTIONS = ["favorite", "local-install", "type-music"];

export const inGameId = (appid: number) => `game:${appid}`;

/** The columns as they are over a running game: it's first of the games, under Controller Settings and Quit Game (as the PS3's). */
export function inGameCategories(cats: Category[], appid: number): Category[] {
  // (over a web app: not a game's XMB. TV/Video Services already has it marked running, to go back to or quit.)
  if (webKey(appid)) return cats;
  const g = gameByAppid(appid);
  // (with more than one window, ✕ on the game lists them to switch between, the one on screen first)
  const windows = gameWindowList(appid);
  const running: Item | undefined = !g ? undefined : {
    ...gameItem(g, "game"),
    ...(windows.length && {
      children: () =>
        gameWindowList(appid).map((w) => ({
          id: `win:${w.id}`,
          label: w.title,
          sub: w.front ? "On screen now" : undefined,
          icon: "game" as IconName,
          run: () => {
            switchGameWindow(appid, w.id);
            closeInGame();
          },
        })),
    }),
  };
  const quit: Item = {
    id: "quit",
    label: "Quit Game",
    sub: g?.name,
    icon: "quit",
    confirm: `Do you want to quit ${(otherGames(appid).length && g?.name) || "the game"}? Any progress you haven't saved will be lost.`,
    confirmScreen: true,
    confirmNo: true,
    run: () => {
      closeInGame();
      quitGame(appid);
    },
  };
  const controller: Item = {
    id: "controller-settings",
    label: "Controller Settings",
    sub: "Button layout for this game",
    icon: "game",
    run: () => openControllerSettings(appid),
  };
  return cats.map((c) => {
    if (c.id !== "game") return c;
    // (any others running next after it, to go to)
    const others = otherGames(appid).flatMap((o) => gameByAppid(o.appid) ?? []);
    const listed = new Set([appid, ...others.map((o) => o.appid)].map(inGameId));
    const items = c.items.filter((it) => !listed.has(it.id));
    const first = items.findIndex((it) => it.game || it.folderArt);
    const at = first < 0 ? items.length : first; // (after the folders)
    return { ...c, items: [...items.slice(0, at), controller, quit, ...(running ? [running] : []), ...others.map((o) => gameItem(o, "game")), ...items.slice(at)] };
  });
}

/** △ on anything in TV/Video Services: Sort By and Group Content, at the top, as the Game column's menu has them. */
function tvRows(): Action[] {
  const s = getSettings();
  const pick = <K extends "tvSort" | "tvGroup">(key: K, options: [Settings[K], string][]): SubOption[] =>
    options.map(([id, label]) => ({ id, label, checked: s[key] === id, run: () => updateSettings({ [key]: id }) }));
  return [
    { id: "sort", label: "Sort By", icon: "setting", head: true, zoom: true, more: pick("tvSort", [["recent", "Recently Used"], ["az", "A to Z"], ["za", "Z to A"]]), run: () => {} },
    { id: "group", label: "Group Content", icon: "setting", head: true, zoom: true, square: true, more: pick("tvGroup", [["none", "None"], ["category", "Category"]]), run: () => {} },
  ];
}

function tvItem(a: TvService): Item {
  return {
    id: `tv:${a.key}`,
    label: a.name,
    sub: "Web app",
    cover: [tvArt(a)],
    run: () => tvStart(a.key),
    options: {
      label: "Options",
      actions: () => [
        ...tvRows(),
        { id: "start", label: "Start", icon: "tv", run: () => tvStart(a.key) },
        { id: "controls", label: "Controller Settings", icon: "game", run: () => tvControls(a.key) },
        { id: "delete", label: "Delete", icon: "quit", confirm: `Do you want to delete the web app ${a.name}?\nYour account with the service is not touched.`, confirmScreen: true, run: () => tvDelete(a.key) },
        { id: "info", label: "Information", icon: "setting", run: () => tvShow({ at: "info", app: a.key }) },
      ],
    },
  };
}

function withRunning(c: Category, key: string, appid: number): Category {
  const running = (a: TvService): Item => ({
    ...tvItem(a),
    sub: "Running",
    dot: true, // (the PS3's orb, as on a running game)
    options: {
      label: "Options",
      actions: () => [
        { id: "start", label: "Resume", icon: "tv", run: () => tvStart(a.key) },
        { id: "quit", label: "Quit", icon: "quit", confirm: `Do you want to quit ${a.name}?`, confirmScreen: true, run: () => (closeInGame(), quitGame(appid)) },
        { id: "controls", label: "Controller Settings", icon: "game", run: () => tvControls(a.key) },
      ],
    },
  });
  // Quit under My Channels, naming it, as the Game column's Quit Game.
  const name = tvInstalled().find((a) => a.key === key)?.name;
  const quit: Item[] = name ? [{ id: "tv-quit", label: "Quit", sub: name, icon: "quit", confirm: `Do you want to quit ${name}?`, confirmScreen: true, confirmNo: true, run: () => (closeInGame(), quitGame(appid)) }] : [];
  // (flat, whatever's chosen to group by: it's there to be seen)
  return { ...c, items: [c.items[0], ...quit, ...tvInstalled().filter((a) => a.key === key).map(running), ...tvInstalled().filter((a) => a.key !== key).map(tvItem)] };
}

export function tvCategory(): Category {
  const s = getSettings();
  const apps = tvInstalled();
  const folders: Item[] = TV_CATEGORIES.flatMap((c, i) => {
    const of = () => tvInstalled().filter((a) => a.cat === i);
    const n = of().length;
    return n ? [{ id: `tvcat:${i}`, label: c.name, sub: n === 1 ? "1 web app" : `${n} web apps`, icon: "musicFolder" as IconName, folderCover: [tvArt(of()[0])], children: () => of().map(tvItem) }] : [];
  });
  const column: Category = {
    id: "tv",
    label: "TV/Video Services",
    icon: "tv",
    items: [
      // (waiting for ✕, it is named, as the PS3's; coming up by itself, the boxes take that place)
      { id: "tv-services", label: s.tvShows === "press" ? "My Channels" : "", icon: "tvSet", opens: "tv", options: { label: "Options", actions: tvRows } },
      ...(s.tvGroup === "category" ? folders : apps.map(tvItem)),
    ],
  };
  const web = runningWebApp(); // (over it or from the home screen alike)
  return web ? withRunning(column, web.key, web.appid) : column;
}

export function buildCategories(s: Pick<Settings, "installedOnly" | "gameFavorites" | "gameInstalled" | "gameCollections" | "shownCollections" | "gameDemos" | "movedGames" | "gameSort" | "gameGroup">): Category[] {
  const cols = collections();
  const fav = s.gameFavorites ? cols.find((c) => c.id === "favorite") : undefined;
  const installed = cols.find((c) => c.id === "local-install");
  const recent = recentGames(false); // (most recently played first)
  const coming = new Set(downloadingApps());
  const arriving = (g: Game) => !g.installed && coming.has(g.appid);
  const movedTo = (id: MovedTo) => movedItems(id, recent);
  const listening = movedTo("music");
  // (games running stay at the top of the Game column)
  const open = runningIds().flatMap((id) => gameByAppid(id) ?? []);
  const pinned = unmoved(open, s.movedGames).map((g) => gameItem(g, "game"));
  const isPinned = new Set(pinned.map((it) => it.id));
  return [
    {
      id: "users",
      label: "Users",
      icon: "users",
      items: [
        // (as the PS3's: turning off at the top, and the accounts under it all)
        { id: "off", label: "Turn Off System", icon: "power", confirm: "Do you want to turn off the system?", confirmScreen: true, run: sys.shutdown },
        { id: "restart", label: "Restart System", icon: "restart", confirm: "Do you want to restart the system?", confirmScreen: true, run: sys.restart },
        { id: "suspend", label: "Suspend", icon: "moon", confirm: "Do you want to suspend the system?", confirmScreen: true, run: sys.suspend },
        {
          id: "desktop",
          icon: "desktop",
          confirmScreen: true,
          ...(sys.canSwitchToDesktop()
            ? { label: "Switch to Desktop", confirm: "Do you want to switch to Desktop Mode?", run: () => void hushMusic().then(sys.switchToDesktop) }
            : { label: "Exit Big Picture Mode", confirm: "Do you want to exit Big Picture Mode?", run: sys.exitBigPicture }),
        },
        ...accountItems(),
      ],
    },
    settingsCategory(),
    screenshotsCategory(),
    musicCategory(listening),
    { id: "video", label: "Video", icon: "video", items: [...videoItems(), ...movedTo("video")] },
    ...(tvOn() ? [tvCategory()] : []),
    {
      id: "game",
      label: "Game",
      icon: "game",
      items: [
        { id: "search", label: "Search", icon: "search" as const, search: true as const, children: () => foundGames().map((g) => gameItem(g, "search")) },
        gamesFolder("all", "All Games", "gamesFolder", allGamesByName),
        ...(fav ? [gamesFolder("favorite", fav.name, "star", fav.games)] : []),
        // (every demo, installed or not, if switched on; By Album has its own folder of them, below)
        ...(s.gameDemos && s.gameGroup !== "album" && allGamesByName().some(isDemo) ? [gamesFolder("demos", "Demos", "folder", () => allGamesByName().filter(isDemo))] : []),
        ...(s.gameInstalled
          ? [
              gamesFolder(
                "installed",
                installed?.name ?? "Locally Installed Games",
                "folder",
                installed?.games ?? (() => allGamesByName().filter((g) => g.local)),
              ),
            ]
          : []),
        ...(s.gameCollections ? [collectionsFolder()] : []),
        ...pinned,
        // (games on their way for the first time come first, as the PS3 put them)
        ...groupGames(() => {
          const all = recentGames(false);
          return unmoved([...all.filter(arriving), ...all.filter((g) => !arriving(g) && (!s.installedOnly || g.installed))], s.movedGames);
        }, s.gameGroup).filter((it) => !isPinned.has(it.id)),
        // (the collections set On in Collection Settings, after By Album's own folders)
        ...(s.gameGroup === "album" ? otherCollections(cols).filter((c) => s.shownCollections.includes(c.id)).map(collectionFolder) : []),
      ],
    },
    {
      id: "network",
      label: "Network",
      icon: "network",
      items: [
        {
          id: "downloads",
          label: "Download Management",
          icon: "downloads",
          get sub() {
            return progressSummary(); // (as it is now, each time it's drawn)
          },
          whileOpen: watchDownloads,
          children: downloadItems,
          options: { label: "Options", actions: allActions },
        },
        ...movedTo("network"),
      ],
    },
    {
      id: "steamnetwork",
      label: "Steam Network",
      icon: "steamNetwork",
      items: [
        {
          id: "account",
          label: "Account Management",
          description: "Manage your Steam account.",
          icon: "account",
          children: () => [
            { id: "profile", label: "View My Profile", description: "See your Steam profile.", icon: "users", run: () => sys.openWeb("https://steamcommunity.com/my/profile/") },
            { id: "account-web", label: "Account Details", description: "Opens your Steam account page.", icon: "accountInfo", run: () => sys.openWeb("https://store.steampowered.com/account/") },
            { id: "redeem", label: "Redeem Codes", description: "Activates a Steam product code.", icon: "redeem", run: () => sys.openWeb("https://store.steampowered.com/account/registerkey") },
            { id: "privacy", label: "Privacy Settings", description: "Opens your Steam privacy settings.", icon: "privacy", run: () => sys.openWeb("https://steamcommunity.com/my/edit/settings") },
          ],
        },
        { id: "whatsnew", label: "What's New", description: "See what's new on Steam.", icon: "whatsNew", opens: "news" },
        achievementFolder(once(allGamesByName)),
        { id: "store", label: "Steam Store", icon: "store", opens: "store" },
        {
          id: "cart",
          label: "Shopping Cart",
          icon: "cart",
          opens: "cart",
          get sub() {
            return cartSummary();
          },
        },
      ],
    },
    friendsCategory(),
  ];
}

/** △'s Pause All, or Resume All if they are, or if they're all scheduled for later (started now, in the order they're listed). */
function allActions(): Action[] {
  const all = downloads();
  if (!all.length) return [{ id: "dl-none", label: "There are no downloads", icon: "info", run: () => {} }];
  const resumeAll = (run: () => void): Action[] => [{ id: "dl-resume-all", label: "Resume All", icon: "downloads", run }];
  if (allPaused()) return resumeAll(() => pauseAll(false));
  // (each goes to the front of the queue: the first last)
  if (all.every((d) => d.state === "scheduled")) return resumeAll(() => [...all].reverse().forEach((d) => resumeDownload(d.appid)));
  return [{ id: "dl-pause-all", label: "Pause All", icon: "downloads", run: () => pauseAll(true) }];
}

/** △'s ways to move a waiting download: started now, or a place up or down (the first is the one going). */
function queueActions(d: Download): Action[] {
  if (d.state !== "waiting" || d.queue < 1) return [];
  const last = Math.max(...downloads().map((x) => x.queue));
  const move = (id: string, label: string, to: number): Action => ({ id, label, icon: "downloads", run: () => moveDownload(d.appid, to) });
  return [
    { id: "dl-now", label: "Download Now", icon: "downloads", run: () => resumeDownload(d.appid) },
    ...(d.queue > 1 ? [move("dl-up", "Move Up", d.queue - 1)] : []),
    ...(d.queue < last ? [move("dl-down", "Move Down", d.queue + 1)] : []),
  ];
}

/** Steam's downloads, each as the PS3 listed them. */
const downloadItems = (): Item[] =>
  downloads().map((d) => {
    const g = gameByAppid(d.appid);
    return {
      id: `dl:${d.appid}`,
      label: g?.name ?? String(d.appid),
      sub: d.status,
      icon: "downloads",
      logo: g?.logo,
      download: true,
      // (✕: how it's getting on, as over the Store)
      screen: { title: g?.name ?? String(d.appid), icon: "downloads", lines: async () => [], download: d.appid, art: g?.icon },
      // (△: as on the PS3, and its place in the queue)
      options: {
        label: "Options",
        actions: () => [
          { id: "dl-status", label: "Status", icon: "info", select: true, run: () => {} },
          // (Resume for one paused or scheduled for later: it starts it now, as the ▶ on Steam's own Downloads page)
          ...queueActions(d),
          d.state === "paused" || d.state === "scheduled" || d.state === "failed"
            ? { id: "dl-resume", label: d.state === "failed" ? "Try Again" : "Resume", icon: "downloads", run: () => resumeDownload(d.appid) }
            : { id: "dl-pause", label: "Pause", icon: "downloads", run: () => pauseDownload(d.appid) },
          {
            id: "dl-cancel",
            label: "Cancel",
            icon: "downloads",
            confirm: `Do you want to cancel the download of "${g?.name ?? d.appid}"?`,
            confirmScreen: true,
            run: () => cancelDownload(d.appid),
          },
          ...allActions(),
        ],
      },
    };
  });

/** The Settings column alone (rebuilt as Steam's settings change: networks, Bluetooth devices, volumes...). */
export const settingsCategory = (): Category => ({
  id: "settings",
  label: "Settings",
  icon: "settings",
  items: [
    ...(updatesSupported() ? [systemUpdateItem()] : []),
    pluginUpdateItem(),
    ...withBadge([
      videoFolder,
      ...(tvOn() ? [tvFolder] : []),
      musicFolder,
      systemFolder,
      themeFolder,
      dateTimeFolder,
      displayFolder,
      soundFolder,
      notificationFolder,
      controllerFolder,
      bluetoothFolder,
      networkFolder,
      { id: "s-qam", label: "Quick Access", sub: "Decky plugins and quick settings", icon: "quick", run: sys.openQuickAccess },
      { id: "s-all", label: "All Settings", icon: "settings", run: sys.go("/settings") },
    ]),
  ],
});

/** The games moved to another column, most recently played first. */
const movedItems = (id: MovedTo, recent: Game[] = recentGames(false)) => recent.filter((g) => getSettings().movedGames[g.appid] === id).map((g) => gameItem(g, id));

/** The Music column alone (rebuilt as songs start, change and stop). `listening`: games moved there. */
/** Spotify, above your own folders: ✕ installs it if it isn't, signs you in if you aren't, and opens your library. */
function spotifyItem(): Item {
  const st = spotifyState();
  const sub = !st
    ? "Checking for Spotify…"
    : st.installing
      ? "Installing from the Discover Store…"
      : !st.installed
        ? st.failed
          ? "Couldn't install it"
          : "Not installed"
        : st.login
          ? "Sign in"
          : st.starting
            ? "Starting Spotify…"
          : `Playlists and Liked Songs  ·  ${st.running ? "Running" : "Not running"}`;
  const item: Item = { id: "spotify", label: "Spotify", sub, icon: "spotify", spotify: true };
  // (installing: it sits there till it's done, ✕ doing nothing, the clock going round)
  if (st?.installing) return { ...item, ownSound: true, run: () => {} };
  if (st && !st.installed) return { ...item, ...installIt };
  if (st?.login) return { ...item, run: () => showSignIn(true) };
  return { ...item, children: spotifyFolders };
}

const installIt = {
  confirm: "Spotify isn't installed on your Steam Deck.\nDo you want to install it from the Discover Store?",
  confirmScreen: true,
  confirmNo: true as const,
  run: () => void installSpotify(),
};

/** Apple Music, under Spotify: ✕ asks to install Sidra, or shows its sign-in. */
function appleItem(): Item {
  const st = appleState();
  const sub = !st ? "Checking for Apple Music…" : st.installing ? "Installing Sidra…" : !st.installed ? (st.failed ? "Couldn't install it" : "Not installed") : st.starting ? "Starting…" : getSettings().appleSignedIn ? `Playlists and albums  ·  ${st.running ? "Running" : "Not running"}` : "Sign in";
  const item: Item = { id: "apple-music", label: "Apple Music", sub, icon: "appleMusic", apple: true };
  if (!st || st.installing) return { ...item, ownSound: true, run: () => {} };
  if (!st.installed)
    return {
      ...item,
      confirm: "Apple Music needs Sidra, a free app from an untrusted source outside the Discover Store.\nInstall it? (Or choose No, then △ > Choose Executable to use your own.)",
      confirmScreen: true,
      confirmNo: true as const,
      run: () => void installApple(),
    };
  if (!getSettings().appleSignedIn) return { ...item, run: () => showAppleSignIn(true) };
  return { ...item, onEnter: openApple, children: appleFolders };
}

/** Your playlists and albums, each a folder; before that, what's in the way. */
function appleFolders(): Item[] {
  const st = appleState();
  if (!st?.running && !appleStarting()) return [{ id: "am-start", label: "Start Apple Music", icon: "appleMusic", run: openApple }];
  if (!st?.running || st.signedIn === undefined) return note("Starting Apple Music…");
  if (!st.signedIn) return [{ id: "am-login", label: "Sign in to Apple Music", icon: "appleMusic", run: () => showAppleSignIn(true) }];
  const lists = appleLists();
  if (lists === "failed") return note("Your library couldn't be read (it needs a subscription)");
  if (!lists) return note("Loading…");
  if (!lists.length) return note("No playlists or albums in your library");
  return lists.map((l) => ({ id: `aml:${l.uri}`, label: l.name, sub: l.sub, icon: "musicFolder" as const, folderCover: l.img ? [l.img] : undefined, children: () => appleSongs(l.uri) }));
}

function appleSongs(context: string): Item[] {
  const tracks = appleTracks(context);
  if (tracks === "failed") return note("Its songs couldn't be read");
  if (!tracks) return note("Loading…");
  if (!tracks.length) return note("No songs");
  const now = nowPlaying();
  return tracks.map((t, i) => {
    const state = [songLength(t.ms / 1000), now?.path === t.uri && (now!.paused ? "Paused" : "Playing")].filter(Boolean).join("  ·  ");
    const off = !t.playable || unplayable.has(t.uri);
    const why = off ? "Not available on Apple Music" : state;
    return { id: `am:${i}:${t.uri}`, label: t.name, cover: t.img ? [t.img, NO_COVER] : [NO_COVER], song: `${t.artist || "-"} / ${t.album || "-"}`, description: why || undefined, player: true as const, trackPath: t.uri, unavailable: off, run: () => (!off ? playApple(context, i, t) : playSound("error")) };
  });
}

const note = (label: string): Item[] => [{ id: "sp-note", label, icon: "info" }];

/** Liked Songs and your playlists and albums, each a folder; before that, what's in the way. */
function spotifyFolders(): Item[] {
  const st = spotifyState();
  if (!st) return note("Checking for Spotify…");
  if (st.installing) return note("Installing from the Discover Store…");
  if (!st.installed) return [{ id: "sp-install", label: "Install Spotify", icon: "info", ...installIt }];
  if (st.login) return [{ id: "sp-login", label: "Sign in to Spotify", icon: "spotify", run: () => showSignIn(true) }];
  if (!st.ready) {
    openSpotify();
    return note("Starting Spotify…");
  }
  const lists = playlists();
  if (lists === "failed") return note("Your library couldn't be read");
  if (!lists) return note("Loading…");
  return lists.map((l) => ({ id: `spl:${l.uri}`, label: l.name, sub: l.sub, icon: "musicFolder" as const, folderCover: l.img ? [l.img] : undefined, children: () => spotifyTracks(l.uri) }));
}

function spotifyTracks(context: string): Item[] {
  const tracks = playlistTracks(context);
  if (tracks === "failed") return note("Its songs couldn't be read");
  if (!tracks) return note("Loading…");
  if (!tracks.length) return note("No songs");
  const now = nowPlaying();
  return tracks.map((t, i) => {
    const state = [songLength(t.ms / 1000), now?.path === t.uri && (now!.paused ? "Paused" : "Playing")].filter(Boolean).join("  ·  ");
    return { id: `sp:${i}:${t.uri}`, label: t.name, cover: t.img ? [t.img, NO_COVER] : [NO_COVER], song: `${t.artist || "-"} / ${t.album || "-"}`, description: state || undefined, player: true as const, trackPath: t.uri, run: () => playSpotify(context, t) };
  });
}

export const musicCategory = (listening: Item[] = movedItems("music")): Category => ({
  id: "music",
  label: "Music",
  icon: "music",
  // (no "No soundtracks" line over anything else there is to see)
  items: [
    ...nowPlayingItem(),
    spotifyItem(),
    appleItem(),
    ...songFolders(),
    ...(musicView().group === "all" && allSongs().length ? [] : steamFolder()),
    ...listening,
    ...(listening.length || allSongs().length || soundtracks().length
      ? []
      : [{ id: "st-none", label: "No music", icon: "info" as const, description: "Songs in your Music folder and soundtracks you own on Steam are listed here." }]),
  ],
});

/** The Screenshots column alone (rebuilt as screenshots are taken, uploaded or deleted). */
export const screenshotsCategory = (): Category => ({ id: "photo", label: "Screenshots", icon: "photo", items: screenshotFolders() });

let openingSteamcord = false;

/** Steamcord, with whether Discord is on: ✕ opens it (turning it on first), △ turns it off or on. */
function steamcordItem(): Item {
  const turn = (to: boolean) =>
    turnDiscord(to).catch((e) => {
      console.warn("[DeckyXMB] Discord not turned on or off", e);
      sayDiscord(`Discord couldn't be turned ${to ? "on" : "off"}`);
      throw e;
    });
  const turnOn = async () => {
    sayDiscord("Turning Discord on…");
    await turn(true);
  };
  // (opened once Discord's ready for it, if you're still on it)
  const open = async () => {
    if (openingSteamcord) return;
    openingSteamcord = true;
    try {
      if (!discordOn()) await turnOn();
      await discordReady();
      if (placeNow() === "steamcord") openSteamcord(backOverGame());
    } catch {
      /* said already */
    } finally {
      openingSteamcord = false;
    }
  };
  return {
    id: "steamcord",
    label: "Steamcord",
    sub: !discordOn() ? "Disabled" : discordStarting() ? "Starting…" : "Active",
    icon: "discord",
    run: () => void open(),
    ownSound: true,
    options: {
      label: "Options",
      actions: () => [{ id: "power", label: discordOn() ? "Turn Off Discord" : "Turn On Discord", icon: "discord", run: () => void (discordOn() ? turn(false) : turnOn().then(discordReady)).catch(() => {}) }],
    },
  };
}

/** The Friends column alone (refreshed often, without rebuilding the rest from the library). */
export const friendsCategory = (): Category => ({
  id: "friends",
  label: "Friends",
  icon: "friends",
  items: [
    { id: "block-list", label: "Block List", description: "People you've blocked.", icon: "blockList", run: () => sys.openWeb("https://steamcommunity.com/my/friends/blocked") },
    { id: "add", label: "Add a Friend", icon: "addUser", run: showAddFriend },
    { id: "players-met", label: "Players Met", description: "People you've played with recently.", icon: "playersMet", run: () => sys.openWeb("https://steamcommunity.com/my/friends/coplay") },
    partyItem(),
    ...(hasSteamcord() ? [steamcordItem()] : []),
    inboxItem(),
    friendsChatItem(),
    ...[loadMe()].filter((m) => !!m).map(meItem),
    ...allFriends(getSettings()).map((f) => (f.discord ? discordFriendItem(f) : friendItem(f))),
  ],
});
