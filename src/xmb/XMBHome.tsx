import { ARRIVE_MS, arrival, artWait, comingBack } from "../arrival";
import { useInstallAsk } from "../installAsk";
import { InstallAskScreen } from "./InstallAskScreen";
import { usePairing } from "../pairing";
import { PairingScreen, StartChoiceScreen } from "./RemotePlayScreens";
import { openKeyboard, typeInto } from "../keyboard";
import { newSearch, nextSearchKind, searchKind, searchQuery, setSearchQuery } from "../search";
import { FIELD, SearchField } from "./SearchField";
import { RenameField } from "./RenameField";
import { createCollection, deleteCollection, onNewCollection, renameCollection, setInCollection } from "../collectionActions";
import { Focusable, GamepadButton } from "@decky/ui";
import { ComponentProps, CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Friend, friendGameArt, friendMiniProfile, loadFriends, loadMe, myMiniProfile, openProfile, Presence, useMyStatus } from "../friends";
import { onShowAddFriend } from "../addFriend";
import { canPlayTogether, onPlace, onSay, onShowParty } from "../party";
import { FRIEND_SORTS, hasDiscordFriends, refreshDiscordFriends, useDiscordFriends } from "../discordFriends";
import { leaveCall, liveCalls, useCalls, watchCalls } from "../partyCalls";
import { PartyScreen } from "./PartyScreen";
import { DiscordCallScreen } from "./DiscordCallScreen";
import { copyMedia } from "../clipboard";
import { refreshChatImages, useChatImages } from "../chatImages";
import { Attachment, onShowChat, takeWantedChat } from "../chat";
import { AddFriendScreen } from "./AddFriendScreen";
import { inboxChanged, loadInbox, mailFrom, openChat, useInbox } from "../inbox";
import { CardStats, refreshCardStats, useCardStats } from "../cardStats";
import { accountOf, waitingFrom } from "../discordInbox";
import { ChatScreen } from "./ChatScreen";
import { CompareScreen, FriendsCompareScreen } from "./CompareScreen";
import { onCompareWithFriends } from "../compare";
import { Diamond, PLUS, PLUS_LEVEL, PlusMarks } from "./PlusMarks";
import { discordPath } from "../discord";
import { PROFILE_COLOURS, refreshFriendProfile, refreshProfile, useFriendProfile, useProfile } from "../profile";
import {
  isShortcut,
  describeGame,
  Game,
  gameNeeds,
  openAchievements,
  takeTrophyListRequest,
  useAchievementSync,
  cancelSync,
  hasSteamGridDB, openArtwork, openGamePage,
  trophiesEarned,
  useAchievementProgress,
  achievementsScrolled,
  AchievementProgress,
  useAchievementProgressChanges,
  useTrophyLists,
  Collection,
  collections,
  collectionsChanged,
} from "../library";
import { Cup } from "./TrophyPage";
import { formatDate, formatTime } from "../datetime";
import { musicFocus, musicLeave } from "../music";
import { dontShowAgain, NoticeKey } from "../notices";
import { refreshCart, useCart } from "../cart";
import { isBuying } from "../checkout";
import { backToStore, closedStore, keepStorePlace, readGame, storeAway, storePlace } from "../store";
import { inGamescope } from "../system";
import { openControllerSettings, backToGame, closeInGame, goHomeThen, quitGame, setHomeReady, takeHomePress, useHomeMenu, openedBack } from "../ingame";
import { watchGameWindows, windowsChanged } from "../windows";
import { downloadingApps, followProgress, progressNote, listUninstalled, progressOf, resumeDownload, useDownloads, useProgress, useUninstalls, watchDownloads } from "../downloads";
import { openNativeGameMenu } from "../nativeMenu";
import { getSettings, Settings, ThemeKey, updateSettings, useSettings } from "../settings";
import { playSound } from "../sound";
import { steamText } from "../steamText";
import { isRunning, LAUNCH_ART_MS, LAUNCH_MENU_DELAY_MS, LAUNCH_MENU_MS, LAUNCH_START_MS, launchBehindXMB, LaunchNotice, joinGame, LaunchQuestion, LaunchStep, runLaunch, setJoinInstaller, setLaunchAnimator, SPLASH_MS, GAMEBOOT_MS, startGame, streamGame } from "../launch";
import splashFont from "../fonts/webslinger-bold.ttf";
import gamebootVideo from "../video/gameboot.webm";
import {
  CLIP,
  BASE_CSS,
  consume,
  FallbackImg,
  preloadImage,
  LogoImg,
  makeLogo,
  FONT,
  Glyph,
  hideFooter,
  IN_GAME_DIM,
  Hint,
  Marquee,
  onScreen,
  Stage,
  STAGE_H,
  STAGE_W,
  TEXT_SHADOW,
  useGamepadHandlers,
  useNow,
  useStageScale,
} from "./common";
import { BatteryStatus } from "./BatteryStatus";
import { CartScreen } from "./CartScreen";
import { GameMenu, MenuInput } from "./GameMenu";
import { TvServices } from "./TvServices";
import folderMotif from "../icons/foldermotif.png";
import { WARP_MS, WhatsNew } from "./WhatsNew";
import { signal } from "../signal";
import { tvOn, tvPage, tvShow, tvView, useTv } from "../tv";
import { webKey } from "../webApp";
import { StoreBackdrop } from "./storeParts";
import { ShowGame } from "./showGame";
import { UpdateScreen } from "./UpdateScreen";
import { forgetStorePage } from "./storePage";
import { StoreScreen } from "./StoreScreen";
import { Icon, IconName } from "./icons";
import { GameDeleteScreen, GameInstallScreen, GameTile, manageButton, INSTALL_BAR, INSTALL_ICON, INSTALL_TEXT_X, ProgressBar } from "./installing";
import { toaster } from "@decky/api";
import { GameSettingsScreen } from "./GameSettingsScreen";
import { InstallSetup } from "./InstallSetup";
import { ConfirmScreen, Page, QuestionScreen, WAIT_RULE_BOTTOM, WAIT_RULE_TOP } from "./pages";
import messagePng from "../icons/message.png";
import { useBannerShowing } from "../notifications";
import onlinePng from "../icons/online.png";
import { useSelfUpdate } from "../selfUpdate";
import { PluginUpdateScreen } from "./PluginUpdateScreen";
import { GAME_GROUPS, GAME_SORTS, SHOT_VIEWS, VIDEO_GROUPS, buildCategories, callFriend, Category, friendsCategory, inGameCategories, inGameId, Item, letterFrom, GAME_COLUMNS, GameColumn, columnOf, folderView, screenshotsCategory, musicCategory, tvCategory, MUSIC_GROUPS, MUSIC_SORTS, musicView, settingsCategory, SubOption, systemUpdateItem, pluginUpdateItem, hasOrb } from "./model";
import { RunMark } from "./RunMark";
import { Orb, orbAt } from "./Orb";
import { GameBadges } from "./GameBadges";
import { useRunningGames } from "../running";
import { glowColor, iconTint, rgb, sheetColor, themeColor } from "./theme";
import { ThemedWave } from "./Wave";
import { colourShuffleSecond } from "../shuffle";
import { InstallProgress, installProgress, themeSwitching, useThemes } from "../themes";
import { refreshWallpapers, useWallpapers } from "../wallpapers";
import { useSoundtracks } from "../soundtracks";
import { deleteMusicFolder, deleteSongs, refreshMusic, renameMusicFolder, tagsOf, useLocalMusic, writeTags } from "../localMusic";
import { closePlayer, nowPlaying, playSong, stopPlayer, usePlayer } from "../player";
import { appleSignInShown, appleState, chooseApple, refreshApple, closeApple, uninstallApple, useAppleAt } from "../appleMusic";
import { chooseSpotify, closeSpotify, refreshSpotify, signInShown, spotifyState, uninstallSpotify, useSpotifyAt } from "../spotify";
import { SpotifySignIn } from "./SpotifySignIn";
import { AppleSignIn } from "./AppleSignIn";
import { MusicInfo, MusicInfoScreen, MusicPickScreen, TagField } from "./MusicScreens";
import { NowPlayingPanel, NowPlayingRing } from "./NowPlaying";
import { allScreenshots, cloudScreenshotsAsked, refreshScreenshots, Shot, useScreenshots } from "../screenshots";
import { allVideos, openClip, refreshVideos, useVideos, Video, videoUrl } from "../videos";
import { CLIP_LIMIT_S, createClipLink, deleteVideo, sendClipToPhone, sendFileToPhone, sendToOtherDevice, shareVideoToChat, trimVideo } from "../videoActions";
import { Cut, VideoPlayer } from "./VideoPlayer";
import { copyToClipboard, deleteScreenshot, saveImage, sendToPhone, shareOnSteam, shareToChat } from "../shotActions";
import { refreshSystemSettings, useSystemSettings, watchAudioVolumes } from "../systemSettings";
import { refreshBluetooth, watchBluetooth } from "../bluetooth";
import { watchNetwork } from "../network";
import { useUpdates } from "../updates";

// Measured from the PS3's own 1920×1080 screens (its Game column, a folder closed and open), scaled by 2/3: its 16:9
// is then 1280×720, centred in our 800 high (+40). Unselected items are well under half the selected one's size, and
// close together, so the selection stands out.
const BAR_Y = 233; // centre line of the category icons
const COL_X = 377; // centre x of the selected category / item column
const CAT_GAP = 137;
const CAT_ICON = 76;
const SEARCH_LONGEST = 40;
const ROW = 53; // vertical step between unselected items
const SEL_TOP = 335; // top of the selected item: a selected glyph's centre at 377, 144 below the bar's
const BELOW = 139; // from the selected row's top to the next one's (centre to centre ~117)
const ABOVE = 113; // from the bar's centre up to the centre of the item before the selection (the rest climb above it)
// Inside a folder (as the PS3's Game column): the category icon and the column slide left, every
// item staying at its height. The opened item stays as it was, the rest become a strip of smaller,
// dimmed icons beside it, and the folder's contents list out to the right, level with it.
const F_CAT_X = 138; // category icon centre (0.108: the column slides this far left as a folder opens)
const F_SEL_TOP = SEL_TOP; // top of the selected row (level with the open folder, which stays where it was)
const F_SEL_CY = F_SEL_TOP + 42; // its centre line
const F_OPEN_X = 138; // the opened item's icon (below the category's)
const F_PARENT_X = 278; // the rest of the parent column (0.217)
const F_PARENT_ICON = 32; // (smaller than in the column; each stays at its height there)
const F_COL_X = 417; // the folder's contents: glyphs and game art alike centre here
const F_STRIP_OPACITY = 0.18; // the strip: faint, behind the folder's contents (as on the PS3)
const VALUE_X = 860; // a setting's current value
const VALUE_GAP = 24; // the least space between a name and its value
const GAME_W = 100; // unselected game icon (landscape, Steam header ratio)
const GAME_W_SEL = 214;
const GLYPH = 40;
const GLYPH_SEL = 84;
const COVER = 44; // album covers (square, centred like glyphs)
const COVER_SEL = 96;
const SONG_SEL = 132; // a song's, selected (the PS3's is large)
const MUSIC_FOLDER_SEL = 150; // a music folder's icon, selected (as large as the PS3's; the picture has room around it)
const MUSIC_FOLDER = 60;
/** How much further off the rows above and below sit, for a selected song or music folder to fit. */
const roomFor = (it: Item | undefined) => (it?.song ? (SONG_SEL - 84) / 2 : it?.icon === "musicFolder" && it.children ? (MUSIC_FOLDER_SEL - 84) / 2 : 0);
// A trophy's Sort By selected: every row the same size, between a selected one's and the rest's (the selected one
// shrinking a little, the others growing to meet it), as the PS3 does.
const ZOOM_COVER = 70;
const ZOOM_GLYPH = 62;
const ZOOM_GAME = 150;
const ZOOM_GAME_ROW = 78;
const BANNER_MS = 1900;
const ZOOM_ROW = ZOOM_COVER + 22;
const SETTING = 22; // the settings disc (unselected / selected)
const SETTING_SEL = 38;
const BG_DELAY_MS = 900; // the PS3 waited a moment before fading in a game's background
const FRIENDS_REFRESH_MS = 10000;
const BACK_TRIPLE_MS = 600; // ○ three times, each within this of the last, on the XMB itself: to the Game column
const OPTIONS_HOLD_MS = 500; // △ held this long on a game: Steam's own menu (More Options), not the PS3's
const AHEAD = 10; // Trophy Collection: how many games either side of the selection have their progress asked for
const STATUS_REFRESH_MS = 15000;
const CART_AGAIN_MS = 60000;

const ratio = 215 / 460;

// Where you were is kept across visits to the home screen: the category and its selection, the folders
// open in it, and each folder's selection (so backing out of one and going in again, or leaving the home
// screen for a game's page and coming back, finds the same game).
interface Memory {
  cat: string;
  sel: Record<string, string>;
  open: string[];
  folderSel: Record<string, string>;
}
const homeMemory: Memory = { cat: "game", sel: {}, open: [], folderSel: {} };
let inGameMemory: Memory | undefined; // (over a game: as last left there, for when it's opened again from one of Steam's pages)
let inGameOf = 0; // the game that's for
const folderKey = (catId: string, path: string[]) => [catId, ...path].join("/");

declare const SteamClient: any;
// The Users column starts on the account signed in, and stays where you leave it, until a game starts or closes.
const usersReset = signal();
const fromTheAccount = ({ users: _, ...sel }: Record<string, string>) => sel;
/** Watches for games starting and closing; returns how to stop. */
export function watchUsersPlace(): () => void {
  try {
    const sub = SteamClient.GameSessions.RegisterForAppLifetimeNotifications(() => {
      homeMemory.sel = fromTheAccount(homeMemory.sel);
      if (inGameMemory) inGameMemory.sel = fromTheAccount(inGameMemory.sel);
      usersReset.notify();
    });
    return () => sub?.unregister?.();
  } catch (e) {
    console.warn("[DeckyXMB] Users' place", e);
    return () => {};
  }
}

interface Level {
  folder: Item;
  items: Item[];
  sel: number;
}

/** A folder opened from the levels above it, on the item last selected in it (or, opened with ✕, the one it starts at). */
function openLevel(memory: Memory, catId: string, above: Level[], folder: Item, fresh = false): Level {
  const items = folder.children!();
  const start = fresh ? folder.startAt?.() : undefined;
  const last = items.some((it) => it.id === start) ? start : memory.folderSel[folderKey(catId, [...above.map((l) => l.folder.id), folder.id])];
  return {
    folder,
    items,
    sel: Math.max(
      0,
      items.findIndex((it) => it.id === last),
    ),
  };
}

const QUICK_FRAME_MS = 50; // (opening over a game: a frame this short, and it's done being made)
const MOST_WAIT_MS = 600;

/**
 * The XMB. `inGame` (a running game's app id): over that game, as the PS3 shows it in one: clear, the game dark behind it,
 * starting on it each time, with Quit Game over it; `resumed`: where it was left instead (back from the layout editor).
 */
export function XMBHome({ inGame, resumed, loading }: { inGame?: number; resumed?: boolean; loading?: boolean }) {
  const bannerUp = useBannerShowing();
  const [s] = useSettings();
  const [memory] = useState<Memory>(() => {
    if (!inGame) return homeMemory;
    // (System Settings: where you left it, for this game, out of any folder; else on the game each time)
    const reopen = getSettings().inGameReopen && inGameOf === inGame;
    const web = webKey(inGame); // (a web app's: on TV/Video Services, at it)
    if (!inGameMemory || !(resumed || reopen)) inGameMemory = web ? { cat: "tv", sel: { tv: `tv:${web}` }, open: [], folderSel: {} } : { cat: "game", sel: { game: inGameId(inGame) }, open: [], folderSel: {} };
    else if (!resumed) inGameMemory.open = [];
    inGameOf = inGame;
    return inGameMemory;
  });
  const build = (from: Settings) => (inGame ? inGameCategories(buildCategories(from), inGame) : buildCategories(from));
  // △ on the trophy page: back here, that game's trophies are listed in Trophy Collection (before where you
  // were is read, below).
  useState(() => {
    const a = inGame ? 0 : takeTrophyListRequest();
    if (!a) return;
    memory.cat = "steamnetwork";
    memory.sel = { ...memory.sel, steamnetwork: "achievements" };
    memory.open = ["achievements", `ach:${a}`];
    memory.folderSel[folderKey("steamnetwork", ["achievements"])] = `ach:${a}`;
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const box = useStageScale(rootRef);
  const now = useNow(15000, rootRef);

  // Steam's button-hint bar along the bottom (Menu, Select, Back): hidden while the XMB is on show, as the
  // PS3 had none. Just the one in the frame the XMB is in, not those of Steam's menus or Quick Access.
  useEffect(() => hideFooter(rootRef.current), []);

  // data
  const [builtCats, setCats] = useState<Category[]>(() => build(s));
  // A game picked up to be moved to another column (△: Move Category): each it's taken to is shown as it would be with it.
  const [carry, setCarry] = useState<Carry | null>(null);
  const cats = useMemo(() => (carry ? withHeld(build({ ...s, gameGroup: "all", movedGames: movedAs(s.movedGames, carry.item.game!.appid, carry.to) }), carry) : builtCats), [carry?.to, carry?.item, builtCats]);
  // (downloads as they get on, wherever they're shown; the Game column made again as one's added or done)
  useProgress();
  useEffect(() => followProgress(() => onScreen(rootRef.current)), []);
  const arriving = downloadingApps().join();
  const uninstalls = useUninstalls(); // (a game deleted: listed again as not installed)
  const shotsVer = useScreenshots();
  const callsVer = useCalls(); // (Party Chat: what's marked Active)
  const discordVer = useDiscordFriends(); // (Discord's among Steam's, as they arrive)
  useEffect(() => onSay((words) => onScreen(rootRef.current) && showBanner(words, "discord")), []);
  const running = useRunningGames(() => onScreen(rootRef.current)); // (games start and quit: listed at the top)
  useEffect(() => {
    // (each column's items by id and name: unchanged, there's nothing new to show)
    let last = "";
    const refresh = (always: boolean) => {
      const next = build(getSettings());
      const key = next.map((c) => c.items.map((it) => `${it.id}=${it.label}`).join()).join("|");
      const same = key === last;
      last = key;
      if (always || !same) setCats(next);
      void refreshScreenshots(); // (if they've changed, the columns are rebuilt with them: below)
      void refreshChatImages(); // (and pictures saved from chats)
      void refreshVideos(); // (and videos)
      void refreshMusic(); // (and the Music folder's songs)
      void refreshSystemSettings(); // (so are the language, hostname and developer mode)
      void refreshBluetooth(); // (and the Bluetooth devices)
      void refreshCart(CART_AGAIN_MS); // (and how many are in the shopping cart)
      return same;
    };
    refresh(true);
    // Steam's stores can still be filling in when the home first mounts: looked at again until they've settled.
    let tries = 0;
    const early = setInterval(() => {
      if ((refresh(false) && cloudScreenshotsAsked()) || ++tries >= 5) clearInterval(early);
    }, 2000);
    const doc = rootRef.current?.ownerDocument ?? document;
    const onVis = () => !doc.hidden && refresh(true);
    doc.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(early);
      doc.removeEventListener("visibilitychange", onVis);
    };
  }, [s.installedOnly, s.gameFavorites, s.gameInstalled, s.gameCollections, s.shownCollections, s.gameDemos, s.movedGames, s.gameSort, s.gameGroup, s.gameFolderViews, arriving, uninstalls]);
  useEffect(() => watchAudioVolumes(), []); // (Sound Settings' volumes follow the volume buttons)
  useEffect(() => watchBluetooth(), []); // (Bluetooth's devices, as they connect and disconnect)
  useEffect(() => watchNetwork(), []); // (and the networks, as they come and go)
  // Only the column that shows what changed is rebuilt (Steam's settings change often: networks come and go during a scan,
  // volumes follow the buttons), not the whole library with it.
  const rebuild = (id: string, make: () => Category) => setCats((cs) => cs.map((c) => (c.id === id ? make() : c)));
  useEffect(() => void (shotsVer && rebuild("photo", screenshotsCategory)), [shotsVer]);
  const savedVer = useChatImages();
  useEffect(() => void (savedVer && rebuild("photo", screenshotsCategory)), [savedVer]);
  useTv();
  useEffect(() => void (tvOn() && rebuild("tv", tvCategory)), [s.tvApps, s.tvUsed, s.tvSort, s.tvGroup, s.tvShows]);
  // (and the Music column as a song starts, changes or stops: its icon there only while something plays)
  const playerVer = usePlayer();
  useEffect(() => void (playerVer && rebuild("music", musicCategory)), [playerVer]);
  const songsVer = useLocalMusic(); // (songs found, or their tags read)
  useEffect(() => void (songsVer && rebuild("music", musicCategory)), [songsVer]);
  useEffect(() => rebuild("music", musicCategory), [s.musicSort, s.musicGroup]); // (△ > Sort By and Group Content, □)
  const videosVer = useVideos();
  useEffect(() => void (videosVer && setCats(build(getSettings()))), [videosVer]);
  useEffect(() => rebuild("game", () => build(getSettings()).find((c) => c.id === "game")!), [running]);
  useEffect(() => void (tvOn() && rebuild("tv", tvCategory)), [running]);
  const windowsVer = windowsChanged.use(); // (the windows of the game it's over)
  useEffect(() => (inGame ? watchGameWindows(inGame) : undefined), [inGame]);
  useEffect(() => rebuild("game", () => build(getSettings()).find((c) => c.id === "game")!), [windowsVer]);
  const systemVer = useSystemSettings();
  useEffect(() => void (systemVer && rebuild("settings", settingsCategory)), [systemVer]);
  // (and as a system update is checked for, downloads and installs: only System Update's own item, as often as each
  // second while one installs)
  const updatesVer = useUpdates(rootRef);
  useEffect(() => {
    if (updatesVer)
      setCats((cs) => cs.map((c) => (c.id !== "settings" ? c : { ...c, items: c.items.map((it) => (it.id === "s-update" ? systemUpdateItem() : it)) })));
  }, [updatesVer]);
  const selfVer = useSelfUpdate(); // (and Cross-Deck-Bar Update's, likewise)
  useEffect(() => {
    if (selfVer)
      setCats((cs) => cs.map((c) => (c.id !== "settings" ? c : { ...c, items: c.items.map((it) => (it.id === "s-plugin-update" ? pluginUpdateItem() : it)) })));
  }, [selfVer]);

  // (counted again while the XMB is on screen: not behind a game)
  const [status, setStatus] = useState(barStatus);
  useEffect(() => {
    const count = () => {
      const next = barStatus();
      setStatus((s) => (JSON.stringify(s) === JSON.stringify(next) ? s : next)); // (drawn again only when it's changed)
    };
    count();
    const id = setInterval(() => onScreen(rootRef.current) && count(), STATUS_REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  // navigation state
  const [catIdx, setCatIdx] = useState(() =>
    Math.max(
      0,
      cats.findIndex((c) => c.id === memory.cat),
    ),
  );
  const [selIds, setSelIds] = useState<Record<string, string>>(() => ({ ...memory.sel }));
  const resets = usersReset.use();
  useEffect(() => void (resets && setSelIds(fromTheAccount)), [resets]);
  // A folder opening or closing, for the moment it takes (the PS3's slide between the column and the strip).
  const [motion, setMotion] = useState<"open" | "close" | null>(null);
  useEffect(() => {
    if (!motion) return;
    const t = setTimeout(() => setMotion(null), FOLDER_MS + FOLDER_IN_DELAY_MS);
    return () => clearTimeout(t);
  }, [motion]);
  const [stack, setStack] = useState<Level[]>(() => {
    const c = cats.find((x) => x.id === memory.cat);
    const out: Level[] = [];
    let items = c?.items ?? [];
    for (const id of c ? memory.open : []) {
      const folder = items.find((it) => it.id === id);
      if (!folder?.children) break;
      out.push(openLevel(memory, c!.id, out, folder));
      items = out[out.length - 1].items;
    }
    return out;
  });
  const [confirm, setConfirm] = useState<{ item: Item; yes: boolean; game?: Game } | null>(null); // (game: shown beside the question)
  // The side panel: a game's options (△ on a game) or a setting's choices.
  // sub: the selection in an option's ▸ submenu, while it's open (Theme > a theme > Apply, Delete, Information).
  // column: which folders the Game column lists (△ on one of its folders).
  const [panel, setPanel] = useState<{ game?: Game; setting?: Item; actions?: PanelEntry[]; plain?: true; column?: true; from?: Item; back?: Item; sel: number; sub?: number } | null>(
    null,
  );
  // A PS3 information screen (System Information): the XMB gives way to it; ✕ or ○ goes back.
  const [screen, setScreen] = useState<{
    remove?: number; // a game being deleted
    title: string;
    icon: IconName;
    lines: [string, string][];
    download?: number;
    art?: string[];
    install?: true;
  } | null>(null);
  const [info, setInfo] = useState<{ title: string; lines: [string, string][] } | null>(null); // Information
  const [musicInfo, setMusicInfo] = useState<MusicInfo | null>(null); // (△ > Information on a song or music folder)
  const [picking, setPicking] = useState<{ path: string; label: string }[] | null>(null); // (△ > Delete Multiple)
  const [setup, setSetup] = useState<Game | null>(null); // a game about to be installed: its warning, and where to
  const [tuning, setTuning] = useState<Game | null>(null); // a game whose settings are open (△ > Game Settings)
  const [updating, setUpdating] = useState(false); // System Update, in place of the XMB
  const [pluginUpdating, setPluginUpdating] = useState(false); // (Cross-Deck-Bar Update)
  const [controls, setControls] = useState<false | "bar" | "song">(false); // (the music's small control panel: from where)
  const [updateGoing, setUpdateGoing] = useState(false); // (one's being downloaded in it)
  const [viewing, setViewing] = useState(false); // the selected screenshot, full screen
  const [chatting, setChatting] = useState<number | null>(takeWantedChat); // the friend whose messages are shown (their account); from a message's banner, on it from the start
  // (opened over a game straight on a message, from its banner: leaving it goes back to the game, not to the XMB)
  const straightIn = useRef(!!inGame && chatting !== null);
  const attached = useRef<Attachment>(); // (a screenshot or video to be sent to them)
  useEffect(
    () =>
      onShowChat((account, file) => {
        if (!onScreen(rootRef.current)) return false;
        setCard(null);
        setViewing(false);
        attached.current = file;
        setChatting(account);
        return true;
      }),
    [],
  );
  const [adding, setAdding] = useState(false); // Add Friend
  const [comparing, setComparing] = useState<{ me: Friend; friend?: Friend; game?: { appid: number; name: string } } | null>(null); // Compare Trophies, over a friend's card or Trophy Collection
  useEffect(
    () =>
      onCompareWithFriends((appid, name) => {
        const me = loadMe();
        if (me) setComparing({ me, game: { appid, name } });
        else playSound("error");
      }),
    [],
  );
  const [renaming, setRenaming] = useState<Collection | "new" | null>(null); // a collection being named: renamed (△ > Rename), or a new one
  useEffect(() => onNewCollection(() => onScreen(rootRef.current) && setRenaming("new")), []);
  const [calling, setCalling] = useState<false | "steam" | "discord">(false); // Party Chat's call screens
  useEffect(
    () =>
      onShowParty((which) => {
        if (!onScreen(rootRef.current)) return false;
        setCalling(which);
        return true;
      }),
    [],
  );
  const installAsk = useInstallAsk(); // (Decky asking to install Cross-Deck-Bar: over everything)
  const pairing = usePairing(); // (Steam's Remote Play PIN: over everything, a game starting too)
  const [choosing, setChoosing] = useState<Game | null>(null); // (here and on a PC: asked which to start)
  useEffect(
    () =>
      onShowAddFriend(() => {
        if (!onScreen(rootRef.current)) return false;
        setAdding(true);
        return true;
      }),
    [],
  );
  // A video file playing over everything.
  const [playing, setPlaying] = useState<{ url: string; label: string; cut?: Cut } | null>(null);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => (playing ? () => URL.revokeObjectURL(playing.url) : undefined), [playing?.url]);
  const [backTo] = useState(() => (!inGame && backToStore() ? storePlace() : null)); // the Store as it was left, back from a page it opened
  const [cartOpen, setCartOpen] = useState(!!backTo?.cart); // the shopping cart
  const [storeOpen, setStoreOpen] = useState(!!backTo && !backTo.cart?.alone); // the Store
  const openCart = () => {
    keepStorePlace({ ...storePlace(), cart: { alone: !storeOpen, games: [] } });
    setCartOpen(true);
  };
  const closeCart = () => {
    setCartOpen(false);
    if (storeOpen) keepStorePlace({ ...storePlace(), cart: null });
    else closedStore();
  };
  // From a game's page in the Store: to that game in its column.
  const showGame = (appid: number) => {
    const find = (columns: Category[]) => {
      const c = columns.findIndex((x) => (GAME_COLUMNS as readonly string[]).includes(x.id) && x.items.some((it) => it.id === `${x.id}:${appid}`));
      return c < 0 ? null : { columns, c, id: columns[c].id };
    };
    if (!find(cats) && !find(build(getSettings()))) return null; // (one only just got may not be listed yet)
    return () => {
      const at = find(build(getSettings())); // (as they are by then)
      if (!at) return playSound("error");
      setCats(at.columns);
      setMotion(null);
      setStack([]);
      setSelIds((ids) => ({ ...ids, [at.id]: `${at.id}:${appid}` }));
      setCatIdx(at.c);
      leaveStore();
    };
  };
  const leaveStore = () => {
    closedStore();
    setCartOpen(false);
    setStoreOpen(false);
    setInNews(false);
  };
  // The Steam button in the Store: out of it, to the XMB's Game column. (Not while something's being paid for: Steam's menu then.)
  const inStore = cartOpen || storeOpen;
  useEffect(() => {
    if (!inStore) return;
    return takeHomePress(() => {
      if (isBuying()) return false;
      playSound("back");
      setMotion(null);
      setStack([]);
      setCatIdx((was) => {
        const game = cats.findIndex((c) => c.id === "game");
        return game < 0 ? was : game;
      });
      leaveStore();
      return true;
    });
  }, [inStore, cats]);
  useCart(); // (how many are in it, in the Steam Network column)
  useEffect(() => void (cartOpen || storeOpen || forgetStorePage()), [cartOpen, storeOpen]);
  const [inNews, setInNews] = useState(!!backTo?.direct); // What's New's tiles brought up
  // A trending game, or (with none) the sale banner's Special Offers, in the XMB's Store: back from it is back here.
  const newsStore = async (appid?: number) => {
    // (read while What's New steps out of the way)
    const [item] = await Promise.all([appid === undefined ? null : readGame(String(appid)), new Promise((done) => setTimeout(done, WARP_MS))]);
    if (appid !== undefined && !item) return (playSound("error"), false);
    closedStore();
    keepStorePlace(item ? { ...storePlace(), games: [item], direct: "game" } : { ...storePlace(), list: "offers", direct: "list" });
    setStoreOpen(true);
    return true;
  };
  // A profile open (✕ on you, atop the friends, or on a friend); pick: your colour selected while choosing one (◀ opens the colours).
  const [card, setCard] = useState<{ pick?: number; page?: number; btn?: number } | null>(null); // (page: L1 R1; btn: the button under it)

  // Open folders are rebuilt when what they show changes, keeping the selection on the same item: in Settings, themes
  // (installed, switched, files found) and system settings; in Soundtracks, track lists loaded and playback; in Screenshots,
  // the screenshots; in Steam Network, a game's trophies (read as its folder in Trophy Collection opens). Only the column
  // the folders are open in is looked at (Trophy Collection's games aren't read again as a network scan goes on).
  const themesVer = useThemes();
  const wallpapersVer = useWallpapers();
  const soundtracksVer = useSoundtracks();
  const trophiesVer = useTrophyLists();
  const downloadsVer = useDownloads();
  const inboxVer = useInbox();
  const collectionsVer = collectionsChanged.use(); // (one renamed or deleted from △)
  useEffect(() => void (collectionsVer && setCats(build(getSettings()))), [collectionsVer]);
  const openIn = cats[Math.min(catIdx, cats.length - 1)].id;
  const folderVer: Record<string, unknown> = {
    game: `${collectionsVer}|${s.shownCollections.join()}|${JSON.stringify(s.gameFolderViews)}`, // (Collection Settings, and a collection sorted in the Collections folder)
    settings: `${themesVer}|${wallpapersVer}|${systemVer}|${s.customTheme}|${s.wallpaper}|${s.videoFolders.join()}|${s.musicFolders.join()}`,
    music: `${soundtracksVer}|${playerVer}|${songsVer}|${s.musicSort}|${s.musicGroup}`,
    photo: `${shotsVer}|${savedVer}`,
    friends: `${inboxVer}|${callsVer}`,
    video: `${videosVer}|${s.videoGroup}`,
    network: `${downloadsVer}`,
    steamnetwork: `${trophiesVer}|${s.trophySort}|${s.trophyGroups}|${s.trophyShowHidden}|${s.trophyHidden.join()}`, // (and a game's trophies sorted or grouped again, or games hidden)
  };
  useEffect(() => {
    setStack((st) =>
      st.map((l) => {
        const items = l.folder.children!();
        const at = items.findIndex((it) => it.id === l.items[l.sel]?.id);
        return { ...l, items, sel: at >= 0 ? at : Math.min(l.sel, Math.max(0, items.length - 1)) };
      }),
    );
  }, [openIn, folderVer[openIn], uninstalls, s.gameSort]);
  // An open setting's choices too (Theme, after one's installed or deleted).
  useEffect(() => {
    setPanel((p) => {
      if (!p?.setting) return p;
      const fresh = (stack.length ? stack[stack.length - 1].folder.children!() : cat.items).find((it) => it.id === p.setting!.id);
      return fresh ? { ...p, setting: fresh } : p;
    });
  }, [themesVer]);

  const cat = cats[Math.min(catIdx, cats.length - 1)];
  // (Spotify is asked how it is as Music is come to; its sign-in screen shows till you're in or back out)
  useEffect(() => void (cat.id === "music" && (void refreshSpotify(), void refreshApple())), [cat.id]);
  const appleIn = appleSignInShown();
  const signingIn = signInShown() || appleIn;
  // Friends come and go and start or stop games: refresh while the Friends column is open (and on screen).
  const refreshFriends = () => rebuild("friends", friendsCategory);
  useEffect(() => {
    if (cat.id !== "friends") return;
    void refreshDiscordFriends();
    const id = setInterval(() => {
      if (!onScreen(rootRef.current)) return;
      inboxChanged();
      void refreshDiscordFriends();
    }, FRIENDS_REFRESH_MS);
    return () => clearInterval(id);
  }, [cat.id]);
  // (and at once as you set your status)
  const statusVer = useMyStatus();
  useEffect(() => void (statusVer && refreshFriends()), [statusVer]);
  // (and as a notification is answered, or the column is come to)
  useEffect(() => void (cat.id === "friends" && refreshFriends()), [inboxVer, callsVer, discordVer, s.friendSort, s.friendOrder, s.discordOrder, cat.id]);
  // (and whether the game can be played together, and who you're on a call with, for △ on them)
  useEffect(() => void (cat.id === "friends" && canPlayTogether()), [cat.id]);
  useEffect(() => (cat.id === "friends" ? watchCalls() : undefined), [cat.id]);
  const picked = cat.items.findIndex((it) => it.id === (carry ? `${carry.to}:${carry.item.game!.appid}` : selIds[cat.id]));
  // (nothing picked yet, or what was is gone: the first; in the Game column the one under Search, and in Music's,
  // Spotify rather than the song playing above it, where □ would stop it)
  const rootSel = picked >= 0 ? picked : cat.id === "users" ? Math.max(0, cat.items.findIndex((it) => it.mine)) : (cat.items[0]?.search || cat.items[0]?.playing) && cat.items.length > 1 ? 1 : 0;
  const level = stack[stack.length - 1];
  const items = level ? level.items : cat.items;
  // A folder of screenshots shows them as the PS3's grid of pictures, three to a row.
  const grid = !!level && items.length > 0 && items.every((it) => it.picture);
  const sel = level ? level.sel : rootSel;
  // Search: its text box is the row over what's found; selected (as it opens), ✕ brings Steam's keyboard up.
  const searching = !!level?.folder.search;
  const [atBox, setAtBox] = useState(true);
  const onBox = searching && (atBox || !items.length);
  const current: Item | undefined = onBox ? undefined : items[sel];
  const placeRef = useRef<string>();
  placeRef.current = current?.id;
  useEffect(() => onPlace(() => (onScreen(rootRef.current) ? placeRef.current : undefined)), []);
  // △ on a folder in the Game column (All Games and those listed after it) chooses which folders it lists.
  const columnMenu = cat.id === "game" && !level && !!current?.children && !current.search && !current.game; // (a game with windows to list is still a game)
  const collectionMenu = level?.folder.id === "collections" && !!current?.folderView; // (a collection's own Sort By and Group Content)
  // Search: its text box's words, typed on Steam's keyboard (put away with ○, to go through what's found).
  const [words, setWords] = useState(() => ({ text: searchQuery(), at: [...searchQuery()].length }));
  const wordsNow = useRef(words); // (keys can come quicker than it's drawn)
  const [typing, setTyping] = useState(false);
  const hideKeys = useRef<(() => void) | null>(null);
  const stopTyping = () => {
    hideKeys.current?.();
    hideKeys.current = null;
    setTyping(false);
    setAtBox(false); // (to what's found, if anything is)
  };
  const listAgain = () => setStack((st) => st.map((l) => (l.folder.search ? { ...l, items: l.folder.children!(), sel: 0 } : l)));
  const typed = (key: string) => {
    wordsNow.current = typeInto(wordsNow.current, key, SEARCH_LONGEST);
    setWords(wordsNow.current);
    if (wordsNow.current.text === searchQuery()) return; // (only the cursor moved)
    setSearchQuery(wordsNow.current.text);
    listAgain();
  };
  const startTyping = () => {
    if (hideKeys.current) return;
    hideKeys.current = openKeyboard({
      typed,
      enter: stopTyping,
      enterLabel: "Done",
      closed: () => {
        hideKeys.current = null;
        setTyping(false);
        setAtBox(false);
      },
    });
    setAtBox(true);
    setTyping(true); // (without Steam's keyboard, a plugged-in one still types)
  };
  useEffect(() => () => hideKeys.current?.(), []);
  useEffect(() => void (!searching && stopTyping()), [searching]);
  // A folder that does something while it's open (Register New Device: searches for devices) starts as it opens, and
  // stops as it's left (backed out of, or another opened inside it).
  const openFolder = level?.folder;
  useEffect(() => openFolder?.whileOpen?.(), [openFolder?.id]);
  // Trophy Collection: as the selection moves, its games' progress waits till it settles, then the nearest are asked first.
  useEffect(() => {
    if (openFolder?.id !== "achievements") return;
    const near: number[] = [];
    for (let k = 0; k <= AHEAD; k++)
      for (const i of k ? [level.sel + k, level.sel - k] : [level.sel]) {
        const appid = level.items[i]?.trophies;
        if (appid !== undefined) near.push(appid);
      }
    achievementsScrolled(near);
  }, [level?.sel, openFolder?.id]);
  // In a folder gone through by letter (L1 R1), those a press away are got ready too, once it's been stayed on.
  useEffect(() => {
    if (!level?.folder.byLetter) return;
    const t = setTimeout(() => {
      for (const by of [-1, 1] as const) {
        const to = letterFrom(level.items, level.sel, by);
        for (let i = to + 5; i >= to - 3; i--) readyPicture(level.items[i]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [level?.sel, level?.items]);
  // Your level and latest trophies, read again as you're selected.
  const meId = current?.me ? current.friend?.steamid : undefined;
  useEffect(() => void (meId && refreshProfile(meId)), [meId]);
  // A friend's, once they've stayed selected a moment (not each passed on the way down the list), so it's ready to
  // open; at once if their card is opened first.
  const friendId = current?.friend && !current.me && !current.friend.discord ? current.friend.steamid : undefined;
  useEffect(() => {
    if (!friendId) return;
    const t = setTimeout(() => refreshFriendProfile(friendId), card ? 0 : 500);
    return () => clearTimeout(t);
  }, [friendId, !!card]);
  // (the levels of those around you in the list asked for ahead, so the selected card has its own at once)
  useEffect(() => {
    if (!current?.friend || !level) return;
    for (const it of level.items.slice(Math.max(0, level.sel - 6), level.sel + 9)) if (it.friend && !it.me && !it.friend.discord) friendMiniProfile(it.friend.steamid);
  }, [level?.sel, level?.items]);
  // Level progress and trophies by tier, for the profile that's open (read again once they're old: cardStats.ts).
  const cardOf = card ? current?.friend?.steamid : undefined;
  useEffect(() => void (cardOf && refreshCardStats(cardOf)), [cardOf]);
  // (a profile closed if its friend is gone from the list under it: Steam's friends not read, say)
  const cardId = current?.friend?.steamid;
  useEffect(() => void (card && !cardId && setCard(null)), [card, cardId]);

  useEffect(() => {
    memory.cat = cat.id;
    memory.sel = selIds;
  }, [cat.id, selIds]);
  useEffect(() => {
    memory.open = stack.map((l) => l.folder.id);
    stack.forEach((l, i) => {
      const id = l.items[l.sel]?.id;
      if (id) memory.folderSel[folderKey(cat.id, memory.open.slice(0, i + 1))] = id;
    });
  }, [stack]);

  const setSel = (i: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, i));
    if (clamped === sel) return false;
    if (level) setStack([...stack.slice(0, -1), { ...level, sel: clamped }]);
    else setSelIds({ ...selIds, [cat.id]: items[clamped].id });
    return true;
  };

  const arrivals = arrival.use(); // (a game quit: arrival.ts)
  // game background (PIC1)
  const [bgGame, setBgGame] = useState<Item | undefined>();
  const [bgLoaded, setBgLoaded] = useState<string | null>(null);
  useEffect(() => {
    setBgGame(undefined);
    setBgLoaded(null); // (or the wave would go before the picture, shown again, has faded back in)
    const wait = inGame ? 0 : artWait(current?.game?.appid); // (longer for a game just quit)
    if (!current?.game || !s.backgrounds || inGame) return;
    const t = setTimeout(() => setBgGame(current), Math.max(BG_DELAY_MS, wait));
    return () => clearTimeout(t);
  }, [current?.game?.appid ?? current?.id, s.backgrounds, arrivals]); // (by the game: carried from column to column it's the same one)

  // game music (ThemeDeck tracks)
  const hoverAppid = inGame ? null : (current?.game?.appid ?? null); // (not over a game's own)
  useEffect(() => musicFocus(hoverAppid), [hoverAppid, s.music]);
  useEffect(() => () => musicLeave(), []);

  // Move Category: the game's lifted from the list and taken along the columns with ◀ ▶, put down with ✕, or back with ○.
  const pickUp = (item: Item) => {
    const from = columnOf(item.game!.appid);
    setCarry({ item, from, to: from, x: inFolder ? F_COL_X : COL_X, was: { catIdx, stack } });
    setMotion(null);
    setStack([]);
    setCatIdx(cats.findIndex((c) => c.id === from));
  };
  const carryTo = (by: 1 | -1) => {
    if (!carry || carry.landing) return;
    const to = GAME_COLUMNS[GAME_COLUMNS.indexOf(carry.to) + by];
    if (!to) return;
    setCarry({ ...carry, to });
    setCatIdx(cats.findIndex((c) => c.id === to));
    playSound("category");
  };
  const putDown = (keep: boolean) => {
    if (!carry || carry.landing) return;
    const { item, from, to, was } = carry;
    playSound(keep ? "open" : "back");
    if (!keep || to === from) {
      // (back to where it was, the folder it was in open again)
      setCarry(null);
      setStack(was.stack);
      setCatIdx(was.catIdx);
      return;
    }
    const appid = item.game!.appid;
    updateSettings({ movedGames: movedAs(s.movedGames, appid, to) });
    setSelIds({ ...selIds, [to]: `${to}:${appid}` });
    setCarry({ ...carry, landing: true });
  };
  useEffect(() => {
    if (!carry?.landing) return;
    const { item, to } = carry;
    const t = setTimeout(() => {
      setCarry(null);
      // (back among the games, but only listed with all of them, not being installed: there, then)
      const game = to === "game" && build(getSettings()).find((c) => c.id === to);
      if (!game || game.items.some((it) => it.id === `${to}:${item.game!.appid}`)) return;
      const all = game.items.find((it) => it.id === "all");
      if (!all) return;
      memory.folderSel[folderKey(to, ["all"])] = `all:${item.game!.appid}`;
      setMotion("open");
      setStack([openLevel(memory, to, [], all)]);
    }, LAND_MS);
    return () => clearTimeout(t);
  }, [carry?.landing]);

  // actions
  const activate = (it: Item | undefined) => {
    if (!it) return;
    // (the now-playing icon comes in above: what you were on stays selected)
    if (cat.id === "music" && !level) setSelIds((ids) => ({ ...ids, music: it.id }));
    if (it.playing) {
      playSound("open");
      return setControls("bar");
    }
    if (it.friend && !it.notice && !it.friend.discord) {
      // (your profile, or a friend's)
      playSound("open");
      setCard({});
    } else if (it.opens) {
      playSound("open");
      if (it.opens === "update") setUpdating(true);
      else if (it.opens === "plugin") setPluginUpdating(true);
      else if (it.opens === "cart") openCart();
      else if (it.opens === "news") setInNews(true);
      else if (it.opens === "tv") tvShow({ at: "boxes", box: 0, svc: 0 });
      else setStoreOpen(true);
    } else if (it.video) {
      playSound("open");
      const win = rootRef.current!.ownerDocument.defaultView!;
      videoUrl(it.video, win, rootRef.current!)
        .then((url) => setPlaying({ url, label: it.label }))
        .catch((e) => {
          console.warn("[DeckyXMB] video", e);
          setInfo({ title: it.label, lines: [["", "This video couldn't be opened."]] });
        });
    } else if (it.picture) {
      playSound("open");
      setViewing(true);
    } else if (it.screen) {
      playSound("open");
      const { title, icon, lines, pending, download, art } = it.screen;
      setScreen({ title, icon, lines: pending?.() ?? [], download, art });
      void lines().then((l) => setScreen((sc) => (sc?.title === title ? { ...sc, lines: l } : sc)));
    } else if (it.children) {
      playSound("open");
      setMotion("open");
      if (it.search) {
        newSearch();
        wordsNow.current = { text: "", at: 0 };
        setWords(wordsNow.current);
        setAtBox(true);
      }
      it.onEnter?.();
      setStack([...stack, openLevel(memory, cat.id, stack, it, true)]);
    } else if (it.game) {
      const g = it.game;
      if (searching) {
        // (one found: its options, to play or install it)
        playSound("open");
        setPanel({ game: g, sel: gameSel });
      } else if (s.gameConfirm === "launch" && !g.streamed && gameNeeds(g) && !isRunning(g)) {
        playSound("open");
        getReady(g);
      } else if (s.gameConfirm === "launch" && g.installed && g.streamable && !g.streamed && !isRunning(g)) {
        playSound("open");
        setChoosing(g);
      } else if ((s.gameConfirm === "launch" && g.installed) || (inGame && isRunning(g))) {
        playSound("launch");
        startGame(g);
      } else if (s.gameConfirm === "page") {
        playSound("open");
        openGamePage(g);
      } else {
        playSound("open");
        setPanel({ game: g, sel: gameSel });
      }
    } else if (it.panel) {
      playSound("open");
      setPanel({ from: it, back: panel?.setting, plain: true, sel: 0 });
    } else if (it.actions) {
      playSound("open");
      const actions = it.actions();
      setPanel({ actions, sel: Math.max(0, actions.findIndex((a) => a.checked && !a.tick)) }); // (on the current one, of a choice)
    } else if (it.choices) {
      playSound("open");
      if (it.id === "th-theme") void refreshWallpapers(); // (any downloaded since)
      const at = it.choices.options.findIndex((o) => o.value === it.choices!.current());
      setPanel({ setting: it, sel: Math.max(0, at) + (it.choices.head ? 1 : 0) + (it.choices.above?.() ? 1 : 0) });
    } else if (it.confirm) {
      playSound("dialog");
      // (The PS3's full-screen question starts on Yes; the small dialog on No.)
      setConfirm({ item: it, yes: !!it.confirmScreen && !it.confirmNo });
    } else if (it.run) {
      if (!it.ownSound) playSound("open");
      it.run();
      // (Spotify's and Apple Music's songs only if asked for in Music Settings; the panel is still on the icon)
      if (it.player && (getSettings().musicAppControls || !/^(spotify|apple):/.test(it.trackPath ?? ""))) setControls("song");
    } else {
      playSound("error");
    }
  };

  // Install: what Steam's pop-up would ask, asked here (InstallSetup); then its progress, as the PS3 showed a download's.
  const install = (g: Game) => setSetup(g);
  const showInstalling = (g: Game) => {
    setSetup(null);
    setScreen({ title: g.name, icon: "downloads", lines: [], download: g.appid, art: g.icon, install: true });
  };
  // A game that has to be updated first (or has a download paused, or going): started, and its progress shown the same way.
  const getReady = (g: Game) => {
    if (gameNeeds(g) !== "downloading") resumeDownload(g.appid);
    setScreen({ title: g.name, icon: "downloads", lines: [], download: g.appid, art: g.icon, install: true });
  };
  const deleteOver = useRef(false); // (a game's being deleted: ○ waits till it's done)
  const deleteGame = (g: Game) => {
    deleteOver.current = false;
    setScreen({ title: g.name, icon: "info", lines: [], remove: g.appid, art: g.icon });
  };
  // (a download shown, read each second meanwhile: as Download Management does while it's open)
  useEffect(() => (screen?.download ? watchDownloads() : undefined), [screen?.download]);

  const nativeMenu = (g: Game, e?: any) =>
    openNativeGameMenu(g.appid, g.overview, e?.currentTarget ?? rootRef.current ?? undefined, rootRef.current?.ownerDocument?.defaultView);

  // A friend's game to be joined that isn't installed: offered here, as Install does, in place of Steam's pop-up.
  const offerJoinInstall = useRef<(g: Game) => boolean>(() => false);
  offerJoinInstall.current = (g) => {
    if (!onScreen(rootRef.current) || launching) return false;
    setPanel(null);
    setCard(null);
    setViewing(false);
    setAdding(false);
    setComparing(null);
    setCalling(false);
    setTuning(null);
    if (chatting !== null) {
      setChatting(null);
      inboxChanged();
    }
    if (progressOf(g.appid)) showInstalling(g);
    else {
      setScreen(null);
      install(g);
    }
    return true;
  };
  useEffect(() => setJoinInstaller((g) => offerJoinInstall.current(g)), []);

  // Sort By and Group Content: the Game column's (and its groups'). □ goes to the next group, a label saying which.
  const sortable = cat.id === "game" && (!level || level.folder.id.startsWith("grp:"));
  const gameSel = sortable ? 4 : 2; // (a game's options open on the first below those listed apart: Play)
  const [banner, setBanner] = useState<{ n: number; label: string; icon: IconName; options?: boolean } | null>(null);
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), BANNER_MS);
    return () => clearTimeout(t);
  }, [banner]);
  const chooseGroup = (group: Settings["gameGroup"]) => {
    updateSettings({ gameGroup: group });
    const next = build(getSettings());
    const items = next.find((c) => c.id === "game")!.items;
    // (you stay where you were, All Games say: only if what you were on is gone, to the first there is)
    const was = stack.length ? stack[0].folder.id : current?.id;
    const first = items.find((it) => it.folderArt) ?? items.find((it) => it.game);
    const to = items.some((it) => it.id === was) ? was : first?.id;
    setStack([]);
    setCats(next);
    if (to) setSelIds((ids) => ({ ...ids, game: to }));
    showBanner(GAME_GROUPS.find(([id]) => id === group)![1], "game", true);
  };
  const chooseFriendSort = () => {
    const at = FRIEND_SORTS.findIndex(([id]) => id === s.friendSort);
    const [id, label, icon] = FRIEND_SORTS[(at + 1) % FRIEND_SORTS.length];
    updateSettings({ friendSort: id });
    const column = friendsCategory();
    const first = column.items.find((it) => it.friend && !it.me);
    const to = column.items.some((it) => it.id === current?.id) ? current?.id : first?.id;
    setCats((all) => all.map((c) => (c.id === "friends" ? column : c)));
    if (to) setSelIds((ids) => ({ ...ids, friends: to }));
    showBanner(label, icon, true);
  };
  const showBanner = (label: string, icon: IconName, options?: boolean) => setBanner((b) => ({ n: (b?.n ?? 0) + 1, label, icon, options }));
  // Group Content in the Screenshots column: which screenshots it lists (all, only here, uploaded), from the top.
  const chooseShotView = (view: Settings["shotView"]) => {
    updateSettings({ shotView: view });
    setStack([]);
    const next = screenshotsCategory();
    setCats((all) => all.map((c) => (c.id === next.id ? next : c)));
    setSelIds((ids) => ({ ...ids, photo: next.items[0].id }));
    showBanner(SHOT_VIEWS.find(([id]) => id === view)![1], "photo", true);
  };
  const nextShotView = () => chooseShotView(SHOT_VIEWS[(SHOT_VIEWS.findIndex(([id]) => id === s.shotView) + 1) % SHOT_VIEWS.length][0]);
  const shotRows = (): PanelEntry[] => [
    {
      id: "group",
      label: "Group Content",
      icon: "setting",
      zoom: true,
      square: true,
      more: SHOT_VIEWS.map(([id, label]) => ({ id, label, checked: s.shotView === id, run: () => chooseShotView(id) })),
      run: () => {},
    },
  ];
  // △ on the Screenshots column's folders (and on "No screenshots", so an empty view can be left).
  const shotMenu = cat.id === "photo" && !level;
  // △ on a screenshot: View, Share ▸ and Delete. What Steam does is left to its own boxes.
  const shotOptions = (shot: Shot): PanelEntry[] => {
    const win = rootRef.current!.ownerDocument.defaultView!;
    const failed = (what: string) => (e: unknown) => {
      console.warn(`[DeckyXMB] ${what}`, e);
      showBanner(what, "photo");
    };
    // (a choice of Share's: done, then said on the band if there's something to say)
    const share = (id: string, label: string, what: string, run: () => unknown): SubOption => ({
      id,
      label,
      run: () => void new Promise((done) => done(run())).catch(failed(what)),
    });
    const here = !shot.cloud;
    return [
      { id: "view", label: "View", icon: "setting", select: true, run: () => {} },
      {
        id: "share",
        label: "Share...",
        icon: "setting",
        more: [
          ...(here && !shot.uploaded ? [share("steam", "Share on Steam", "Couldn't share it on Steam", () => shareOnSteam(shot))] : []),
          share("copy", "Copy to Clipboard", "Couldn't copy the screenshot", async () => {
            await copyToClipboard(shot);
            await copyMedia({ kind: "picture", url: shot.url, appid: shot.appid }, win);
            showBanner("Copied to clipboard", "photo");
          }),
          share("save", "Save Image", "Couldn't save the image", async () => {
            if (await saveImage(shot)) showBanner("Image saved", "photo");
          }),
          ...(here ? [share("phone", "Send to Phone", "Couldn't send it to your phone", () => sendToPhone(shot))] : []),
          share("chat", "Share to Chat", "Couldn't send it to the chat", () => shareToChat(shot, win, rootRef.current!, failed("Couldn't send it to the chat"))),
        ],
        run: () => {},
      },
      {
        id: "delete",
        label: "Delete",
        icon: "setting",
        confirm: shot.cloud
          ? "This screenshot is only on your Steam profile. Do you want to delete it from there?"
          : shot.uploaded
            ? "Do you want to delete this screenshot? The copy on your Steam profile will be kept."
            : "Do you want to delete this screenshot?",
        confirmScreen: true,
        confirmNo: true,
        run: () => void deleteScreenshot(shot).catch(failed("Couldn't delete the screenshot")),
      },
    ];
  };
  // Group Content in the Video column: all its videos, or folders by album or by game.
  const chooseVideoGroup = (group: Settings["videoGroup"]) => {
    updateSettings({ videoGroup: group });
    const next = build(getSettings());
    setStack([]);
    setCats(next);
    const first = next.find((c) => c.id === "video")!.items[0];
    if (first) setSelIds((ids) => ({ ...ids, video: first.id }));
    showBanner(VIDEO_GROUPS.find(([id]) => id === group)![1], "video", true);
  };
  const nextVideoGroup = () => chooseVideoGroup(VIDEO_GROUPS[(VIDEO_GROUPS.findIndex(([id]) => id === s.videoGroup) + 1) % VIDEO_GROUPS.length][0]);
  const videoRows = (head: boolean): PanelEntry[] => [
    {
      id: "group",
      label: "Group Content",
      icon: "setting",
      head: head || undefined,
      zoom: true,
      square: true,
      more: VIDEO_GROUPS.map(([id, label]) => ({ id, label, checked: s.videoGroup === id, run: () => chooseVideoGroup(id) })),
      run: () => {},
    },
  ];
  // △ on a video: View, Share ▸ and Delete (under Group Content, on the column itself).
  const videoOptions = (v: Video, name: string): PanelEntry[] => {
    const win = rootRef.current!.ownerDocument.defaultView!;
    const failed = (what: string) => (e: unknown) => {
      console.warn(`[DeckyXMB] ${what}`, e);
      showBanner(what, "video");
    };
    const share = (id: string, label: string, what: string, run: () => unknown, disabled?: boolean): SubOption => ({
      id,
      label,
      disabled,
      run: () => void new Promise((done) => done(run())).catch(failed(what)),
    });
    const secs = v.clip ? Math.round(v.clip.ms / 1000) : 0;
    const long = secs > CLIP_LIMIT_S;
    const length = `${Math.floor(secs / 60)} min ${secs % 60} sec`;
    const chat = share("chat", "Share to Chat", "Couldn't send it to the chat", () => shareVideoToChat(v, name, win, rootRef.current!, failed("Couldn't send it to the chat")), long);
    const phone = share("phone", "Send to Phone", "Couldn't send it to your phone", () => (v.clip ? sendClipToPhone(v, name, win) : sendFileToPhone(v, win, rootRef.current!)), long);
    return [
      ...(level ? [] : videoRows(true)),
      { id: "view", label: "View", icon: "setting", select: true, run: () => {} },
      {
        // Steam's own page for a recording (its trimming is there); a file is cut here.
        id: "edit",
        label: "Edit",
        icon: "setting",
        run: () => {
          if (v.clip) return openClip(v.clip.id);
          videoUrl(v.file!.path, win, rootRef.current!)
            .then((url) => setPlaying({ url, label: name, cut: { path: v.file!.path } }))
            .catch(failed("Couldn't open the video"));
        },
      },
      {
        id: "share",
        label: "Share...",
        icon: "setting",
        moreNote: long ? `Some options are not available for clips over ${CLIP_LIMIT_S} seconds. This clip is ${length} long.` : undefined,
        more: v.clip
          ? [
              share("device", "Send to Other Device", "Couldn't send it to the other device", () => sendToOtherDevice(v, name)),
              phone,
              share("link", "Create QR Link", "Couldn't make the link", () => createClipLink(v, name, win), long),
              chat,
            ]
          : [phone, chat],
        run: () => {},
      },
      {
        id: "delete",
        label: "Delete",
        icon: "setting",
        confirm: "Do you want to delete this video?",
        confirmScreen: true,
        confirmNo: true,
        run: () => void deleteVideo(v).catch(failed("Couldn't delete the video")),
      },
    ];
  };
  const gameRows = (head: boolean): PanelEntry[] => [
    {
      id: "sort",
      label: "Sort By",
      icon: "setting",
      head: head || undefined,
      zoom: true,
      more: GAME_SORTS.map(([id, label]) => ({ id, label, checked: s.gameSort === id, run: () => updateSettings({ gameSort: id }) })),
      run: () => {},
    },
    {
      id: "group",
      label: "Group Content",
      icon: "setting",
      head: head || undefined,
      zoom: true,
      square: true,
      more: GAME_GROUPS.map(([id, label]) => ({ id, label, checked: s.gameGroup === id, run: () => chooseGroup(id) })),
      run: () => {},
    },
  ];

  // △ on All Games, Favorites and the like: how what's in that one is sorted and grouped, above the folders listed.
  const folderRows = (id: string | undefined): PanelEntry[] => {
    if (!id) return [];
    const view = folderView(id);
    const choose = (change: Partial<typeof view>) => updateSettings({ gameFolderViews: { ...getSettings().gameFolderViews, [id]: { ...view, ...change } } });
    return [
      { id: "sort", label: "Sort By", icon: "setting", head: true, zoom: true, more: GAME_SORTS.map(([sort, label]) => ({ id: sort, label, checked: view.sort === sort, run: () => choose({ sort }) })), run: () => {} },
      { id: "group", label: "Group Content", icon: "setting", head: true, zoom: true, square: !!current?.collection, more: GAME_GROUPS.map(([group, label]) => ({ id: group, label, checked: view.group === group, run: () => choose({ group }) })), run: () => {} },
    ];
  };

  // □ on a collection's folder: its own grouping stepped through (the column's would leave By Album, and the folder with it).
  const nextFolderGroup = (id: string) => {
    const view = folderView(id);
    const [group, label] = GAME_GROUPS[(GAME_GROUPS.findIndex(([g]) => g === view.group) + 1) % GAME_GROUPS.length];
    updateSettings({ gameFolderViews: { ...getSettings().gameFolderViews, [id]: { ...view, group } } });
    showBanner(label, "game");
  };
  // △ on a music folder: how what's in it is sorted and grouped above, then Information, and for one on disk Rename and Delete.
  const musicFailed = (what: string) => (e: unknown) => {
    console.warn(`[DeckyXMB] ${what}`, e);
    showBanner(what, "music");
  };
  /** Stops the player if what it's playing is about to be moved or deleted. */
  const stopIfPlaying = (path: string) => {
    const now = nowPlaying()?.path;
    if (now === path || now?.startsWith(`${path}/`)) stopPlayer();
  };
  // Grouped or sorted again: what you were on stays selected, or if it's gone (an album, now by artist) you stay at its
  // place in the column, rather than going back to the top.
  const chooseMusicView = (change: Partial<Pick<Settings, "musicSort" | "musicGroup">>) => {
    updateSettings(change);
    if (cat.id !== "music" || level || !current) return;
    const now = musicCategory().items;
    if (now.some((it) => it.id === current.id)) return;
    const own = Math.max(0, now.findIndex((it) => !it.playing && !it.spotify && !it.apple));
    const at = now[Math.max(own, Math.min(sel, now.length - 1))];
    if (at) setSelIds((ids) => ({ ...ids, music: at.id }));
  };
  const nextMusicGroup = () => {
    const [group, label] = MUSIC_GROUPS[(MUSIC_GROUPS.findIndex(([g]) => g === musicView().group) + 1) % MUSIC_GROUPS.length];
    chooseMusicView({ musicGroup: group });
    showBanner(label, "music");
  };
  const deleteEntry = (question: string, run: () => void): PanelEntry => ({ id: "delete", label: "Delete", icon: "quit", confirm: `${question} This can't be undone.\nAre you sure you want to continue?`, confirmScreen: true, confirmNo: true, run });
  const removeSongs = (paths: string[]) => {
    paths.forEach(stopIfPlaying);
    void deleteSongs(paths).catch(musicFailed("Couldn't delete"));
  };
  // (Sort By and Group Content are the whole column's)
  const viewRows = (): PanelEntry[] => {
    const view = musicView();
    return [
      { id: "sort", label: "Sort By", icon: "setting", head: true, zoom: true, more: MUSIC_SORTS.map(([sort, label]) => ({ id: sort, label, checked: view.sort === sort, run: () => chooseMusicView({ musicSort: sort }) })), run: () => {} },
      { id: "group", label: "Group Content", icon: "setting", head: true, zoom: true, square: true, more: MUSIC_GROUPS.map(([group, label]) => ({ id: group, label, checked: view.group === group, run: () => chooseMusicView({ musicGroup: group }) })), run: () => {} },
    ];
  };
  const musicRows = (item: Item): PanelEntry[] => {
    const { dir, songs, loose } = item.musicFolder!;
    const paths = songs?.map((s) => s.path) ?? [];
    return [
      ...viewRows(),
      ...(songs
        ? [
            {
              id: "play",
              label: "Play",
              icon: "play" as const,
              run: () => {
                playSong(songs.map((s) => ({ path: s.path, title: tagsOf(s.path)?.title || s.name, album: item.label })), 0);
                setControls("song");
              },
            },
            deleteEntry(`This will delete the songs in "${item.label}" from your Steam Deck.`, () => {
              if (!dir) return removeSongs(paths);
              stopIfPlaying(dir);
              void deleteMusicFolder(dir).catch(musicFailed("Couldn't delete it"));
            }),
          ]
        : []),
      {
        id: "information",
        label: "Information",
        icon: "info",
        run: () => setMusicInfo(songs ? { kind: "folder", label: item.label, songs, dir, loose } : { kind: "fixed", label: item.label, cover: item.folderCover, rows: [["Album", item.label], ["Soundtracks", item.sub?.split(" ")[0] ?? "-"]] }),
      },
    ];
  };
  // △ on a song: Delete Multiple above, then Play, Delete (your own: Steam's soundtracks are Steam's), Information.
  const songRows = (item: Item): PanelEntry[] => [
    ...(item.file ? [{ id: "many", label: "Delete Multiple", icon: "quit" as const, head: true, run: () => setPicking(items.filter((it) => it.file).map((it) => ({ path: it.file!, label: it.label }))) }] : []),
    { id: "play", label: "Play", icon: "play", select: true, run: () => {} },
    ...(item.file ? [deleteEntry(`This will delete "${item.label}" from your Steam Deck.`, () => removeSongs([item.file!]))] : []),
    {
      id: "information",
      label: "Information",
      icon: "info",
      run: () =>
        setMusicInfo(
          item.file
            ? { kind: "song", path: item.file, label: item.label }
            : { kind: "fixed", label: item.label, rows: [["Track", item.label], ["Length", item.description || "-"]] },
        ),
    },
  ];
  // △ on a collection set On, below Sort By and Group Content.
  const collectionRows = (c: Collection): PanelEntry[] => {
    const failed = (what: string) => (e?: unknown) => {
      console.warn(`[DeckyXMB] ${what}`, e);
      showBanner(what, "game");
    };
    const hide = () => updateSettings({ shownCollections: getSettings().shownCollections.filter((id) => id !== c.id) });
    // (it goes from the column: you're left on the one above it)
    const leave = () => setSelIds((ids) => ({ ...ids, game: items[sel - 1]?.id ?? items[sel + 1]?.id }));
    return [
      { id: "open", label: "Open", icon: "folder", select: true, run: () => {} },
      ...(c.renames ? [{ id: "rename", label: "Rename", icon: "setting" as const, run: () => setRenaming(c) }] : []),
      { id: "hide", label: "Hide", icon: "folder", run: () => (leave(), hide()) },
      ...(c.deletes
        ? [
            {
              id: "delete",
              label: "Delete",
              icon: "quit" as const,
              confirm: `This will delete the collection "${c.name}" from Steam. Its games stay in your library.\nAre you sure you want to continue?`,
              confirmScreen: true,
              confirmNo: true as const,
              run: () => {
                leave();
                void deleteCollection(c.id).then(hide, failed("Couldn't delete it"));
              },
            },
          ]
        : []),
    ];
  };

  // △ on Spotify: which program is Spotify, and removing the Discover store's.
  const spotifyRows = (): PanelEntry[] => {
    const st = spotifyState();
    return [
      ...viewRows(), // (the column is sorted and grouped from here too)
      ...(st?.running || st?.starting ? [{ id: "close", label: "Close", icon: "quit" as const, run: () => void closeSpotify() }] : []),
      { id: "choose", label: "Choose Executable", icon: "folder", run: () => void chooseSpotify() },
      ...(st?.chosen ? [{ id: "default", label: "Use Default", icon: "setting" as const, run: () => void useSpotifyAt("") }] : []),
      ...(st?.removable ? [deleteEntry("This will delete Spotify from your Steam Deck, and sign you out.", () => void uninstallSpotify().then((ok) => !ok && showBanner("Couldn't delete Spotify", "music")))] : []),
    ];
  };

  // △ on Apple Music: the same for it.
  const appleRows = (): PanelEntry[] => {
    const st = appleState();
    return [
      ...viewRows(),
      ...(st?.installed ? [{ id: "close", label: "Close", icon: "quit" as const, run: () => void closeApple() }] : []),
      { id: "choose", label: "Choose Executable", icon: "folder", run: () => void chooseApple() },
      ...(st?.chosen ? [{ id: "default", label: "Use Default", icon: "setting" as const, run: () => void useAppleAt("") }] : []),
      ...(st?.removable ? [deleteEntry("This will delete Sidra from your Steam Deck, and sign you out of Apple Music.", () => void uninstallApple().then((ok) => !ok && showBanner("Couldn't delete Sidra", "music")))] : []),
    ];
  };

  const panelItems: PanelEntry[] = panel?.from
    ? panel.from.panel!()
    : panel?.actions
    ? panel.actions
    : panel?.column
      ? current?.musicFolder
        ? musicRows(current)
        : current?.library
        ? [...viewRows(), ...songRows(current)]
        : [...folderRows(current?.folderView), ...(level ? [] : current?.collection ? collectionRows(current.collection) : gameColumnOptions(s))]
      : panel?.game
        ? [...gameOptions(panel.game, nativeMenu, install, getReady, () => current && pickUp(current), deleteGame, setTuning)].flatMap((e, i) => (i === 0 && sortable ? [e, ...gameRows(true)] : [e]))
        : panel?.setting
          ? settingOptions(panel.setting, activate)
          : [];
  // Picking a colour previews it live; ○ (closing without choosing) puts the saved one back.
  const swatch = panel?.setting?.choices?.swatch;
  const previewTheme = swatch ? (panelItems[panel!.sel]?.id as ThemeKey) : undefined;
  // Picking a brightness likewise: the background fades to the selected one.
  const previewBrightness = panel?.setting?.choices?.brightness ? panelItems[panel.sel]?.id : undefined;

  // Colour Shuffle's every minute: counted while the XMB is on screen, whatever's open on it.
  useEffect(() => {
    const id = setInterval(() => onScreen(rootRef.current) && colourShuffleSecond(), 1000);
    return () => clearInterval(id);
  }, []);
  const plainList = !!(panel?.game || panel?.column || panel?.plain || panel?.setting?.choices?.head || panel?.setting?.choices?.plain);
  // The side panels' light (--xmb-sheet) and the friend card's colour (--xmb-glow), in the (previewed) theme colour.
  const panelGlow = glowColor(themeColor(previewTheme ?? s.theme, now));
  // (only over the wave itself: a theme or a wallpaper leaves the icons white)
  const iconColor = s.customTheme || s.wallpaper ? undefined : rgb(iconTint(themeColor(previewTheme ?? s.theme, now), Number(s.iconColor)));
  const sheetGlow = sheetColor(previewTheme ?? s.theme, now);

  const closePanel = () => {
    // (a panel opened from a list, Wallpaper Engine Settings from Theme: back to it)
    const c = panel?.back?.choices;
    setPanel(c ? { setting: panel!.back, sel: c.head ? 1 : 0 } : null);
    playSound("back");
  };

  // The selected option's ▸ submenu, if it has one: it opens on the current choice.
  const subOptions = panel ? panelItems[panel.sel]?.more : undefined;
  const subStart = Math.max(0, subOptions?.findIndex((o) => o.checked) ?? 0);
  // (Sort By selected: the list behind shows every row at full size, as the PS3 does)
  const zoom = !!panel && !!panelItems[panel.sel]?.zoom;
  const closeSub = () => {
    setPanel((p) => p && { ...p, sub: undefined });
    playSound("back");
  };
  const runSub = (o: SubOption) => {
    if (o.tick) {
      playSound("move");
      return o.run?.();
    }
    playSound(o.confirm ? "dialog" : "open");
    if (o.info) return setInfo(o.info());
    if (o.confirm) {
      // Afterwards back to the list, on the option above the one that went (Delete).
      const after = () => setPanel((p) => p && { ...p, sub: undefined, sel: Math.max(0, p.sel - 1) });
      // (starting on No, even full screen: it can't be undone)
      const { id, label, confirm, confirmScreen } = o;
      return setConfirm({ item: { id, label, confirm, confirmScreen, run: () => (o.run?.(), after()) }, yes: false });
    }
    setPanel(null);
    o.run?.();
  };

  // Switching theme ("Please wait...") or installing one: the XMB steps aside and ignores input.
  const installing = installProgress();
  const sync = useAchievementSync(); // (Sync with Server: the same, ○ cancelling it)
  const switching = themeSwitching() || !!installing || !!sync;
  // Cutting the video that's playing: mark where it starts and ends, or save that part.
  const markCut = (end: boolean) => {
    const v = player.current;
    if (!v || !playing?.cut) return;
    const t = v.currentTime;
    const cut: Cut = { ...playing.cut, note: undefined, [end ? "end" : "start"]: t };
    // (a start past the end, or an end before the start, lets go of the other)
    if (cut.start !== undefined && cut.end !== undefined && cut.start >= cut.end) delete cut[end ? "start" : "end"];
    playSound("options");
    setPlaying({ ...playing, cut });
  };
  const saveCut = () => {
    const v = player.current;
    const cut = playing?.cut;
    if (!v || !cut || cut.note === "Saving...") return;
    if (cut.start === undefined && cut.end === undefined) return playSound("error");
    playSound("open");
    const say = (note: string) => setPlaying((p) => (p?.cut?.path === cut.path ? { ...p, cut: { ...p.cut, note } } : p));
    say("Saving...");
    trimVideo(cut.path, cut.start ?? 0, cut.end ?? v.duration)
      .then((name) => say(`Saved as ${name}`))
      .catch((e) => {
        console.warn("[DeckyXMB] cut", e);
        say("The copy couldn't be saved.");
      });
  };
  const asking = !!confirm?.item.confirmScreen; // (the XMB gives way to the question, as for a screen)
  /** ✕ or ○ closes what's shown over the XMB (a photo, a page, an information box); false if there's none. */
  const closeOverlay = () => {
    if (!viewing && !info && !screen && !playing) return false;
    if (screen?.remove) {
      if (!deleteOver.current) return true;
      listUninstalled(); // (gone from the list as it comes back)
    }
    setViewing(false);
    setPlaying(null);
    setInfo(null);
    setScreen(null);
    playSound("back");
    return true;
  };
  // △ on a game, waiting to see if it's held (Steam's menu) or let go (the options panel).
  const optionsHeld = useRef<{ game: Game; timer: ReturnType<typeof setTimeout> } | null>(null);
  const backPresses = useRef({ n: 0, at: 0 });
  useEffect(() => () => clearTimeout(optionsHeld.current?.timer), []);
  const h = useGamepadHandlers({
    secondary: (e: any) => {
      consume(e);
      if (playing?.cut && !e?.detail?.is_repeat) return markCut(false);
      // □ on a notification: off the list.
      if (current?.dismiss && !(e?.detail?.is_repeat || playing || panel || switching || info || confirm || viewing || screen || card)) {
        playSound("options");
        return current.dismiss();
      }
      if (searching && !(e?.detail?.is_repeat || panel || switching || info || confirm || viewing || screen || card || carry)) {
        playSound("options");
        nextSearchKind();
        return listAgain();
      }
      // □ among your friends (with Steamcord): Steam's and Discord's mixed, or one before the other, or only one.
      if (cat.id === "friends" && !level && hasDiscordFriends() && !(e?.detail?.is_repeat || playing || carry || panel || switching || info || confirm || viewing || screen || card)) {
        playSound("options");
        return chooseFriendSort();
      }
      if ((current?.musicFolder || current?.library || current?.spotify || current?.apple) && !(e?.detail?.is_repeat || playing || carry || panel || switching || info || confirm || viewing || screen || card)) {
        playSound("options");
        return nextMusicGroup();
      }
      if (current?.collection && !(e?.detail?.is_repeat || playing || carry || panel || switching || info || confirm || viewing || screen || card)) {
        playSound("options");
        return nextFolderGroup(current.folderView!);
      }
      // □ wherever else there's a grouping (TV/Video Services, a game's trophies): on to the next of its choices.
      if (!(e?.detail?.is_repeat || playing || carry || panel || switching || info || confirm || viewing || screen || card || tvView())) {
        const ways = current?.options?.actions?.().find((a) => a.id === "group" && a.square)?.more;
        if (ways?.length) {
          playSound("options");
          const next = ways[(ways.findIndex((w) => w.checked) + 1) % ways.length];
          if (cat.id === "tv") setStack([]); // (out of a category's folder, which may be gone)
          next.run?.();
          return showBanner(cat.id === "steamnetwork" ? `Group Content: ${next.label}` : next.label === "None" ? "All" : next.label, cat.icon, true);
        }
      }
      if (playing || e?.detail?.is_repeat || (cat.id !== "game" && cat.id !== "photo" && cat.id !== "video") || level || carry || panel || switching || info || confirm || viewing || screen || card) return;
      playSound("options");
      if (cat.id === "photo") return nextShotView();
      if (cat.id === "video") return nextVideoGroup();
      const at = GAME_GROUPS.findIndex(([id]) => id === s.gameGroup);
      chooseGroup(GAME_GROUPS[(at + 1) % GAME_GROUPS.length][0]);
    },
    dir: (e: any) => {
      const b = e.detail?.button;
      consume(e);
      if (carry) return b === GamepadButton.DIR_LEFT ? carryTo(-1) : b === GamepadButton.DIR_RIGHT ? carryTo(1) : undefined;
      if (switching || info || screen) return;
      if (playing) {
        // ◀ ▶ back or on ten seconds (one while cutting, where ▲ saves).
        if (playing.cut && b === GamepadButton.DIR_UP) return saveCut();
        const v = player.current;
        if (v && (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT)) v.currentTime += (b === GamepadButton.DIR_RIGHT ? 1 : -1) * (playing.cut ? 1 : 10);
        return;
      }
      if (card) {
        // ◀ opens the colours (from either page, which stays); then the arrows move through them (five to a row), each shown on the card as it's selected.
        if (card.pick === undefined) {
          // (a friend's: ◀ ▶ along the buttons under it)
          if (!current?.me && (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT)) {
            const btn = Math.max(0, Math.min(CARD_BUTTONS.length - 1, (card.btn ?? 0) + (b === GamepadButton.DIR_RIGHT ? 1 : -1)));
            if (btn !== (card.btn ?? 0)) {
              setCard({ ...card, btn });
              playSound("move");
            }
          }
          if (b === GamepadButton.DIR_LEFT && current?.me) {
            setCard({ ...card, pick: Math.max(0, PROFILE_COLOURS.indexOf(s.profileColour)) });
            playSound("open");
          }
          return;
        }
        const col = card.pick % PROFILE_COLS;
        const step =
          b === GamepadButton.DIR_LEFT
            ? col > 0 && -1
            : b === GamepadButton.DIR_RIGHT
              ? col < PROFILE_COLS - 1 && 1
              : b === GamepadButton.DIR_UP
                ? -PROFILE_COLS
                : PROFILE_COLS;
        const next = card.pick + (step || 0);
        if (next !== card.pick && next >= 0 && next < PROFILE_COLOURS.length) {
          setCard({ ...card, pick: next });
          playSound("move");
        }
        return;
      }
      if (viewing) {
        // ◀ ▶ the screenshot before or after it (the list's selection follows, so ○ comes back to the last one seen).
        const step = b === GamepadButton.DIR_RIGHT || b === GamepadButton.DIR_DOWN ? 1 : -1;
        if (items[sel + step]?.picture && setSel(sel + step)) playSound("move");
        return;
      }
      if (confirm) {
        // ◀ to Yes, ▶ to No: each stops at its end rather than going round.
        const yes = b === GamepadButton.DIR_LEFT ? true : b === GamepadButton.DIR_RIGHT ? false : confirm.yes;
        if (yes !== confirm.yes) {
          setConfirm({ ...confirm, yes });
          playSound("move");
        }
        return;
      }
      if (panel && subOptions && panel.sub !== undefined) {
        if (b === GamepadButton.DIR_UP || b === GamepadButton.DIR_DOWN) {
          const next = Math.max(0, Math.min(subOptions.length - 1, panel.sub + (b === GamepadButton.DIR_DOWN ? 1 : -1)));
          if (next !== panel.sub) {
            setPanel({ ...panel, sub: next });
            playSound("move");
          }
        } else if (b === GamepadButton.DIR_LEFT) closeSub();
        return;
      }
      if (panel) {
        if (b === GamepadButton.DIR_UP || b === GamepadButton.DIR_DOWN) {
          const next = Math.max(0, Math.min(panelItems.length - 1, panel.sel + (b === GamepadButton.DIR_DOWN ? 1 : -1)));
          if (next !== panel.sel) {
            setPanel({ ...panel, sel: next });
            playSound("move");
          }
        } else if (b === GamepadButton.DIR_RIGHT && subOptions) {
          setPanel({ ...panel, sub: subStart });
          playSound("open");
        } else if (b === GamepadButton.DIR_LEFT) closePanel();
        return;
      }
      if (grid) {
        // ▲ ▼ a row (onto the last picture, going down to a shorter row); ◀ ▶ along it, ◀ from its first backing out.
        const col = sel % GRID_COLS;
        let next = sel;
        if (b === GamepadButton.DIR_UP) next = sel - GRID_COLS;
        else if (b === GamepadButton.DIR_DOWN)
          next = Math.floor(sel / GRID_COLS) < Math.floor((items.length - 1) / GRID_COLS) ? Math.min(items.length - 1, sel + GRID_COLS) : sel;
        else if (b === GamepadButton.DIR_RIGHT) next = col < GRID_COLS - 1 ? sel + 1 : sel;
        else if (b === GamepadButton.DIR_LEFT) {
          if (col === 0) return h.back(e);
          next = sel - 1;
        }
        if (next >= 0 && next < items.length && next !== sel && setSel(next)) playSound("move");
        return;
      }
      if (b === GamepadButton.DIR_UP || b === GamepadButton.DIR_DOWN) {
        // (Search: up from the first found to the text box, and down from it again)
        if (onBox) {
          if (b === GamepadButton.DIR_DOWN && items.length) {
            setAtBox(false);
            playSound("move");
          }
        } else if (searching && b === GamepadButton.DIR_UP && sel === 0) {
          setAtBox(true);
          playSound("move");
        } else if (setSel(sel + (b === GamepadButton.DIR_DOWN ? 1 : -1))) playSound("move");
      } else if (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT) {
        if (level) {
          // In a folder, ◀ backs out (as on the PS3); ▶ does nothing.
          if (b === GamepadButton.DIR_LEFT) h.back(e);
          return;
        }
        const next = catIdx + (b === GamepadButton.DIR_RIGHT ? 1 : -1);
        if (next >= 0 && next < cats.length) {
          setCatIdx(next);
          setMotion(null); // (a folder just closed: the new category's list comes on as usual, not sliding back from the strip)
          playSound("category");
        }
      }
    },
    down: (e: any) => {
      const b = e.detail?.button;
      if (playing?.cut) return markCut(true);
      // L1 R1 on a profile: its pages.
      if (card && card.pick === undefined && (b === GamepadButton.BUMPER_LEFT || b === GamepadButton.BUMPER_RIGHT)) {
        consume(e);
        const page = b === GamepadButton.BUMPER_RIGHT ? 1 : 0;
        if (page !== (card.page ?? 0)) {
          setCard({ ...card, page });
          playSound("move");
        }
        return;
      }
      if (confirm || panel || switching || info || viewing || screen || card || carry || playing) return;
      if (b === GamepadButton.BUMPER_LEFT || b === GamepadButton.BUMPER_RIGHT) {
        consume(e);
        if (onBox) return;
        const by = b === GamepadButton.BUMPER_RIGHT ? 1 : -1;
        if (setSel(level?.folder.byLetter ? letterFrom(items, sel, by) : sel + 6 * by)) playSound("move");
      }
    },
    ok: (e: any) => {
      consume(e);
      if (carry) return putDown(true);
      if (playing) {
        const v = player.current;
        if (v) v.paused ? void v.play() : v.pause();
        return;
      }
      const wanted = screen?.download && !screen.install && !switching ? manageButton(screen.download).run : undefined;
      if (wanted) {
        playSound("open");
        return wanted(); // (its screen stays, to see it go)
      }
      if (switching || closeOverlay()) return;
      if (searching && !panel && !confirm && !card) {
        if (typing) return stopTyping();
        if (!current) return startTyping();
      }
      if (card) {
        if (card.pick === undefined) {
          const f = current?.friend;
          if (!f || current.me) return;
          const button = CARD_BUTTONS[card.btn ?? 0].id;
          if (button === "trophies") {
            const mine = loadMe();
            if (!mine) return playSound("error");
            playSound("open");
            return setComparing({ me: mine, friend: f }); // (the card stays, to come back to)
          }
          playSound("open");
          setCard(null);
          if (button === "message") openChat(Number(BigInt.asUintN(32, BigInt(f.steamid))));
          else callFriend(f);
          return;
        }
        updateSettings({ profileColour: PROFILE_COLOURS[card.pick] });
        setCard({ page: card.page });
        playSound("open");
        return;
      }
      if (confirm) {
        const { item, yes } = confirm;
        setConfirm(null);
        if (yes) item.run?.();
        else playSound("back");
        return;
      }
      if (panel && subOptions && panel.sub !== undefined) {
        if (subOptions[panel.sub].disabled) return playSound("error");
        runSub(subOptions[panel.sub]);
        return;
      }
      if (panel) {
        const entry = panelItems[panel.sel];
        // An option with a submenu (an installed theme) opens it, as on the PS3.
        if (entry?.more?.length) {
          setPanel({ ...panel, sub: subStart });
          playSound("open");
          return;
        }
        if (entry?.keepOpen) {
          playSound(entry.sound ?? "move");
          entry.run(e);
          return;
        }
        setPanel(null);
        if (entry?.select) return activate(current);
        if (entry?.confirm) {
          playSound("dialog");
          // (The PS3's full-screen question starts on Yes; the small dialog on No.)
          const { id, label, confirm, confirmScreen, confirmNo } = entry;
          setConfirm({ item: { id, label, confirm, confirmScreen, run: () => entry.run(e) }, yes: !!confirmScreen && !confirmNo, game: entry.confirmGame });
        } else if (entry) {
          playSound(entry.sound ?? "open");
          entry.run(e);
        }
        return;
      }
      activate(current);
    },
    back: (e: any) => {
      if (carry) {
        consume(e);
        return putDown(false);
      }
      if (sync) {
        playSound("back");
        cancelSync();
        return consume(e);
      }
      if (switching || closeOverlay()) return consume(e);
      // (○ with the keyboard up: it's put away, what's found staying)
      if (typing) {
        consume(e);
        stopTyping();
        return playSound("back");
      }
      if (card) {
        consume(e);
        setCard(card.pick === undefined ? null : { page: card.page }); // (the colours closed without choosing: the saved one back)
        playSound("back");
      } else if (confirm) {
        consume(e);
        setConfirm(null);
        playSound("back");
      } else if (panel?.sub !== undefined) {
        consume(e);
        closeSub();
      } else if (panel) {
        consume(e);
        closePanel();
      } else if (stack.length) {
        consume(e);
        setMotion("close");
        setStack(stack.slice(0, -1));
        playSound("back");
      } else {
        if (inGame) {
          // (back to the game, as the Steam button does)
          consume(e);
          playSound("back");
          return backToGame();
        }
        // (on the XMB itself, nothing open: ○ ○ ○ goes to the Game column)
        const now = Date.now();
        const p = backPresses.current;
        p.n = now - p.at < BACK_TRIPLE_MS ? p.n + 1 : 1;
        p.at = now;
        if (p.n < 3) return;
        p.n = 0;
        const game = cats.findIndex((c) => c.id === "game");
        if (game < 0 || game === catIdx) return;
        consume(e);
        setCatIdx(game);
        setMotion(null);
        playSound("category");
      }
    },
    options: (e: any) => {
      consume(e);
      if (carry) return;
      if (card) {
        // (your Steam Community profile, in Steam's browser)
        if (card.pick === undefined && current?.friend) {
          playSound("open");
          openProfile(current.friend);
        }
        return;
      }
      if (switching || info || confirm || viewing || screen || playing) return;
      if (panel) return closePanel();
      // △ on Party Chat: leave the call you're in, from here; with none, only the error's sound.
      if (current?.id === "party") {
        void liveCalls().then((live) => {
          if (!live.length) return playSound("error");
          playSound("options");
          const actions = live.map((which) => ({
            id: `leave-${which}`,
            label: live.length < 2 ? "Leave Call" : which === "steam" ? "Leave Steam Call" : "Leave Discord Call",
            icon: which as IconName,
            run: () => void leaveCall(which),
          }));
          setPanel({ actions, plain: true, sel: 0 });
        });
        return;
      }
      if (current?.options) {
        playSound("options");
        const { run, actions } = current.options;
        if (!actions) return run?.();
        // (△'s options: the PS3's plain list, on the one that's ticked: your status)
        const list = actions();
        return setPanel({
          actions: list,
          plain: true,
          // (else the first below any listed apart)
          sel: Math.max(
            0,
            list.some((a) => a.checked) ? list.findIndex((a) => a.checked) : list.findIndex((a) => !a.head),
          ),
        });
      }
      if (current?.musicFolder) {
        playSound("options");
        // (on Play, below the ones listed apart)
        return setPanel({ column: true, sel: current.musicFolder.songs ? musicRows(current).filter((r) => r.head).length : 0 });
      }
      // (All: its Sort By and Group Content above the song's own, on Play)
      if (current?.library) {
        playSound("options");
        return setPanel({ column: true, sel: [...viewRows(), ...songRows(current)].findIndex((r) => !r.head) });
      }
      if (current?.playing) {
        playSound("options");
        return setPanel({ actions: [{ id: "close", label: "Close", icon: "quit", run: closePlayer }], plain: true, sel: 0 });
      }
      if (current?.spotify) {
        playSound("options");
        const rows = spotifyRows();
        return setPanel({ actions: rows, plain: true, sel: rows.findIndex((r) => !r.head) });
      }
      if (current?.apple) {
        playSound("options");
        const rows = appleRows();
        return setPanel({ actions: rows, plain: true, sel: rows.findIndex((r) => !r.head) });
      }
      if (current?.player) {
        playSound("options");
        const rows = songRows(current);
        return setPanel({ actions: rows, plain: true, sel: rows.findIndex((r) => !r.head) });
      }
      if (cat.id !== "photo" && current?.folderArt && !current.folderView) {
        playSound("options");
        return setPanel({ actions: gameRows(false), plain: true, sel: 0 });
      }
      const shot = current?.picture ? allScreenshots().find((it) => `shot:${it.id}` === current.id) : undefined;
      const video = cat.id === "video" ? allVideos().find((v) => v.id === current?.id) : undefined;
      if (video) {
        playSound("options");
        const rows = videoOptions(video, current!.label);
        return setPanel({ actions: rows, plain: true, sel: level ? 0 : 1 }); // (on View, below the one listed apart)
      }
      if (cat.id === "video" && current?.folderArt) {
        playSound("options");
        return setPanel({ actions: videoRows(false), plain: true, sel: 0 });
      }
      if (shot) {
        playSound("options");
        return setPanel({ actions: shotOptions(shot), plain: true, sel: 0 });
      }
      if (shotMenu) {
        playSound("options");
        return setPanel({ actions: shotRows(), plain: true, sel: 0 });
      }
      if (columnMenu || collectionMenu) {
        playSound("options");
        return setPanel({ column: true, sel: !level && current?.collection ? 2 : 0 }); // (on Open, below the two listed apart)
      }
      if (!current?.game) return playSound("error");
      // (a game's options: Play, Trophies, details…, Steam's own menu under More Options; △ held: that menu at once)
      if (e?.detail?.button !== GamepadButton.OPTIONS) {
        playSound("options");
        return setPanel({ game: current.game, sel: gameSel });
      }
      if (optionsHeld.current) return; // (repeats while held)
      const game = current.game;
      const target = e?.currentTarget;
      optionsHeld.current = {
        game,
        timer: setTimeout(() => {
          optionsHeld.current = null;
          nativeMenu(game, { currentTarget: target }); // (its own sound, as Steam's menu shows)
        }, OPTIONS_HOLD_MS),
      };
    },
    up: (e: any) => {
      const held = optionsHeld.current;
      if (!held || e?.detail?.button !== GamepadButton.OPTIONS) return;
      clearTimeout(held.timer);
      optionsHeld.current = null;
      playSound("options");
      setPanel({ game: held.game, sel: gameSel });
    },
  });

  // Starting a game, as the PS3 does: the art goes, the menu zooms towards you and fades, and the game starts behind the
  // background (launch.ts); once it's ready the background goes black but for the wave's sparkles (dark), and the game
  // is shown. Nothing but ○ is taken meanwhile.
  const [launching, setLaunching] = useState<Game | null>(null);
  const [dark, setDark] = useState<number>();
  const [splash, setSplash] = useState(false); // (with the startup splash over it)
  const [waiting, setWaiting] = useState(false); // (black, for the game's window)
  const [peek, setPeek] = useState(false); // (the Steam button meanwhile: the XMB as ever, the game still coming)
  const covered = peek ? null : launching; // (the game whose loading screen is up)
  // Coming back from quitting a game that was still starting (arrival.ts).
  const come = !inGame && comingBack();
  // Opened over a game, as a PS3's is (timed from a video of it): the game darkens, then the menu comes in from a little
  // larger, the clock just after. (Settled as it's made: a class put on later would play it again.)
  const [opening] = useState(() => !!inGame && !openedBack());
  // Making the XMB takes a few hundred ms over some games: its entrance waits, unseen, till frames come quickly again.
  // (Run through those, it stood part-way in, then jumped to its place, as if resizing: seen on device 2026-12.)
  const [unmade, setUnmade] = useState(opening);
  useEffect(() => {
    if (!opening) return;
    const win = rootRef.current?.ownerDocument.defaultView;
    if (!win) return setUnmade(false);
    let last = 0;
    let frame = 0;
    const next = (at: number) => {
      if (last && at - last < QUICK_FRAME_MS) return setUnmade(false);
      last = at;
      frame = win.requestAnimationFrame(next);
    };
    frame = win.requestAnimationFrame(next);
    const most = setTimeout(() => setUnmade(false), MOST_WAIT_MS);
    return () => {
      win.cancelAnimationFrame(frame);
      clearTimeout(most);
    };
  }, []);
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!come) return;
    const t = setTimeout(() => redraw((n) => n + 1), ARRIVE_MS);
    return () => clearTimeout(t);
  }, [come]);
  // (○ held gives it up, as Steam's own loading screen can be)
  const abortLaunch = useRef<() => void>();
  const [aborting, setAborting] = useState(false);
  useEffect(() => {
    if (!aborting) return;
    if (!launching || (dark && !waiting)) return setAborting(false);
    const t = setTimeout(() => {
      setAborting(false);
      playSound("back");
      abortLaunch.current?.();
    }, ABORT_HOLD_MS);
    return () => clearTimeout(t);
  }, [aborting, launching, dark, waiting]);
  // What Steam has to say about the game first (its text is small, say): ✕ goes on, ○ doesn't, □ isn't told for others.
  const [notice, setNotice] = useState<{ of: LaunchNotice; never: boolean } | null>(null);
  const [step, setStep] = useState<LaunchStep | null>(null); // (and what it's doing, if it takes a while)
  const [question, setQuestion] = useState<LaunchQuestion | null>(null); // (or what it's asking: ✕ goes on, ○ doesn't)
  const answerQuestion = (b: number) => {
    if (!question || (b !== GamepadButton.OK && b !== GamepadButton.CANCEL)) return;
    const yes = b === GamepadButton.OK;
    playSound(yes ? "open" : "back");
    setQuestion(null);
    if (yes) question.accept();
    else question.refuse();
  };
  const answerNotice = (b: number) => {
    if (!notice) return;
    if (b === GamepadButton.SECONDARY) {
      playSound("move");
      setNotice({ ...notice, never: !notice.never });
    } else if (b === GamepadButton.OK || b === GamepadButton.CANCEL) {
      const yes = b === GamepadButton.OK;
      playSound(yes ? "open" : "back");
      setNotice(null);
      if (yes) notice.of.accept(notice.never);
      else notice.of.refuse();
    }
  };
  const holdAbort = (down: boolean) => (e: any) => {
    consume(e);
    if (!down && e?.detail?.button === GamepadButton.CANCEL) setAborting(false); // (let go, whatever's come up meanwhile)
    if (notice) return void (down && !e?.detail?.is_repeat && answerNotice(e?.detail?.button));
    if (question) return void (down && !e?.detail?.is_repeat && answerQuestion(e?.detail?.button));
    if (e?.detail?.button === GamepadButton.CANCEL) setAborting(down);
    if (down && e?.detail?.button === GamepadButton.OK && step?.skip) {
      playSound("open");
      step.skip();
    }
  };
  const leaving = useRef(false);
  const startBy = useRef<() => void>(); // (an invite being taken up: Steam starts the game by it)
  useEffect(
    () =>
      setLaunchAnimator((g, start) => {
        if (!inGame) {
          startBy.current = start;
          return setLaunching(g);
        }
        // (over a game, left running: started from the home screen; on the desktop its window comes in front by itself)
        if (inGamescope() && !leaving.current) {
          leaving.current = true; // (still here after: it wasn't gone to, and the game's just started)
          return goHomeThen(() => (start ? joinGame(g.appid, start) : startGame(g)));
        }
        closeInGame();
        runLaunch(g, start);
      }),
    [],
  );
  useEffect(() => {
    if (!launching) return;
    let started = false;
    let giveUp: (() => void) | undefined;
    const t = setTimeout(() => {
      started = true;
      giveUp = launchBehindXMB(launching, {
        dark: (withSplash) => {
          setSplash(withSplash);
          setDark(Date.now());
        },
        waiting: () => setWaiting(true),
        peek: setPeek,
        handOver: () => {
          inGameMemory = { cat: homeMemory.cat, sel: { ...homeMemory.sel }, open: [...homeMemory.open], folderSel: { ...homeMemory.folderSel } };
          inGameOf = launching.appid;
        },
        done: () => {
          // (the XMB back as it was: behind the game, or for Steam's question)
          setLaunching(null);
          setDark(undefined);
          setWaiting(false);
          setPeek(false);
          setNotice(null);
          setQuestion(null);
          setStep(null);
        },
        status: setStep,
        question: (q) => {
          playSound("dialog");
          setAborting(false);
          setQuestion(q);
        },
        notice: (of) => {
          playSound("dialog");
          setAborting(false); // (○ still held from the loading screen isn't an answer to it)
          setNotice({ of, never: false });
        },
      }, startBy.current);
    }, LAUNCH_START_MS);
    abortLaunch.current = () => {
      if (started) return giveUp?.();
      started = true; // (not yet asked of Steam: it just isn't)
      clearTimeout(t);
      setLaunching(null);
    };
    return () => {
      abortLaunch.current = undefined;
      clearTimeout(t);
      if (!started) runLaunch(launching, startBy.current); // (gone first: started anyway)
    };
  }, [launching]);
  // The Steam button held (steamButton.ts): the PS3's menu for it over the XMB, which passes what's pressed on to it.
  const canHold = !inGame && !launching && !switching;
  useEffect(() => {
    if (inGame) return;
    setHomeReady(canHold);
    return () => setHomeReady(false);
  }, [canHold]);
  const homeMenu = useHomeMenu();
  const holdMenu = !inGame && homeMenu !== null;
  const menuInput = useRef<MenuInput>();
  const updateInput = useRef<MenuInput>(); // (System Update likewise)
  const pluginInput = useRef<MenuInput>(); // (and Cross-Deck-Bar Update)
  const chatInput = useRef<MenuInput>(); // (and a friend's messages)
  const addInput = useRef<MenuInput>(); // (and Add Friend)
  const compareInput = useRef<MenuInput>(); // (and Compare Trophies)
  const renameInput = useRef<MenuInput>(); // (and a collection's new name)
  const controlsInput = useRef<MenuInput>(); // (and the music's small control panel)
  const partyInput = useRef<MenuInput>(); // (and Voice Chat)
  const askInput = useRef<MenuInput>(); // (and Decky's install question)
  const pairingInput = useRef<MenuInput>(); // (and the Remote Play PIN)
  const chooseInput = useRef<MenuInput>(); // (and Play or Stream)
  const setupInput = useRef<MenuInput>(); // (and a game about to be installed)
  const tuningInput = useRef<MenuInput>(); // (and a game's settings)
  const musicInput = useRef<MenuInput>(); // (and a song's Information, or Delete Multiple)
  const signInInput = useRef<MenuInput>();
  const cartInput = useRef<MenuInput>(); // (the shopping cart likewise, while it's open)
  const storeInput = useRef<MenuInput>(); // (and the Store, the cart over it)
  const tvInput = useRef<MenuInput>(); // (and TV/Video Services)
  const newsInput = useRef<MenuInput>(); // (and What's New's tiles)
  const passTo = pairing ? pairingInput : installAsk ? askInput : choosing ? chooseInput : holdMenu ? menuInput : cartOpen ? cartInput : storeOpen ? storeInput : updating ? updateInput : pluginUpdating ? pluginInput : signingIn ? signInInput : musicInfo || picking ? musicInput : controls ? controlsInput : chatting !== null ? chatInput : adding ? addInput : comparing ? compareInput : renaming ? renameInput : calling ? partyInput : setup ? setupInput : tuning ? tuningInput : tvView() ? tvInput : inNews ? newsInput : undefined;
  const toMenu = (k: keyof MenuInput) => (passTo ? (e: any) => (storeAway() ? consume : (passTo.current?.[k] ?? consume))(e) : undefined);
  const idle = covered || passTo ? consume : undefined;

  const inFolder = stack.length > 0;
  // The background blurs inside anything opened (a folder or submenu, What's New, TV/Video Services), behind a profile card (yours or a friend's), and while choosing,
  // installing or switching to a theme, and behind System Update.
  const themeBusy = panel?.setting?.id === "th-theme" || !!installing || themeSwitching();
  const blurred = stack.length > 0 || inNews || (cat.id === "tv" && !!tvView()) || !!comparing || !!(card && current?.friend) || themeBusy || updating || pluginUpdating;
  // The clock's hands wind round again each time it comes back (from a page over it, a photo, a menu), as on the PS3.
  const clockHidden = !!(signingIn || musicInfo || picking || comparing || panel || screen || card || asking || viewing || switching || cartOpen || storeOpen || (updating && !updateGoing) || pluginUpdating || chatting !== null || adding || renaming || calling || setup || tuning || installAsk || pairing || choosing || tvPage());
  // (and a notification's banner takes the status bar's place while it's up)
  const barHidden = clockHidden || bannerUp;
  const [clockShown, setClockShown] = useState(0);
  const clockWasHidden = useRef(barHidden);
  useEffect(() => {
    if (clockWasHidden.current && !barHidden) setClockShown((n) => n + 1);
    clockWasHidden.current = barHidden;
  }, [barHidden]);

  return (
    <Focusable
      // @ts-ignore autoFocus exists at runtime
      autoFocus
      noFocusRing
      onGamepadDirection={toMenu("dir") ?? idle ?? h.dir}
      onButtonDown={covered && !pairing ? holdAbort(true) : passTo ? (e: any) => passTo.current?.down?.(e) : h.down}
      onButtonUp={covered && !pairing ? holdAbort(false) : passTo ? undefined : h.up}
      onOKButton={toMenu("ok") ?? idle ?? h.ok}
      onOKActionDescription={
        onBox && !panel ? "Type" : panel || !current?.game ? "Select" : s.gameConfirm === "launch" && current.game.installed ? (isRunning(current.game) ? "Resume" : current.game.streamed ? "Stream" : "Play") : "Open"
      }
      onCancelButton={toMenu("back") ?? idle ?? h.back}
      onCancelActionDescription={inFolder || confirm || panel || screen || card || chatting !== null || adding || comparing || calling || setup || tuning ? "Back" : undefined}
      onOptionsButton={toMenu("options") ?? idle ?? h.options}
      onOptionsActionDescription={card ? undefined : (current?.options?.label ?? (current?.game || current?.picture || columnMenu || collectionMenu || shotMenu || cat.id === "video" ? "Options" : undefined))}
      onMenuButton={toMenu("options") ?? idle ?? h.options}
      onSecondaryButton={toMenu("secondary") ?? (covered ? consume : h.secondary)}
      onSecondaryActionDescription={current?.dismiss && !panel ? "Dismiss" : searching && !panel ? "Filter" : current?.collection && !panel ? "Group Content" : level || panel ? undefined : cat.id === "game" ? "Group Content" : cat.id === "photo" ? "Change View" : cat.id === "video" ? "Group Content" : undefined}
      style={{ position: "absolute", inset: 0, overflow: "hidden", background: inGame ? undefined : "#000" }}
    >
      <div
        ref={rootRef}
        data-cdb-xmb={inGame ? undefined : true}
        data-cdb-ingame={inGame ? true : undefined}
        data-cdb-waiting={unmade || undefined}
        className={inGame && !opening ? "xmb-enter" : undefined}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          fontFamily: FONT,
          color: "#fff",
          ["--xmb-glow" as any]: panelGlow.join(","),
          ["--xmb-icon" as any]: iconColor,
          ["--xmb-sheet" as any]: rgb(sheetGlow),
        }}
      >
        <style>{CSS}</style>
        <GlassDefs />
        {/* The wave fades away once a game's art has loaded over it; blurred (above), as behind the PS3's Trophy Collection. */}
        {inGame ? (
          <div className={opening ? "xmb-open-dim" : undefined} style={{ position: "absolute", inset: 0, background: IN_GAME_DIM }} />
        ) : (
          <ThemedWave
            now={now}
            hidden={!covered && !setup && !tuning && !choosing && !pairing && !screen?.install && !screen?.remove && !confirm?.game && !!bgGame?.game && bgLoaded === bgGame.id}
            covered={cartOpen || storeOpen}
            blur={blurred && !covered}
            theme={previewTheme}
            brightness={previewBrightness}
            dark={peek ? undefined : dark}
          />
        )}
        {/* (not behind a game installing, nor Delete's question: those are over the wave, as the PS3's) */}
        {bgGame?.game && !setup && !tuning && !choosing && !pairing && !screen?.install && !screen?.remove && (
          <div
            key={bgGame.id}
            className="xmb-bg"
            style={covered ? { opacity: 0, transition: `opacity ${LAUNCH_ART_MS}ms ease-out` } : { opacity: confirm?.game ? 0 : undefined, transition: "opacity 300ms ease-out" }}
          >
            <FallbackImg srcs={bgGame.game.background} style={{ width: "100%", height: "100%", objectFit: "cover", ...(blurred && !covered ? { filter: "blur(14px)", transform: "scale(1.06)" } : {}) }} onLoad={() => setBgLoaded(bgGame.id)} />
            <div
              style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,.72) 0%, rgba(0,0,0,.5) 50%, rgba(0,0,0,.3) 100%)" }}
            />
          </div>
        )}
        {come && <div className="xmb-arrive-veil" style={{ position: "absolute", inset: 0, background: "#000", pointerEvents: "none" }} />}
        {/* (nor is any of it drawn, or moved on, behind the Store) */}
        {/* (the XMB up while a game comes: the loading screen behind it, dimmed, as a game is) */}
        {peek && (
          <div style={{ position: "absolute", inset: 0, background: "#000" }}>
            <div style={{ position: "absolute", inset: 0, opacity: 0.45 }}>
              <Stage box={box}>
                <LaunchWait now={now} aborting={false} under noClock={s.clock} />
              </Stage>
            </div>
          </div>
        )}
        <div className={covered ? "xmb-launch" : come ? "xmb-arrive-menu" : opening || peek ? "xmb-open-menu" : undefined} style={{ position: "absolute", inset: 0, contentVisibility: cartOpen || storeOpen ? "hidden" : undefined }}>
          <Stage box={box}>
            {banner && <GroupBanner key={banner.n} label={banner.label} icon={banner.icon} options={banner.options} />}
            {s.clock && (
              <div className={opening || peek ? "xmb-open-clock" : undefined} style={{ opacity: barHidden ? 0 : 1, transition: "opacity 200ms" }}>
                <StatusBar now={now} status={status} shown={clockShown} loading={peek || loading || !!spotifyState()?.installing} />
              </div>
            )}
            {/* Switching theme, the XMB gives way to "Please wait..." and comes back with the new theme. */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                opacity: signingIn || musicInfo || picking || switching || screen || comparing || card || asking || updating || pluginUpdating || chatting !== null || adding || calling || setup || tuning || installAsk || pairing || choosing || tvPage() || inNews ? 0 : 1,
                transition: signingIn || musicInfo || picking || switching || screen || comparing || card || asking || updating || pluginUpdating || chatting !== null || adding || calling || setup || tuning || installAsk || pairing || choosing || tvPage() ? "opacity 200ms ease-out" : "opacity 500ms ease-in",
              }}
            >
              {/* (faint behind the column at full size, which runs over it, as on the PS3) */}
              <div className="xmb-anim" style={{ position: "absolute", inset: 0, opacity: zoom && !inFolder ? 0.35 : 1 }}>
                <CategoryBar cats={cats} catIdx={catIdx} inFolder={inFolder} note={{ network: progressNote() }} only={carry && !carry.landing ? GAME_COLUMNS : undefined} />
              </div>
              {inFolder && (
                <ParentColumn
                  items={stack.length > 1 ? stack[stack.length - 2].items : cat.items}
                  sel={stack.length > 1 ? stack[stack.length - 2].sel : rootSel}
                  inFolder={stack.length > 1}
                  // (opening: each comes from where it was in the column, itself in a folder if this one's inside another)
                  from={motion === "open" ? (it, d) => columnBox(it, d, stack.length > 1) : undefined}
                />
              )}
              {/* While choosing a setting the list dims and its values hide, as on the PS3. */}
              <div
                className={come ? "xmb-anim xmb-arrive-column" : "xmb-anim"}
                style={{
                  position: "absolute",
                  inset: 0,
                  // (in Sort By's or Group Content's choices, moved aside and dimmed, as the PS3's)
                  // (gone while TV/Video Services shows a category's services in its place)
                  opacity: cat.id === "tv" && tvView() && (tvView()!.at !== "boxes" || s.tvShows === "press") ? 0 : panel?.setting || (zoom && panel?.sub !== undefined) ? 0.45 : 1,
                  transform: zoom && panel?.sub !== undefined ? "translateX(-50px)" : undefined,
                }}
              >
                {grid ? (
                  <PictureGrid key={`f:${level!.folder.id}`} items={items} sel={sel} motion={motion} />
                ) : (
                  // (searched: the rows gone by don't show over the text box)
                  <div style={{ position: "absolute", inset: 0, clipPath: searching ? `inset(${FIELD.top + FIELD.height + 8}px 0 0 0)` : undefined, opacity: onBox ? 0.5 : 1 }}>
                  <Column
                    key={level ? `f:${level.folder.id}` : `c:${cat.id}`}
                    empty={searching ? (words.text.trim() ? searchKind().none : "") : undefined}
                    items={items}
                    sel={sel}
                    inFolder={inFolder}
                    hideValues={!!panel?.setting || !!panel?.plain} // (and your trophies and level, under your status list)
                    hideText={!!panel || !!controls} // (the help text under the selected one would run into the side panel)
                    raised={!!panel?.actions && !!items[sel]?.friend && !items[sel].notice} // (△ on a profile)
                    dimProgress={!!panel && items[sel]?.trophies !== undefined} // (△ in Trophy Collection)
                    zoom={zoom}
                    motion={motion}
                    held={carry && !carry.landing ? items[sel]?.id : undefined}
                    solo={controls === "song"}
                  />
                  </div>
                )}
                {searching && <SearchField text={words.text} at={words.at} typing={typing} faded={!!panel} selected={onBox && !panel} kind={searchKind()} typed={typed} />}
              </div>
              {carry && <HeldGame carry={carry} column={cat.label} />}
              {controls && <NowPlayingPanel left={COL_X + 108} top={controls === "song" ? SEL_TOP + (GLYPH_SEL + SONG_SEL) / 2 + 14 : SEL_TOP + GLYPH_SEL + 10} input={controlsInput} close={() => setControls(false)} />}
              {panel && swatch && <ColourPanel entries={panelItems} sel={panel.sel} swatch={swatch} />}
              {/* Everything else: the slim list of names. */}
              {panel && !swatch && (
                <ListPanel
                  entries={panelItems}
                  sel={panel.sel}
                  note={panel.from?.note ?? (plainList ? undefined : panelItems[panel.sel]?.sub)} // (what the selected one does, under the list)
                  sub={
                    subOptions && panel.sub !== undefined
                      ? { options: subOptions, sel: panel.sub, note: panelItems[panel.sel].moreNote, picture: panel.setting?.choices?.picture?.(panelItems[panel.sel].id) }
                      : undefined
                  }
                />
              )}
            </div>
            {cat.id === "steamnetwork" && (
              <WhatsNew shown={inNews || (!level && current?.id === "whatsnew" && !panel && !confirm && !screen && !storeOpen && !cartOpen)} active={inNews} away={storeOpen || cartOpen} input={newsInput} close={() => setInNews(false)} store={newsStore} />
            )}
            {cat.id === "tv" && <TvServices resting={s.tvShows === "rest" && !level && current?.id === "tv-services" && !panel && !confirm} input={tvInput} />}
            {installing ? <InstallScreen p={installing} /> : sync ? <SyncScreen p={sync} /> : switching && <PleaseWait title="Theme" icon="theme" />}
            {updating && <UpdateScreen input={updateInput} close={() => setUpdating(false)} going={setUpdateGoing} />}
            {pluginUpdating && <PluginUpdateScreen input={pluginInput} close={() => setPluginUpdating(false)} />}
            {installAsk && <InstallAskScreen input={askInput} ask={installAsk} />}
            {choosing && !pairing && (
              <StartChoiceScreen
                input={chooseInput}
                game={choosing}
                close={() => setChoosing(null)}
                pick={(stream) => {
                  setChoosing(null);
                  playSound("launch");
                  if (stream) streamGame(choosing);
                  else startGame(choosing);
                }}
              />
            )}
            {adding && <AddFriendScreen input={addInput} close={() => setAdding(false)} />}
            {comparing?.friend && <CompareScreen me={comparing.me} friend={comparing.friend} input={compareInput} close={() => setComparing(null)} />}
            {comparing?.game && <FriendsCompareScreen me={comparing.me} game={comparing.game} input={compareInput} close={() => setComparing(null)} />}
            {renaming && (
              <RenameField
                title={renaming === "new" ? "Create Collection" : "Rename Collection"}
                enterLabel={renaming === "new" ? "Create" : "Rename"}
                name={renaming === "new" ? "" : renaming.name}
                input={renameInput}
                accept={(name) => {
                  const failed = renaming === "new" ? "Couldn't create it" : "Couldn't rename it";
                  void (renaming === "new" ? createCollection(name) : renameCollection(renaming.id, name)).catch((e) => (console.warn(`[DeckyXMB] ${failed}`, e), showBanner(failed, "game")));
                }}
                close={() => setRenaming(null)}
              />
            )}
            {calling === "steam" && <PartyScreen input={partyInput} close={() => setCalling(false)} />}
            {calling === "discord" && <DiscordCallScreen input={partyInput} close={() => setCalling(false)} say={(label) => showBanner(label, "discord")} />}
            {tuning && <GameSettingsScreen key={tuning.appid} input={tuningInput} game={tuning} close={() => setTuning(null)} />}
            {setup && <InstallSetup key={setup.appid} input={setupInput} appid={setup.appid} title={setup.name} art={setup.icon} go={() => showInstalling(setup)} close={() => setSetup(null)} />}
            {chatting !== null && (
              <ChatScreen
                key={chatting}
                account={chatting}
                attached={attached.current}
                input={chatInput}
                close={() => {
                  inboxChanged(); // (read now: the lists say so)
                  if (straightIn.current) return closeInGame(); // (still on the message as it goes: no XMB seen)
                  setChatting(null);
                }}
              />
            )}
            {screen &&
              (screen.remove ? (
                <GameDeleteScreen key={screen.remove} appid={screen.remove} title={screen.title} art={screen.art ?? []} onEnd={() => (deleteOver.current = true)} />
              ) : screen.install ? (
                <GameInstallScreen appid={screen.download!} title={screen.title} art={screen.art ?? []} />
              ) : screen.download ? (
                <GameInstallScreen key={screen.download} appid={screen.download} title={screen.title} art={screen.art ?? []} button={manageButton(screen.download)} />
              ) : (
                <InfoScreen {...screen} />
              ))}
            {card &&
              !comparing &&
              current?.friend &&
              (current.me ? (
                <ProfileScreen me={current.friend} colour={card.pick !== undefined ? PROFILE_COLOURS[card.pick] : s.profileColour} pick={card.pick} page={card.page ?? 0} />
              ) : (
                <FriendProfileScreen friend={current.friend} page={card.page ?? 0} btn={card.btn ?? 0} />
              ))}
            {inGame && !clockHidden && !confirm && <BackToGame />}
            {musicInfo && (
              <MusicInfoScreen
                info={musicInfo}
                input={musicInput}
                close={() => setMusicInfo(null)}
                retag={(paths: string[], field: TagField, value: string) => void writeTags(paths, field, value).catch(musicFailed("Couldn't change it"))}
                rename={(dir, name) => {
                  setMusicInfo(null); // (its songs are somewhere else now)
                  stopIfPlaying(dir);
                  void renameMusicFolder(dir, name).catch(musicFailed("Couldn't rename it"));
                }}
              />
            )}
            {signingIn && (appleIn ? <AppleSignIn input={signInInput} /> : <SpotifySignIn input={signInInput} />)}
            {picking && <MusicPickScreen songs={picking} input={musicInput} close={() => setPicking(null)} remove={removeSongs} />}
            {asking && <ConfirmScreen text={confirm!.item.confirm!} yes={confirm!.yes} game={confirm!.game} />}
          </Stage>
        </div>
        {/* (apart from the rest, which is gone while a game's starting) */}
        {pairing && (
          <Stage box={box}>
            <PairingScreen input={pairingInput} pairing={pairing} />
          </Stage>
        )}
        {covered && !pairing && (
          <Stage box={box}>
            {notice ? (
              <NoticeScreen title={covered.name} notice={notice.of} never={notice.never} />
            ) : question ? (
              <QuestionScreen text={question.text} />
            ) : (
              <LaunchStatus now={now} step={step} aborting={aborting} gone={!!dark} />
            )}
          </Stage>
        )}
        {dark && splash && !waiting &&
          (s.startupStyle === "gameboot" ? <GamebootSplash text={s.startupText.trim()} now={now} box={box} /> : <StartupSplash text={s.startupText.trim()} box={box} />)}
        {waiting && (
          // (hidden, not taken down, under the XMB: its clock is as it was on coming back)
          <div style={{ position: "absolute", inset: 0, background: "#000", display: peek ? "none" : undefined }}>
            <Stage box={box}>
              <LaunchWait now={now} aborting={aborting} />
            </Stage>
          </div>
        )}
        {confirm && !asking && <Confirm text={confirm.item.confirm!} yes={confirm.yes} />}
        {info && <InfoDialog title={info.title} lines={info.lines} />}
        {playing && <VideoPlayer video={player} src={playing.url} label={playing.label} cut={playing.cut} />}
        {viewing && current?.picture && (
          <PictureViewer
            src={current.picture}
            label={current.label}
            at={sel} // (only screenshots are in a screenshots folder)
            of={items.length}
            near={[items[sel - 1]?.picture, items[sel + 1]?.picture]}
          />
        )}
        {(cartOpen || storeOpen) && (
          <ShowGame.Provider value={showGame}>
            <StoreBackdrop />
            <Stage box={box}>
              {cartOpen ? (
                <CartScreen
                  input={cartInput}
                  close={closeCart}
                  shop={() => {
                    closeCart();
                    setStoreOpen(true);
                  }}
                />
              ) : (
                <StoreScreen
                  input={storeInput}
                  cart={openCart}
                  close={() => {
                    closedStore();
                    setStoreOpen(false);
                  }}
                />
              )}
            </Stage>
          </ShowGame.Provider>
        )}
        {holdMenu && <GameMenu pad={homeMenu} input={menuInput} />}
      </div>
    </Focusable>
  );
}

/**
 * A screenshot full screen, over everything (as the PS3 shows a photo), with where it is in its folder.
 * The ones either side load meanwhile, unseen, so ◀ ▶ show them at once.
 */
function PictureViewer({ src, label, at, of, near }: { src: string; label: string; at: number; of: number; near: (string | undefined)[] }) {
  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0, background: "#000" }}>
      <img key={src} src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
      {near.map((n) => n && <img key={n} src={n} style={{ display: "none" }} />)}
      <div
        className="xmb-text"
        style={{ position: "absolute", left: 24, right: 24, bottom: 16, display: "flex", justifyContent: "space-between", fontSize: 15, opacity: 0.85 }}
      >
        <span>{label}</span>
        <span>{of > 1 ? `${at > 0 ? "◀ " : ""}${at + 1} / ${of}${at < of - 1 ? " ▶" : ""}` : ""}</span>
      </div>
    </div>
  );
}

/** The category icons. Inside a folder only the current one stays, moved top-left. */
function CategoryBar({ cats, catIdx, inFolder, note, only }: { cats: Category[]; catIdx: number; inFolder: boolean; note: Record<string, string | undefined>; only?: readonly string[] }) {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {cats.map((c, i) => {
        const on = i === catIdx;
        // (In a folder the others slide left with it as they fade, as on the PS3.)
        const x = inFolder && on ? F_CAT_X : COL_X + (i - catIdx) * CAT_GAP + (inFolder ? F_CAT_X - COL_X : 0);
        const y = BAR_Y; // (in a folder too: on the PS3 it only slides left)
        return (
          <div
            key={c.id}
            className="xmb-anim"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: `translate(${x - CAT_ICON / 2}px, ${y - CAT_ICON / 2}px) scale(${on ? 1 : 0.8})`,
              opacity: on ? 1 : inFolder ? 0 : only && !only.includes(c.id) ? 0.2 : 0.7, // (`only`: those a game that's held can be put in)
              width: CAT_ICON,
            }}
          >
            <div className={on ? iconGlow() : undefined}>
              <Icon name={c.icon} size={CAT_ICON} />
            </div>
            <div
              className="xmb-text"
              style={{
                position: "absolute",
                top: CAT_ICON + 4,
                left: -60,
                width: CAT_ICON + 120,
                textAlign: "center",
                fontSize: 17,
                opacity: on && !inFolder ? 1 : 0,
                transition: "opacity 160ms",
              }}
            >
              {c.label}
            </div>
            {/* (what there is to know of it from the others: how a download's getting on) */}
            {note[c.id] && !on && !inFolder && (
              <div className="xmb-text" style={{ position: "absolute", top: CAT_ICON, left: -30, width: CAT_ICON + 60, textAlign: "center", fontSize: 18 }}>
                {note[c.id]}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const PILL_INSET = 0.13; // (each side of a download's glass pill, of the game art's box)

// The glass pill, matched against the PS3's screenshots. Its body is lit as a curved surface by SVG lighting (a light
// above it to the right, a dimmer one below it to the left) over a soft glow round its edge; its glint is a drawn
// crescent inside its right end's top curve, fading to its tips (layered, each shorter), blended with what's behind it
// so it's a reflection rather than white. Drawn in a 160×100 box (the pill's size, selected).
const STREAK = (() => {
  const P = (r: number, d: number) => [117 + r * Math.sin((d * Math.PI) / 180), 44 - r * Math.cos((d * Math.PI) / 180)];
  return [0, 0.1, 0.2, 0.3, 0.38].map((c) => {
    const [from, to] = [10 + 80 * c, 90 - 80 * c];
    const outer: number[][] = [],
      inner: number[][] = [];
    for (let k = 0; k <= 24; k++) {
      const d = from + ((to - from) * k) / 24;
      outer.push(P(32, d));
      inner.unshift(P(32 - 7 * Math.sin((Math.PI * k) / 24), d));
    }
    return "M" + [...outer, ...inner].map((pt) => pt.map((v) => v.toFixed(1)).join(",")).join("L") + "Z";
  });
})();
const STREAK_OPACITY = (0.9 * 1.3) / STREAK.length;

/** The glass pill's filters, defined once for every pill (rendered once, at the XMB's root). */
function GlassDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <filter id="xmb-glass" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="b" />
          <feSpecularLighting in="b" surfaceScale="3" specularConstant=".4" specularExponent="18" lightingColor="#fff" result="s">
            <fePointLight x="150" y="-40" z="90" />
          </feSpecularLighting>
          <feComposite in="s" in2="SourceAlpha" operator="in" result="si" />
          <feSpecularLighting in="b" surfaceScale="3" specularConstant=".28" specularExponent="8" lightingColor="#fff" result="s2">
            <fePointLight x="40" y="140" z="40" />
          </feSpecularLighting>
          <feComposite in="s2" in2="SourceAlpha" operator="in" result="s2i" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="b2" />
          <feComposite in="SourceAlpha" in2="b2" operator="out" result="edge" />
          <feColorMatrix in="edge" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .64 0" result="rim" />
          <feMerge>
            <feMergeNode in="rim" />
            <feMergeNode in="s2i" />
            <feMergeNode in="si" />
          </feMerge>
        </filter>
        <filter id="xmb-glass-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="xmb-glass-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
    </svg>
  );
}

/** How far a game's download has got, along the bottom of its picture: green as it goes, white while it waits, red if it's failed. */
const ArtProgress = ({ percent, failed, still }: { percent: number; failed: boolean; still: boolean }) => (
  <div style={{ position: "absolute", zIndex: 1, left: 6, right: 6, bottom: 6, height: 7, borderRadius: 4, overflow: "hidden", background: "rgba(0,0,0,.65)", boxShadow: "0 0 0 1px rgba(255,255,255,.35)" }}>
    <div style={{ height: "100%", width: failed ? "100%" : `${percent}%`, background: failed ? "#d8322a" : still ? "rgba(255,255,255,.7)" : "linear-gradient(#a6e36b, #4fae2c)", transition: "width 600ms ease-out" }} />
  </div>
);

function GlassPill({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 160 100"
      preserveAspectRatio="none"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", opacity: on ? 1 : 0.85 }}
    >
      <rect x="1" y="1" width="158" height="98" rx="49" fill="rgba(255,255,255,.03)" />
      <rect x="1" y="1" width="158" height="98" rx="49" fill="#fff" filter="url(#xmb-glass)" />
      <rect x="1" y="1" width="158" height="98" rx="49" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth=".8" />
      {STREAK.map((d) => (
        <g key={d} style={{ mixBlendMode: "soft-light" }}>
          <path d={d} fill="#fff" opacity={STREAK_OPACITY * 0.6} filter="url(#xmb-glass-glow)" />
          <path d={d} fill="#fff" opacity={STREAK_OPACITY} filter="url(#xmb-glass-soft)" />
        </g>
      ))}
    </svg>
  );
}
const PRELOAD = 15; // rows either side of the selection whose pictures are got ready (preloadImage)
/** A game's logo (Theme Settings > Game Icons: Logo), drawn whole and see-through rather than as capsule art. */
const logoOf = (item: Item) => (item.download || getSettings().gameArt === "logo" ? (item.game?.logo ?? item.logo) : undefined); // (a download's always)
/** Landscape art to draw an item with (a game's, or a soundtrack's), if any. */
const artOf = (item: Item) => logoOf(item) ?? item.game?.icon ?? item.art;

/** A small picture of an item: its glyph, or a game's landscape art. */
function ItemIcon({ item, size }: { item: Item; size: number }) {
  if (item.cover) {
    return (
      <div style={{ width: size, height: size }}>
        <FallbackImg srcs={item.cover} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 2 }} fallback={<GameTile name="" />} />
      </div>
    );
  }
  const logos = logoOf(item);
  const art = logos ?? item.game?.icon ?? item.art; // (artOf, the logo setting read once)
  if (art) {
    return (
      <div style={{ width: size * 2, height: size }}>
        {logos ? (
          <LogoImg srcs={logos} style={{ width: "100%", height: "100%" }} fallback={<GameTile name="" />} />
        ) : (
          <FallbackImg srcs={art} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 2 }} fallback={<GameTile name="" />} />
        )}
      </div>
    );
  }
  // (a friend's, in the strip beside an open folder: their avatar)
  if (item.friend)
    return (
      <div style={{ width: size, height: size }}>
        <Avatar srcs={[item.friend.avatarFull, item.friend.avatar]} />
      </div>
    );
  if (item.folderCover) return <MusicFolderArt srcs={item.folderCover} size={size} />;
  return <Icon name={item.icon ?? "info"} size={size} badge={item.badge} />;
}

/** Inside a folder: the column it was opened from, as small dimmed icons, with the opened item beside it. */
function ParentColumn({ items, sel, inFolder, from: origin }: { items: Item[]; sel: number; inFolder: boolean; from?: (it: Item, d: number) => Box }) {
  const from = Math.max(0, sel - 5);
  const cls = origin ? "xmb-anim xmb-travel" : "xmb-anim";
  return (
    <>
      {items.slice(from, sel + 8).map((it, k) => {
        const d = from + k - sel;
        const box = stripBox(it, d, inFolder);
        const at: [number, number] = [box.cx - box.w / 2, box.cy - box.h / 2];
        // Opening a folder, each icon slides (and shrinks a little) here from where it was in the column.
        const enter = origin ? travel(box, origin(it, d), at) : {};
        if (d === 0) {
          return (
            <div key={it.id} className={cls} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${at[0]}px, ${at[1]}px)`, ...enter }}>
              <div className={iconGlow()}>
                <ItemIcon item={it} size={box.h} />
              </div>
              {hasOrb(it) && <Orb x={box.w / 2 + orbAt(box.h).x} y={box.h / 2 + orbAt(box.h).y} />}
              {/* The arrow: the list on the right is inside this item */}
              <div
                style={{
                  position: "absolute",
                  left: F_OPEN_X + 89 - at[0],
                  top: box.h / 2 - 8,
                  width: 0,
                  height: 0,
                  borderTop: "8px solid transparent",
                  borderBottom: "8px solid transparent",
                  borderRight: "13px solid rgba(255,255,255,.9)",
                  filter: "drop-shadow(0 0 4px rgba(255,255,255,.6))",
                }}
              />
            </div>
          );
        }
        return (
          <div
            key={it.id}
            className={cls}
            style={{ position: "absolute", left: 0, top: 0, opacity: F_STRIP_OPACITY, transform: `translate(${at[0]}px, ${at[1]}px)`, ...enter }}
          >
            <ItemIcon item={it} size={box.h} />
          </div>
        );
      })}
    </>
  );
}

// Folders opening and closing: the same items travel between the column and the strip beside the open folder
const FOLDER_MS = 260; // the slide (on the PS3 most of it is over in ~130ms; it has settled by ~270ms)
const FOLDER_IN_DELAY_MS = 230; // a folder's contents fade in once the slide has (nearly) settled

/** Where an item's icon is drawn: its centre and width. */
type Box = { cx: number; cy: number; w: number; h: number };

/** An item's icon in a column, d rows from the selection (as Row draws it). */
function columnBox(item: Item, d: number, inFolder: boolean): Box {
  const art = !!artOf(item);
  const on = d === 0;
  const w = art ? (on ? GAME_W_SEL : GAME_W) : item.cover ? (on ? COVER_SEL : COVER) : on ? GLYPH_SEL : GLYPH;
  const h = art ? Math.round(w * ratio) : w;
  const left = (inFolder ? F_COL_X : COL_X) - w / 2;
  return { cx: left + w / 2, cy: rowTop(d, inFolder) + h / 2, w, h };
}

/**
 * An item's icon in the strip beside an open folder (d = 0 is the open folder), the column it was in having been
 * laid out in a folder or not. As on the PS3 each stays at the height it had there: the column only slides left.
 */
function stripBox(item: Item, d: number, inFolder: boolean): Box {
  const wide = !item.cover && !!artOf(item); // (landscape art: drawn twice as wide as high)
  // The open folder keeps its size (landscape art: as an unselected game's, clear of the arrow); the rest shrink a little.
  const h = d === 0 ? (wide ? GAME_W / 2 : GLYPH_SEL) : F_PARENT_ICON;
  return { cx: d === 0 ? F_OPEN_X : F_PARENT_X, cy: columnBox(item, d, inFolder).cy, w: wide ? h * 2 : h, h };
}

/**
 * Styles that start an element whose icon is drawn at `here` (the element translated to `at`) with that icon at `there`
 * instead, moved and scaled, from where xmb-travel eases it to where it's drawn (from `opacity`, if given).
 */
function travel(here: Box, there: Box, at: [number, number], opacity?: number): Record<string, string | number> {
  const k = there.w / here.w;
  const x = there.cx - k * (here.cx - at[0]);
  const y = there.cy - k * (here.cy - at[1]);
  return { "--from": `translate(${x}px, ${y}px) scale(${k})`, ...(opacity !== undefined ? { "--from-o": opacity } : {}) };
}

function rowTop(d: number, inFolder: boolean, zoom = false, games = false): number {
  // (games at full size: close together, the selected one's centre where it was)
  if (zoom && games) return SEL_TOP + ((GAME_W_SEL - ZOOM_GAME) * ratio) / 2 + d * ZOOM_GAME_ROW;
  // Every row the same size, evenly apart: the selected one's centre where it was (its description beside its name).
  if (inFolder && zoom) return F_SEL_TOP + (COVER_SEL - ZOOM_COVER) / 2 + d * ZOOM_ROW;
  if (inFolder) {
    // A plain list centred on the selection (no category bar to climb over).
    if (d === 0) return F_SEL_TOP;
    return d > 0 ? F_SEL_TOP + BELOW + (d - 1) * ROW : F_SEL_TOP - 39 - -d * ROW;
  }
  if (d === 0) return SEL_TOP;
  // Items after the selection sit below it; items before it climb above the category bar.
  if (d > 0) return SEL_TOP + BELOW + (d - 1) * ROW;
  return BAR_Y - ABOVE - GLYPH / 2 - (-d - 1) * ROW;
}

/** A game that's been picked up, to be put in another column. */
interface Carry {
  item: Item;
  from: GameColumn;
  to: GameColumn; // the one it's over
  x: number; // where along it was lifted from
  was: { catIdx: number; stack: Level[] }; // what was open, for putting it back
  landing?: true; // put down: settling into its place
}
const LAND_MS = 230; // (.xmb-land; its row fades in under it meanwhile)

/** The games moved, with this one in another column (its own: in none). */
function movedAs(moved: Settings["movedGames"], appid: number, to: GameColumn): Settings["movedGames"] {
  const { [appid]: _was, ...rest } = moved;
  return to === "game" ? rest : { ...rest, [appid]: to };
}
/** The columns with a place for the game held in the one it's over, even if it wouldn't be listed there itself (it's not installed, say). */
function withHeld(cats: Category[], { item, to }: Carry): Category[] {
  const id = `${to}:${item.game!.appid}`;
  return cats.map((c) => {
    if (c.id !== to || c.items.some((it) => it.id === id)) return c;
    const at = c.items.findIndex((it) => it.game);
    const i = at < 0 ? c.items.length : at;
    return { ...c, items: [...c.items.slice(0, i), { ...item, id }, ...c.items.slice(i)] };
  });
}

/** The game that's held: raised off the list where the selection is, swaying a little, the columns going by under it. */
function HeldGame({ carry: { item, from, to, x, landing }, column }: { carry: Carry; column: string }) {
  const h = Math.round(GAME_W_SEL * ratio);
  const at = GAME_COLUMNS.indexOf(to);
  const logos = logoOf(item);
  const arrow = (back: boolean) => (
    <svg className="xmb-pulse" viewBox="0 0 12 20" width={12} height={20} style={{ position: "absolute", top: h / 2 - 10, left: back ? -34 : GAME_W_SEL + 22, opacity: landing || !GAME_COLUMNS[at + (back ? -1 : 1)] ? 0 : 1 }}>
      <path d={back ? "M11 1L1 10l10 9z" : "M1 1l10 9-10 9z"} fill="#fff" />
    </svg>
  );
  return (
    <>
      <div style={{ position: "absolute", left: COL_X - GAME_W_SEL / 2, top: SEL_TOP, zIndex: 3 }}>
        <div className={landing ? "xmb-land" : "xmb-lift"} style={{ width: GAME_W_SEL, height: h, ["--from" as string]: `${x - COL_X}px` }}>
          <div className={landing ? undefined : "xmb-sway"} style={{ width: "100%", height: "100%" }}>
            {logos ? (
              <LogoImg srcs={logos} style={{ width: "100%", height: "100%", filter: "drop-shadow(0 16px 10px rgba(0,0,0,.55))" }} fallback={<GameTile name={item.label} />} />
            ) : (
              <FallbackImg srcs={item.game!.icon} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 3, boxShadow: "0 18px 22px rgba(0,0,0,.55), 0 0 20px rgba(255,255,255,.3)" }} fallback={<GameTile name={item.label} />} />
            )}
          </div>
        </div>
        {arrow(true)}
        {arrow(false)}
        {!landing && (
          <div className="xmb-text" style={{ position: "absolute", left: GAME_W_SEL + 52, top: h / 2 - 27, whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 23 }}>{item.label}</div>
            <div style={{ fontSize: 15, opacity: 0.85, marginTop: 3 }}>{to === from ? "Choose a category" : `Move to ${column}`}</div>
          </div>
        )}
      </div>
      {!landing && (
        <div className="xmb-text xmb-enter" style={{ position: "absolute", left: 0, right: 0, top: 742, display: "flex", justifyContent: "center", gap: 46, fontSize: 18 }}>
          <Hint b="face-dn">Place</Hint>
          <Hint b="face-rt">Cancel</Hint>
        </div>
      )}
    </>
  );
}

/** Has an item's picture fetched and decoded, before it's shown. */
function readyPicture(it: Item | undefined) {
  if (!it) return;
  const logos = logoOf(it);
  if (logos) makeLogo(logos);
  else preloadImage(artOf(it) ?? it.cover);
}

const JUMP_ROWS = 9; // the most a jump passes: the screen's full either side of the selection
const JUMP_MS = 340; // (.xmb-jump)

/**
 * A jump along a list: only the rows on screen are there, so those gone to would just appear. It's laid out with what's
 * between cut down to a screenful: shown first as it was, with those gone to waiting off the end of it, and then moved, so the
 * ones slide away and the others on, as for a step. Gives the rows to show, and how far each is from the selection.
 */
function useJump(items: Item[], sel: number, reach: (d: number) => boolean) {
  const last = useRef({ items, sel });
  const [jump, setJump] = useState<{ from: number; to: number; gone: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const was = last.current;
  const now = was.items === items && Math.abs(sel - was.sel) > 1 ? { from: was.sel, to: sel, gone: false } : jump?.to === sel && was.items === items ? jump : null;
  useLayoutEffect(() => {
    last.current = { items, sel };
    if (!now) return void (jump && setJump(null));
    if (now.gone) return;
    void root.current?.offsetHeight; // (where they start from has to have been laid out, to be moved from)
    setJump({ ...now, gone: true });
  }, [items, sel]);
  useEffect(() => {
    if (!jump) return;
    const t = setTimeout(() => setJump(null), JUMP_MS + 60);
    return () => clearTimeout(t);
  }, [jump]);

  const rows: { i: number; d: number }[] = [];
  if (!now) {
    let from = sel;
    while (from > 0 && reach(from - 1 - sel)) from--;
    for (let i = from; i < items.length && (i <= sel || reach(i - sel)); i++) rows.push({ i, d: i - sel });
    return { rows, root, jumping: false };
  }
  const way = Math.sign(now.to - now.from);
  const passed = Math.min(JUMP_ROWS, Math.abs(now.to - now.from));
  const cut = Math.abs(now.to - now.from) - passed;
  // (steps from where it was, the way it's going; past the middle, those cut are skipped)
  const middle = Math.floor(passed / 2);
  for (let step = -JUMP_ROWS - 1; step <= passed + JUMP_ROWS + 1; step++) {
    const i = now.from + way * (step > middle ? step + cut : step);
    const before = way * step;
    const after = way * (step - passed);
    if (items[i] && (reach(before) || reach(after))) rows.push({ i, d: now.gone ? after : before });
  }
  if (way < 0) rows.reverse(); // (in their own order, as when it's done)
  return { rows, root, jumping: true };
}

function Column({
  items,
  sel,
  inFolder,
  hideValues,
  hideText,
  dimProgress,
  zoom = false,
  motion,
  held,
  raised = false,
  solo = false,
  empty = "There are no items",
}: {
  raised?: boolean; // the selected one stands out (a little larger), the others faded back
  solo?: boolean; // only the selected row shows (the music player's over its song)
  empty?: string;
  items: Item[];
  sel: number;
  inFolder: boolean;
  hideValues?: boolean;
  hideText?: boolean; // no description under any row (a side panel's open)
  dimProgress?: boolean; // the percentages faded, for the menu over them
  zoom?: boolean; // every row at full size (a trophy's Sort By selected)
  motion?: "open" | "close" | null;
  held?: string; // the one picked up: its place is left empty (HeldGame draws it)
}) {
  const x = inFolder ? F_COL_X : COL_X;
  // The pictures of the rows a few moves away fetched and decoded meanwhile, so they're ready as they slide on.
  // (logos made newest first: the nearest asked for last)
  useEffect(() => {
    for (let d = PRELOAD; d >= 0; d--)
      for (const it of d ? [items[sel - d], items[sel + d]] : [items[sel]]) readyPicture(it);
  }, [items, sel]);
  // Only the rows on screen, and one or two just off it either side: those slide on as the list moves, rather than
  // fading in where they land (rows are closer together in a folder, so more fit above the selection there).
  const games = zoom && items.some((it) => it.game || it.folderArt);
  const near = (d: number) => {
    const top = rowTop(d, inFolder, zoom, games);
    return top > -2 * ROW - GAME_W && top < STAGE_H + ROW;
  };
  const { rows, root, jumping } = useJump(items, sel, near);
  if (!items.length) {
    // (in the column, where the first item would be: centred under the category, just below the bar)
    return (
      <div
        className="xmb-text"
        style={{ position: "absolute", left: x, top: SEL_TOP, transform: "translateX(-50%)", fontSize: 22, opacity: 0.8, whiteSpace: "nowrap" }}
      >
        {empty}
      </div>
    );
  }
  return (
    <div ref={root} className={jumping ? "xmb-jump" : undefined}>
      {rows.map(
        ({ i, d }) =>
          items[i].id !== held && (
            <div key={items[i].id} style={{ opacity: solo && d !== 0 ? 0 : !raised || d === 0 ? 1 : items[i].friend ? 0.65 : 0.25, transition: "opacity 220ms ease-out" }}>
              <Row item={items[i]} d={d} x={x} room={roomFor(items[sel])} inFolder={inFolder} hideValue={hideValues} hideText={hideText} dimProgress={dimProgress} zoom={zoom} games={games} motion={motion} sliding={jumping} raised={raised && d === 0} bare={raised && d !== 0} />
            </div>
          ),
      )}
    </div>
  );
}

// The PS3's grid of pictures (a folder of screenshots): three to a row, the selected one larger and framed with its
// name in a box under it; the selected row stays level with the open folder, the rest scrolling past it.
const GRID_COLS = 3;
const GRID_X = 420; // the first column's centre
const GRID_STEP_X = 265; // (room for the selected one beside the others, not over them)
const GRID_W = 210; // a picture (taller than 16:9, as the PS3's: the sides are cropped)
const GRID_H = 150;
const GRID_SEL = 1.3; // the selected one, this much larger
const GRID_CY = 373; // the selected row's centre (level with the open folder)
const GRID_STEP_Y = 192;
const GRID_LABEL = 62; // the space the selected one's name takes under its row
const GRID_REACH = GRID_H + GRID_STEP_Y + GRID_LABEL; // how far off screen a row's centre is still drawn

/**
 * A picture in the grid: Steam's thumbnail at once (200 wide: blurred at this size), the screenshot itself over it once
 * loaded. That's only asked for once its row is near the selection (the rows just off screen keep the thumbnail), as
 * each is a full-size image to download and decode; once loaded it stays.
 */
function GridPicture({ item, near }: { item: Item; near: boolean }) {
  const [full, setFull] = useState(false);
  const wanted = useRef(false);
  wanted.current ||= near;
  const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  return (
    <>
      <FallbackImg srcs={item.art ?? [item.picture!]} style={fill} />
      {item.picture && wanted.current && (
        <img
          src={item.picture}
          decoding="async"
          draggable={false}
          onLoad={() => setFull(true)}
          style={{ ...fill, opacity: full ? 1 : 0, transition: "opacity 200ms" }}
        />
      )}
    </>
  );
}

function PictureGrid({ items, sel, motion }: { items: Item[]; sel: number; motion?: "open" | "close" | null }) {
  const entered = useRef(motion === "open" ? "xmb-enter-late" : "xmb-enter").current;
  const selRow = Math.floor(sel / GRID_COLS);
  const cy = (row: number) => GRID_CY + (row - selRow) * GRID_STEP_Y + (row > selRow ? GRID_LABEL : 0);
  const cur = items[sel];
  const selCx = GRID_X + (sel % GRID_COLS) * GRID_STEP_X;
  return (
    <div className={entered} style={{ position: "absolute", inset: 0 }}>
      {items.map((it, i) => {
        const row = Math.floor(i / GRID_COLS);
        const y = cy(row);
        // Only the rows on screen, and one move's worth either side: those slide on as the grid moves, rather than
        // appearing where they land.
        if (y < -GRID_REACH || y > STAGE_H + GRID_REACH) return null;
        const on = i === sel;
        const x = GRID_X + (i % GRID_COLS) * GRID_STEP_X;
        return (
          <div
            key={it.id}
            className="xmb-anim"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: GRID_W,
              height: GRID_H,
              transform: `translate(${x - GRID_W / 2}px, ${y - GRID_H / 2}px) scale(${on ? GRID_SEL : 1})`,
              transformOrigin: "50% 50%",
              zIndex: on ? 1 : 0,
              borderRadius: 4,
              overflow: "hidden",
              background: "rgba(0,0,0,.35)",
              border: on ? "2px solid rgba(255,255,255,.85)" : "1px solid rgba(255,255,255,.35)",
              boxShadow: on ? `${pictureGlow().tile}, 0 4px 14px rgba(0,0,0,.5)` : "0 3px 10px rgba(0,0,0,.4)",
              opacity: on ? 1 : 0.85,
            }}
          >
            <GridPicture item={it} near={Math.abs(row - selRow) <= 1} />
          </div>
        );
      })}
      {cur && (
        <div
          key={cur.id}
          className="xmb-enter"
          style={{
            position: "absolute",
            left: selCx - (GRID_W * GRID_SEL) / 2,
            width: GRID_W * GRID_SEL,
            top: GRID_CY + (GRID_H * GRID_SEL) / 2 + 8,
            padding: "6px 12px",
            boxSizing: "border-box",
            borderRadius: 6,
            background: "rgba(0,0,0,.45)",
            border: "1px solid rgba(255,255,255,.15)",
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          <div className="xmb-text" style={{ fontSize: 17, ...CLIP, textOverflow: "ellipsis" }}>
            {cur.label}
          </div>
          {cur.sub && (
            <div className="xmb-text" style={{ fontSize: 13, opacity: 0.8, marginTop: 2, ...CLIP, textOverflow: "ellipsis" }}>
              {cur.sub}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({
  item,
  d,
  x,
  room = 0,
  inFolder,
  hideValue,
  raised,
  bare,
  hideText,
  dimProgress,
  zoom = false,
  games,
  motion,
  sliding,
}: {
  item: Item;
  d: number;
  x: number;
  room?: number; // (the selected one is larger than most: how far the others make way)
  inFolder: boolean;
  hideValue?: boolean;
  raised?: boolean;
  bare?: boolean;
  hideText?: boolean;
  dimProgress?: boolean;
  zoom?: boolean;
  games?: boolean; // (at full size, among games)
  motion?: "open" | "close" | null;
  sliding?: boolean; // come on in a jump: from off the screen, so it needn't fade in
}) {
  // How a row came on is kept, not worked out again as the folder finishes opening or closing (which would start a new
  // animation over: the fade-in, the whole column blinking); once played it's dropped, so it can't be played again.
  const [entered, setEntered] = useState(motion === "open" ? "xmb-enter-late" : motion === "close" ? "xmb-travel" : sliding ? "" : "xmb-enter");
  const from = useRef<Record<string, string | number>>();
  if (item.friend) return <FriendRow friend={item.friend} me={!!item.me} notice={!!item.notice} d={d} x={x} inFolder={inFolder} hideExtras={!!hideValue} raised={!!raised} bare={!!bare} />;
  const on = d === 0;
  const logos = logoOf(item);
  const art = logos ?? item.game?.icon ?? item.art; // (artOf, the logo setting read once)
  const isGame = !!art;
  const logo = !!logos;
  const listed = item.trophies !== undefined || !!item.groupProgress || !!item.download; // (a Trophy Collection entry: its progress beside it; a download's under it)
  const cover = item.cover;
  const musicFolder = item.icon === "musicFolder" && !!item.children;
  const boxSize = musicFolder ? MUSIC_FOLDER_SEL : GLYPH_SEL; // (what a glyph is drawn in, at its largest)
  const w = zoom
    ? isGame
      ? ZOOM_GAME
      : cover
        ? ZOOM_COVER
        : ZOOM_GLYPH
    : isGame
      ? on
        ? GAME_W_SEL
        : GAME_W
      : cover
        ? on
          ? item.song
            ? SONG_SEL
            : COVER_SEL
          : COVER
        : musicFolder
          ? on
            ? MUSIC_FOLDER_SEL
            : MUSIC_FOLDER
          : on
            ? GLYPH_SEL
            : GLYPH;
  // The settings disc is a small bullet on the PS3: drawn smaller, centred in the usual icon box
  // (so the row keeps its height and stays level with the ◀ and the side panels).
  const glyphSel = item.icon === "setting" ? SETTING_SEL : boxSize;
  const glyph = item.icon === "setting" ? (on || zoom ? SETTING_SEL : SETTING) : w;
  const hgt = isGame ? Math.round(w * ratio) : w;
  const iconLeft = x - w / 2; // (columns centre their icons, game art too)
  // Game art and covers are drawn at their selected size and scaled down, rather than resized: a scale animates
  // with the move (on the GPU), where a new width and height must be laid out each frame, which falls behind the
  // move on the Deck (a game just left would slide over the next while still large).
  const picture = isGame || !!cover;
  const coverSel = item.song ? SONG_SEL : COVER_SEL;
  const wSel = isGame ? GAME_W_SEL : coverSel;
  const hSel = isGame ? Math.round(GAME_W_SEL * ratio) : coverSel;
  const scale = w / wSel;
  const edge = item.download ? 0.5 - PILL_INSET : 0.5; // (art's right edge, from its centre: a download's pill is narrower)
  const textLeft = isGame ? x + wSel * edge + 22 : x + (cover ? coverSel : boxSize) / 2 + (musicFolder ? 22 : 36);
  const textShift = isGame ? `translateX(${(w - wSel) * edge}px)` : undefined;
  // (a larger selected one is centred where a glyph would be)
  const top = rowTop(d, inFolder, zoom, games) + (d > 0 ? room : -room);
  const coming = item.game && progressOf(item.game.appid); // (its download, if it has one)
  const sub = item.game ? describeGame(item.game) : (item.description ?? item.sub);
  const choice = hideValue
    ? undefined
    : (item.choices?.options.find((o) => o.value === item.choices!.current()) ?? (item.value ? { value: "", label: item.value } : undefined));
  // (Game art stays bright either side of the selection, as on the PS3: only its title goes; other items dim.)
  const opacity = on ? 1 : isGame || zoom ? 0.9 : d < 0 ? 0.55 : 0.8;
  // A folder opening, its contents fade in once the column has slid aside; closing, the column it was in
  // grows back out of the strip, each item from its small icon there.
  const cls = `xmb-anim ${entered}`;
  // (Where it grows from is kept from when it came, as `entered` is: moved on meanwhile, the selection changing, it
  // would otherwise jump to growing from another place in the strip, the selected one's, drawn large over the list.)
  const back =
    entered === "xmb-travel"
      ? (from.current ??= travel({ cx: iconLeft + w / 2, cy: top + hgt / 2, w, h: hgt }, stripBox(item, d, inFolder), [0, top], F_STRIP_OPACITY))
      : {};

  return (
    <div
      className={cls}
      style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${top}px)`, opacity: item.unavailable ? opacity * 0.4 : opacity, ...back }}
      onAnimationEnd={(e) => e.target === e.currentTarget && setEntered("")}
    >
      <div
        className="xmb-anim"
        style={
          picture
            ? { position: "absolute", left: x - wSel / 2, top: 0, width: wSel, height: hSel, transform: `scale(${scale})`, transformOrigin: "50% 0" }
            : {
                // A glyph too: drawn at its selected size in the selected box and scaled about its centre, so it grows
                // and shrinks with the move (a new size would only be drawn at once, the icon snapping to it).
                position: "absolute",
                left: x - boxSize / 2,
                top: 0,
                width: boxSize,
                height: boxSize,
                transform: `translateY(${(w - boxSize) / 2}px) scale(${glyph / glyphSel})`,
              }
        }
      >
        {coming && <ArtProgress percent={coming.percent} failed={coming.state === "failed"} still={coming.state === "paused" || coming.state === "waiting"} />}
        {logo && item.download ? (
          // A download's logo in a glass pill, as the PS3's Download Management showed them.
          <div className="xmb-pill">
            <GlassPill on={on} />
            <LogoImg srcs={art!} style={{ position: "absolute", inset: "12% 13%", width: "74%", height: "76%" }} fallback={<GameTile name={item.label} />} />
          </div>
        ) : logo ? (
          // (its shadow drawn in: only the selected one's glow is a filter)
          <LogoImg
            srcs={art!}
            style={{ width: "100%", height: "100%", filter: on && glows() ? "drop-shadow(0 0 12px rgba(255,255,255,.35))" : undefined }}
            fallback={<GameTile name={item.label} />}
          />
        ) : item.folderArt ? (
          <FolderArt srcs={art!} on={on} icon={item.icon} />
        ) : picture ? (
          <FallbackImg
            srcs={isGame ? art! : cover!}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: (isGame ? 3 : 2) / scale,
              // (a cover's shadow follows its shape, for a picture that's see-through: the padlock's glass tile)
              ...(isGame
                ? { boxShadow: on ? pictureGlow().box : `0 ${2 / scale}px ${8 / scale}px rgba(0,0,0,.4)` }
                : { filter: on ? pictureGlow().cover : `drop-shadow(0 ${2 / scale}px ${4 / scale}px rgba(0,0,0,.4))` }),
            }}
            fallback={<GameTile name={item.label} />}
          />
        ) : (
          <div
            className={on ? iconGlow() : undefined}
            style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            {item.folderCover ? <MusicFolderArt srcs={item.folderCover} size={glyphSel} /> : item.playing ? <NowPlayingRing size={glyphSel} paused={item.playing === "paused"} /> : <Icon name={item.icon ?? "info"} size={glyphSel} badge={item.badge} />}
          </div>
        )}
        {item.game && <RunMark appid={item.game.appid} scale={scale} height={hgt} />}
      </div>
      {hasOrb(item) && <Orb x={x + orbAt(w).x} y={hgt / 2 + orbAt(w).y} />}
      {item.mine && <Diamond x={x - w / 2 - (on ? 24 : 20)} y={hgt / 2} size={on ? 12 : 9} ease="left 190ms ease-out, top 190ms ease-out" />}
      {/* Same timing as the icon (xmb-anim), so the text moves and resizes in step with the art. A game's title shows
          only while it's selected, as on the PS3 (its art says which it is). */}
      <div
        className="xmb-anim"
        style={{
          position: "absolute",
          left: textLeft,
          top: 0,
          height: hgt,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          whiteSpace: "nowrap",
          opacity: isGame && !on && !listed ? 0 : 1, // (the Trophy Collection names every game, and a game's groups)
          transform: textShift,
        }}
      >
        {/* (with a value beside it, only as far as the value's column: a longer name scrolls while it's selected) */}
        {/* (a trophy's cup before its name, as on the PS3: dimmed until it's earned) */}
        {/* (what's playing: its artist and album over its title, as on the PS3) */}
        {item.playing && <div className="xmb-text" style={{ fontSize: on ? 17 : 14, opacity: 0.85 }}>{item.label}</div>}
        {item.song && on && <div className="xmb-text" style={{ fontSize: 17, opacity: 0.9 }}>{item.song}</div>}
        <div style={{ display: "flex", alignItems: "center", gap: on ? 8 : 6 }}>
          {item.trophy && <Cup tier={item.trophy.tier} size={zoom ? 20 : on ? 22 : 17} dim={!item.trophy.earned} />}
          <Marquee
            text={item.playing ? (item.sub ?? "") : item.label}
            on={on}
            className={on ? "xmb-text xmb-pulse" : "xmb-text"}
            style={{
              fontSize: zoom ? 22 : on ? 25 : 20,
              maxWidth: listed ? TROPHY_RIGHT - TROPHY_W - textLeft - VALUE_GAP : choice ? VALUE_X - textLeft - VALUE_GAP : 760,
              transition: "font-size 190ms cubic-bezier(.2,.7,.3,1)",
            }}
          />
        </div>
        {(on || item.download) && !sub && item.game && (
          <div style={{ marginTop: 6 }}>
            <GameBadges game={item.game} />
          </div>
        )}
        {(on || item.download || item.live) && sub && !hideText && !item.playing && (
          // (the selected one's scrolls if it runs off the screen: how much room there is depends on the screen's shape)
          <div style={{ marginTop: 4, opacity: 0.8 }}>
            {on ? (
              <Marquee text={sub} on wrap className="xmb-text" style={{ fontSize: 15, maxWidth: `calc(${STAGE_W - textLeft - DESC_GAP}px + var(--xmb-edge, 0px))` }} />
            ) : (
              <div className="xmb-text" style={{ fontSize: 15, whiteSpace: "pre" }}>
                {sub}
              </div>
            )}
          </div>
        )}
      </div>
      {(item.trophies !== undefined || item.groupProgress) && (
        <div style={{ opacity: dimProgress ? 0.25 : 1, transition: "opacity 200ms ease-out" }}>
          {item.trophies !== undefined && <GameProgress appid={item.trophies} on={on} height={hgt} />}
          {item.groupProgress && <TrophyProgress p={item.groupProgress} on={on} height={hgt} />}
        </div>
      )}
      {/* A setting's current value, in its own column as on the PS3. */}
      {choice && (
        <div
          className="xmb-text"
          style={{
            position: "absolute",
            left: VALUE_X,
            top: 0,
            height: hgt,
            display: "flex",
            alignItems: "center",
            fontSize: on ? 19 : 17,
            opacity: on ? 1 : 0.85,
            whiteSpace: "nowrap",
          }}
        >
          {choice.label ||
            (item.choices!.swatch && (
              <div
                style={{
                  width: SWATCH,
                  height: SWATCH,
                  borderRadius: 2,
                  background: item.choices!.swatch(choice.value),
                  boxShadow: "0 1px 3px rgba(0,0,0,.45)",
                }}
              />
            ))}
        </div>
      )}
    </div>
  );
}

// The PS3's Trophy Collection: how much of each game is earned, at the right; the selected one's bar under it, and a
// platinum trophy beside it once it's all earned.
const TROPHY_RIGHT = 1120;
const DESC_GAP = 12; // a description stops this far short of the screen's edge
const TROPHY_W = 110;

function GameProgress({ appid, on, height }: { appid: number; on: boolean; height: number }) {
  const p = useAchievementProgress(appid);
  const late = useRef(p === undefined); // (not known as its row came on: it fades in, rather than appearing)
  return p ? <TrophyProgress p={p} on={on} height={height} late={late.current} /> : null;
}

function TrophyProgress({ p, on, height, late }: { p: AchievementProgress; on: boolean; height: number; late?: boolean }) {
  const pct = Math.floor((p.achieved / p.total) * 100);
  return (
    <div
      className="xmb-text"
      style={{
        position: "absolute",
        left: TROPHY_RIGHT - TROPHY_W,
        width: TROPHY_W,
        top: 0,
        height,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center", // (centred over where the bar is, selected or not, so it never moves)
        opacity: on ? 1 : 0.85,
        whiteSpace: "nowrap",
        animation: late ? "xmbFade .35s ease-out" : undefined,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: on ? 19 : 17 }}>
        {pct === 100 && <Cup tier="platinum" size={on ? 22 : 18} />}
        {pct} %
      </div>
      {on && (
        // The PS3's bar: clear glass, a pale rim and a sheen along its top, filling with green from the left.
        <div
          style={{
            marginTop: 6,
            width: "100%",
            height: 9,
            boxSizing: "border-box",
            padding: 1,
            borderRadius: 5,
            border: "1px solid rgba(255,255,255,.55)",
            background: "linear-gradient(rgba(255,255,255,.28), rgba(255,255,255,.06) 55%, rgba(255,255,255,.14))",
            boxShadow: "inset 0 1px 1px rgba(255,255,255,.35), 0 0 4px rgba(255,255,255,.18)",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              minWidth: pct ? 4 : 0,
              height: "100%",
              borderRadius: 3,
              background: "linear-gradient(#d4f07a, #9cc934 55%, #84b022)",
              boxShadow: "0 0 3px rgba(156,201,52,.55)",
            }}
          />
        </div>
      )}
    </div>
  );
}

// A friend's row: unselected avatars all but touching (as the PS3's), their name and status just past them; the selected
// one bigger on its card, its name and status bigger too. The status lines up with the name, a game's controller under the dot.
const AVATAR = 50; // friend avatars (unselected / selected)
const AVATAR_SEL = 100;
const CARD_W = 540; // (the card as the PS3's: about 4.7 times as long as it is tall)
const MAIL_W = 30; // messages waiting from them, left of the avatar
const CARD_PAD = 8;
const RAISE = { left: 26, width: 31, height: 28, picture: 25 }; // how much △'s options grow the selected card
const FRIEND_DROP = 6; // (the selected friend a little lower, so its card clears the category label above)
const FRIEND_LIFT = 4; // the selected name and status, raised a little off the card's middle line
const FRIEND_DOT = 17;
const FRIEND_DOT_GAP = 6; // dot to name
const FRIEND_PAD = 22; // a game's controller, under the dot
const PRESENCE_COLOUR: Record<Presence, string> = { ingame: "#7b73f0", online: "#7b73f0", away: "#e8a33a", offline: "#9a9a9a" };

/** The status line under a friend: their game (and what they're doing in it), or Steam's status text. */
const friendStatus = (f: Friend) => (f.presence === "ingame" ? [f.game, f.detail].filter(Boolean).join("  ") : f.presence === "offline" ? lastSignIn(f.detail) : f.detail);

/** Steam's "Last online 3 days ago" said as the PS3 does; anything else it says (just "Offline", with no time) as it is. */
const lastSignIn = (said: string) => said.replace(/^Last online (.+)$/i, (_, ago: string) => `Last Sign-In: ${ago.replace(/\b(?!and\b)[a-z]/g, (c) => c.toUpperCase())}`);

function PresenceDot({ presence, size }: { presence: Presence; size: number }) {
  // (offline, as the PS3's: red with a white cross)
  if (presence === "offline")
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" style={{ flex: "none", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))" }}>
        <circle cx="10" cy="10" r="10" fill="#c4232b" />
        <path d="M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  return <span className="xmb-dot" style={{ width: size, height: size, background: PRESENCE_COLOUR[presence] }} />;
}

/** An image that fades in once loaded (rather than popping in when it arrives). */
function FadeImg({ style, ...rest }: Parameters<typeof FallbackImg>[0]) {
  const [loaded, setLoaded] = useState(false);
  return <FallbackImg {...rest} style={{ ...style, opacity: loaded ? 1 : 0, transition: "opacity 250ms ease-out" }} onLoad={() => setLoaded(true)} />;
}

function Avatar({ srcs }: { srcs: string[] }) {
  return (
    <div className="xmb-avatar" style={{ width: "100%", height: "100%", boxSizing: "border-box" }}>
      <FadeImg
        srcs={srcs.filter(Boolean)}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        fallback={<div style={{ width: "100%", height: "100%", background: "rgba(255,255,255,.18)" }} />}
      />
    </div>
  );
}

/** A friend's colour: their avatar's most vivid shade, brightened; null for a grey avatar (or one that can't be read). */
const avatarColours = new Map<string, Promise<number[] | null>>();
function avatarColour(src: string): Promise<number[] | null> {
  let p = avatarColours.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // (Steam's avatar server allows it; otherwise the pixels can't be read)
      img.onerror = () => resolve(null);
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = 16;
          const g = c.getContext("2d")!;
          g.drawImage(img, 0, 0, 16, 16);
          const px = g.getImageData(0, 0, 16, 16).data;
          // Average weighted towards the vivid pixels, so a coloured subject outweighs a grey background.
          let r = 0,
            gr = 0,
            b = 0,
            w = 0,
            sat = 0;
          for (let i = 0; i < px.length; i += 4) {
            const hi = Math.max(px[i], px[i + 1], px[i + 2]);
            const s = hi ? (hi - Math.min(px[i], px[i + 1], px[i + 2])) / hi : 0;
            const k = s * s * (hi / 255) + 0.002;
            r += px[i] * k;
            gr += px[i + 1] * k;
            b += px[i + 2] * k;
            w += k;
            sat += s;
          }
          if (sat / 256 < 0.12) return resolve(null);
          const top = Math.max(r, gr, b) / w || 1;
          resolve([r, gr, b].map((v) => Math.round(((v / w) * 220) / top)));
        } catch {
          resolve(null);
        }
      };
      img.src = src;
    });
    avatarColours.set(src, p);
  }
  return p;
}

function useAvatarColour(src: string) {
  const [rgb, setRgb] = useState<number[] | null>(null);
  useEffect(() => {
    let live = true;
    if (src) avatarColour(src).then((c) => live && setRgb(c));
    return () => {
      live = false;
    };
  }, [src]);
  return rgb;
}

/** A friend's (or your) Steam level, as known right now: Steam's own, else as last read. */
function useLevel(f: Friend, me: boolean) {
  const mine = useProfile();
  const theirs = useFriendProfile(f.steamid).profile;
  if (me) return myMiniProfile()?.level ?? mine.level;
  return friendMiniProfile(f.steamid)?.level ?? theirs?.level ?? null;
}

/**
 * A Steam friend, drawn like the PS3's friends list: avatar, presence dot and name,
 * with their game or status underneath. The selected friend sits on a card in their
 * colour (their avatar's, or the theme's for a grey one) with a bigger avatar and their
 * Steam level at the top right (or their game's art: System Settings > Friend Card).
 * A mail mark left of the avatar says messages are waiting from them. Selected and unselected are the same elements (just resized
 * and faded), and images fade in as they load, so nothing pops in or reloads.
 */
function FriendRow({
  friend: f,
  me,
  notice,
  d,
  x,
  inFolder,
  hideExtras,
  raised,
  bare,
}: {
  friend: Friend;
  me: boolean;
  notice: boolean; // (a line of Notifications or Chats, not of the friends list)
  d: number;
  x: number;
  inFolder: boolean;
  hideExtras: boolean;
  raised: boolean; // (△'s options are open on it)
  bare: boolean; // (on another's: only pictures and marks are left)
}) {
  const on = d === 0;
  const top = rowTop(d, inFolder);
  const av = on ? AVATAR_SEL : AVATAR;
  // Raised (△), as the PS3's: the card a quarter taller, grown mostly leftwards, the picture with it; the words a
  // little smaller.
  const grow = raised ? RAISE : { left: 0, width: 0, height: 0, picture: 0 };
  const picture = av + grow.picture;
  const textLeft = x + av / 2 + (on ? 13 : 11) + (raised ? 2 : 0);
  const dot = raised ? FRIEND_DOT - 2 : FRIEND_DOT;
  const pad = raised ? FRIEND_PAD - 3 : FRIEND_PAD;
  const status = friendStatus(f);
  const opacity = on ? 1 : d < 0 ? 0.55 : 0.85;
  const cardAt = x - AVATAR_SEL / 2 - CARD_PAD - 2;
  const drop = on ? FRIEND_DROP : 0;
  const cardLeft = cardAt - (raised ? RAISE.left : 0);
  const cardTop = drop - CARD_PAD - (raised ? RAISE.height / 2 + 3 : 0);
  const cardHigh = AVATAR_SEL + CARD_PAD * 2 + (raised ? RAISE.height : 0);
  const ease = "190ms ease-out";
  const avatarRgb = useAvatarColour(f.avatar || f.avatarFull);
  const [s] = useSettings();
  const chosen = me && s.profileColour; // (yours: the colour you've chosen, if you have, near solid as the PS3's)
  const level = useLevel(f, me);
  useInbox(); // (redrawn as messages come and are read)
  const listed = !notice && !f.discord;
  // (a Discord friend's are those heard from Steamcord, kept by their name)
  const mail = notice || me ? 0 : f.discord ? waitingFrom(accountOf(f.name)) : mailFrom(Number(BigInt.asUintN(32, BigInt(f.steamid))));
  const star = listed && s.friendCard === "level";
  const plus = !notice && (me || (listed && level !== null && level >= PLUS_LEVEL));
  // (with a plus, the mail mark goes under it, as on the PS3; yours never has one, so the diamond has that place)

  return (
    <div className="xmb-anim xmb-enter" style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${top}px)`, opacity }}>
      <div
        className="xmb-friend-card"
        style={{
          left: cardLeft,
          top: cardTop,
          width: CARD_W + grow.width,
          height: cardHigh,
          transition: `opacity ${ease}, left ${ease}, top ${ease}, width ${ease}, height ${ease}, background-color 600ms ease-out`,
          opacity: on ? 1 : 0,
          backgroundColor: chosen ? `rgba(${hexRgb(s.profileColour).join(",")}, .85)` : avatarRgb ? `rgba(${avatarRgb.join(",")}, .7)` : undefined,
        }}
      />
      <div className="xmb-anim" style={{ position: "absolute", left: x - av / 2 - (raised ? RAISE.left - 3 : 0), top: drop - (raised ? grow.picture / 2 + 3 : 0), width: picture, height: picture }}>
        <Avatar srcs={[f.avatarFull, f.avatar]} />
      </div>
      <div
        className="xmb-anim"
        style={{
          position: "absolute",
          left: textLeft,
          top: drop - (on ? FRIEND_LIFT : 0),
          height: av,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          whiteSpace: "nowrap",
          opacity: bare ? 0 : 1,
          maxWidth: CARD_W - (textLeft - cardLeft) - (on && star ? 24 : 140),
        }}
      >
        {/* (neither line shrinks to fit the small avatar's height: the status, clipped for its ellipsis, lost its bottom) */}
        <div style={{ display: "flex", flex: "none", alignItems: "center", gap: FRIEND_DOT_GAP }}>
          {f.discord ? (
            // (Discord's mark where Steam's friends have their dot)
            <svg width={FRIEND_DOT * 1.6} height={FRIEND_DOT * 1.6} viewBox="0 0 64 64" style={{ flex: "none", margin: -FRIEND_DOT * 0.3 }}>
              {discordPath}
            </svg>
          ) : (
            <PresenceDot presence={f.presence} size={dot} />
          )}
          <Marquee
            text={f.name}
            on={on}
            className={on ? "xmb-text xmb-pulse" : "xmb-text"}
            style={{ fontSize: raised ? 26 : on ? 29 : 23, transition: `font-size ${ease}` }}
          />
        </div>
        {/* (as the PS3's: lined up with the name, a game's controller under the dot) */}
        {status && (
          <div
            className="xmb-text"
            style={{
              position: "relative",
              display: "flex",
              flex: "none",
              alignItems: "center",
              fontSize: raised ? 15 : on ? 17 : 13,
              opacity: 0.85,
              marginTop: on ? 6 : 0,
              transition: `font-size ${ease}, margin-top ${ease}`,
              marginLeft: dot + FRIEND_DOT_GAP,
            }}
          >
            {f.presence === "ingame" && (
              <span style={{ position: "absolute", left: (dot - pad) / 2 - dot - FRIEND_DOT_GAP, display: "flex" }}>
                <Icon name="game" size={pad} />
              </span>
            )}
            <div style={{ display: "flex", ...CLIP }}>
              <Marquee text={status} on={on} style={{ flex: "0 1 auto" }} />
            </div>
          </div>
        )}
      </div>
      {plus && (
        <PlusMarks on={on} mine={me} edge={on ? cardLeft : x - av / 2} top={on ? cardTop : drop} height={on ? cardHigh : av} />
      )}
      {mail > 0 && (
        <div
          style={{
            position: "absolute",
            left: (on ? cardLeft : x - av / 2) - MAIL_W - (plus ? (on ? 11 : -1) : 4),
            top: drop + (plus ? (on ? 22 : 11) : 0),
            width: MAIL_W,
            height: av,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="mail" size={on ? 30 : 20} />
          {on && (
            <span className="xmb-text" style={{ fontSize: 18 }}>
              {mail}
            </span>
          )}
        </div>
      )}
      {/* Their level: on the selected card only, as the PS3 shows it, and there at once. */}
      {on && star && (raised || !hideExtras) && level !== null && (
        <div style={{ position: "absolute", left: cardLeft, width: CARD_W + grow.width - 18, top: cardTop + CARD_PAD + 2, display: "flex", justifyContent: "flex-end", pointerEvents: "none" }}>
          <div className="xmb-text" style={{ display: "flex", alignItems: "center", gap: 7, fontSize: raised ? 30 : 34, lineHeight: "34px" }}>
            <LevelStar size={raised ? 28 : 32} />
            {level}
          </div>
        </div>
      )}
      {/* Their game's art, faded in and out with the selection (always there, so it never pops). */}
      {!star && f.presence === "ingame" && f.appid > 0 && (
        <div
          style={{
            position: "absolute",
            left: cardLeft + CARD_W - 14 - 120,
            top: FRIEND_DROP + (AVATAR_SEL - 56) / 2,
            opacity: on && !hideExtras ? 1 : 0,
            transition: `opacity ${ease}`,
            pointerEvents: "none",
          }}
        >
          <FadeImg
            srcs={friendGameArt(f)}
            style={{ width: 120, height: 56, objectFit: "cover", borderRadius: 3, boxShadow: "0 2px 8px rgba(0,0,0,.4)", display: "block" }}
          />
        </div>
      )}
    </div>
  );
}

const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * A mini-profile's animated background (as Steam's friends UI shows behind a name), from the card's top right: whole
 * there, fading out as it comes into the card. Faded in once it can play.
 */
function MiniProfileBackground({ srcs }: { srcs: string[] }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="xmb-profile-video" style={{ opacity: playing ? 1 : 0 }}>
      <video autoPlay loop muted playsInline onPlaying={() => setPlaying(true)}>
        {srcs.map((src) => (
          <source key={src} src={src} />
        ))}
      </video>
    </div>
  );
}

/** The PS3's busy indicator: a ring of dots, turning, each fainter than the one ahead of it. */
function Busy({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-16 -16 32 32" className="xmb-busy">
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={0} cy={-11} r={2.6} fill="#fff" opacity={0.15 + (0.85 * i) / 7} transform={`rotate(${i * 45})`} />
      ))}
    </svg>
  );
}

/** The PS3's level star: a plump gold star, a two-handled cup on it. */
function LevelStar({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-1 -0.5 34 32" style={{ flex: "none", filter: "drop-shadow(0 1px 1px rgba(0,0,0,.6))" }}>
      <defs>
        <linearGradient id="xmb-level-star" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6a0" />
          <stop offset=".5" stopColor="#efd024" />
          <stop offset="1" stopColor="#a87f08" />
        </linearGradient>
      </defs>
      <path
        d="M16 .8L21.6 8.8 32 10.8 26 19.6 26 30.4 16 27.6 6 30.4 6 19.6 0 10.8 10.4 8.8z"
        fill="url(#xmb-level-star)"
        stroke="#4d3a00"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M11.4 11h9.4v2.6c0 2.600-1.4 4.100-3.200 4.700v2.900h2.6v3.100h-8.200v-3.100h2.600v-2.900c-1.8-.6-3.200-2.100-3.200-4.700z" fill="#241a02" />
      <path d="M11.6 12.3H9.5c0 2.500 1.300 3.900 3.200 4.200M20.600 12.3h2.1c0 2.500-1.3 3.900-3.200 4.200" fill="none" stroke="#241a02" strokeWidth="1.5" />
    </svg>
  );
}

// The PS3's status bar, measured from its own 1920×1080 screens and scaled by its height (1080 to our 800): a frame of a set
// width running off the screen's right edge, everything in it at a set place, so nothing moves as the time or a count changes.
const BAR = { top: 55, width: 450, short: 304, height: 43, right: 84 }; // (short: with no profile to show; right: the room past the clock)
const CLOCK = 24; // its clock's size
const BAR_SLOT = { plus: 24, avatar: 56, online: 83, message: 154 }; // the middle of each, from the frame's left edge
const BAR_SHADOW = "drop-shadow(4px 3px 1.5px rgba(0,0,0,.45))"; // down and to the right, under its text

interface BarStatus {
  avatar: string; // yours ("": not known, so no profile is shown)
  online: number; // friends online
  message: boolean; // one of them has sent you a message you haven't read
}

function barStatus(): BarStatus {
  const me = loadMe();
  return {
    avatar: me?.avatar || me?.avatarFull || "",
    online: loadFriends().filter((f) => f.presence !== "offline").length,
    message: loadInbox().some((n) => n.kind === "message"),
  };
}


const ABORT_HOLD_MS = 1000; // ○ held this long gives up a launch
const ABORT_HINT_MS = 2000; // that it has to be held is shown once ○'s pressed, and this long after it's let go
const WAIT_CLOCK_MS = 3000; // black this long, waiting for the game's window, before the clock shows

/** A game starting: just the clock, where the status bar's is, its hands going round, and what Steam's doing if it takes a while; ○ held gives it up. */
/** The PS3's startup splash: the screen goes plain black, the text fades in, holds, and goes as it grows towards you. */
function StartupSplash({ text, box }: { text: string; box: ComponentProps<typeof Stage>["box"] }) {
  const over = { position: "absolute", inset: 0 } as const;
  return (
    <div style={{ ...over, pointerEvents: "none" }}>
      <div style={{ ...over, background: "#000", animation: `xmbSplashBlack ${SPLASH_MS}ms linear both` }} />
      <div style={{ ...over, transformOrigin: "50% 50%", animation: `xmbSplash ${SPLASH_MS}ms linear both` }}>
        <Stage box={box}>
          <div
            style={{
              ...over,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: '"XMB Splash"',
              fontSize: text.length > 18 ? 34 : 46, // (a long name still fits)
              whiteSpace: "nowrap",
              color: "#fff",
            }}
          >
            {text}
          </div>
        </Stage>
      </div>
    </div>
  );
}

/** The other startup splash: the PS3's wave turning red (its title and clock taken out of the picture), with your text
 *  where the title was, coming and going as it did, and then the XMB's clock going round. Black at the end. */
function GamebootSplash({ text, now, box }: { text: string; now: Date; box: ComponentProps<typeof Stage>["box"] }) {
  const over = { position: "absolute", inset: 0 } as const;
  return (
    <div style={{ ...over, pointerEvents: "none", background: "#000", animation: "xmbFade 200ms linear both" }}>
      <video src={gamebootVideo} autoPlay muted playsInline style={{ ...over, width: "100%", height: "100%", objectFit: "cover" }} />
      <Stage box={box}>
        <div
          style={{
            ...over,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: '"XMB Splash"',
            fontSize: text.length > 18 ? 34 : 46,
            whiteSpace: "nowrap",
            color: "#fff",
            animation: `xmbGamebootText ${GAMEBOOT_MS}ms linear both`,
          }}
        >
          {text}
        </div>
        <div
          style={{
            position: "absolute",
            right: `calc(${BAR.right}px - var(--xmb-edge, 0px))`,
            top: BAR.top + (BAR.height - CLOCK) / 2,
            color: "#fff",
            animation: "xmbFade 300ms ease-out 2600ms both",
          }}
        >
          <ClockFace now={now} size={CLOCK} spin />
        </div>
      </Stage>
      <div style={{ ...over, background: "#000", animation: `xmbGamebootEnd ${GAMEBOOT_MS}ms linear both` }} />
    </div>
  );
}

function LaunchStatus({ now, step, aborting, gone }: { now: Date; step: LaunchStep | null; aborting: boolean; gone: boolean }) {
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (aborting) return setHint(true);
    const t = setTimeout(() => setHint(false), ABORT_HINT_MS);
    return () => clearTimeout(t);
  }, [aborting]);
  return (
    <div style={{ opacity: gone ? 0 : 1, transition: "opacity 400ms ease-out" }}>
      <div
        style={{
          position: "absolute",
          right: `calc(${BAR.right}px - var(--xmb-edge, 0px))`,
          top: BAR.top + (BAR.height - CLOCK) / 2,
          animation: `xmbFade 300ms ease-out ${LAUNCH_START_MS - 250}ms both`, // (as the bar's own goes)
        }}
      >
        <ClockFace now={now} size={CLOCK} spin />
      </div>
      {step && (
        <div
          className="xmb-text xmb-enter"
          style={{
            position: "absolute",
            right: `calc(${BAR.right + CLOCK + 14}px - var(--xmb-edge, 0px))`,
            top: BAR.top,
            lineHeight: `${BAR.height}px`,
            fontSize: 19,
            textAlign: "right",
            whiteSpace: "nowrap",
          }}
        >
          {step.text}
          {(step.note || step.skip) && (
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -8, fontSize: 15, lineHeight: "22px", opacity: 0.8 }}>
              {step.note}
              {step.skip && <Hint b="face-dn">{steamText("#Button_Skip", "Skip")}</Hint>}
            </div>
          )}
        </div>
      )}
      <AbortHint aborting={aborting} shown={hint || aborting} />
    </div>
  );
}

/** The loading screen again, the XMB having been over it (ingame.ts): the game still to come, ○ held quits it. */
export function StartingScreen({ appid }: { appid: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const box = useStageScale(rootRef);
  const now = useNow(15000, rootRef);
  const [aborting, setAborting] = useState(false);
  useEffect(() => hideFooter(rootRef.current), []);
  useEffect(() => {
    if (!aborting) return;
    const t = setTimeout(() => {
      playSound("back");
      void quitGame(appid);
    }, ABORT_HOLD_MS);
    return () => clearTimeout(t);
  }, [aborting]);
  const hold = (down: boolean) => (e: any) => {
    consume(e);
    if (e?.detail?.button === GamepadButton.CANCEL) setAborting(down);
  };
  return (
    <Focusable
      // @ts-ignore autoFocus exists at runtime
      autoFocus
      noFocusRing
      onButtonDown={hold(true)}
      onButtonUp={hold(false)}
      onCancelButton={consume}
      onOKButton={consume}
      style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000" }}
    >
      <style>{CSS}</style> {/* (the clock's turning: the XMB, whose styles these are, isn't there) */}
      <div ref={rootRef} style={{ position: "absolute", inset: 0 }}>
        <Stage box={box}>
          <LaunchWait now={now} aborting={aborting} under />
        </Stage>
      </div>
    </Focusable>
  );
}

/** Black, the game's window still to come: nothing, unless it's a while, then the clock going round and how to give up. */
function LaunchWait({ now, aborting, under, noClock }: { now: Date; aborting: boolean; under?: boolean; noClock?: boolean }) {
  const [late, setLate] = useState(!!under); // (under the XMB: there already, its clock the XMB's own, in the same place)
  useEffect(() => {
    const t = setTimeout(() => setLate(true), WAIT_CLOCK_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <div
        style={{
          position: "absolute",
          right: `calc(${BAR.right}px - var(--xmb-edge, 0px))`,
          top: BAR.top + (BAR.height - CLOCK) / 2,
          opacity: late && !noClock ? 1 : 0,
          transition: "opacity 400ms ease-out",
        }}
      >
        <ClockFace now={now} size={CLOCK} spin />
      </div>
      <AbortHint aborting={aborting} shown={late || aborting} />
    </>
  );
}

/** At the bottom right of a game starting: ○ held gives it up. */
const AbortHint = ({ aborting, shown }: { aborting: boolean; shown: boolean }) => (
  <CornerHint style={{ opacity: shown ? 1 : 0, transition: "opacity 150ms ease-out" }}>
    {/* (filling as ○'s held) */}
    <span
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(255,255,255,.28)",
        transformOrigin: "0 50%",
        transform: `scaleX(${aborting ? 1 : 0})`,
        transition: `transform ${aborting ? ABORT_HOLD_MS : 150}ms linear`,
      }}
    />
    <span style={{ position: "relative", display: "flex", alignItems: "center", gap: 7 }}>
      <Glyph b="face-rt" size={20} />
      <span>: Hold to abort</span>
    </span>
  </CornerHint>
);

/** Over a game, at the bottom right: what the Steam button does (the PS3's was the PS button). */
const BackToGame = () => (
  <CornerHint>
    <span style={{ padding: "0 7px", borderRadius: 9, background: "#111", fontSize: 11, lineHeight: "17px", fontWeight: 700, letterSpacing: 0.5 }}>STEAM</span>
    <span>: Back to Game Screen</span>
  </CornerHint>
);

/** Steam's button, or one of the controller's, as a notice names it. */
function NoticeButton({ k }: { k: NoticeKey }) {
  if (k === "face-lf") return <Glyph b={k} size={22} />;
  return (
    <span style={{ padding: "0 9px", borderRadius: 11, background: "rgba(255,255,255,.92)", color: "#111", textShadow: "none", fontSize: 13, lineHeight: "22px", fontWeight: 700 }}>
      {k}
    </span>
  );
}

/** What Steam says before a new game starts (notices.ts), on the PS3's page for a question. */
function NoticeScreen({ title, notice, never }: { title: string; notice: LaunchNotice; never: boolean }) {
  return (
    <Page
      title={{ text: title, icon: "game" }}
      hints={[
        ["face-dn", "OK", 480],
        ["face-rt", "Cancel", 700],
      ]}
    >
      <div
        className="xmb-text"
        style={{
          position: "absolute",
          left: 190,
          right: 190,
          top: WAIT_RULE_TOP,
          height: WAIT_RULE_BOTTOM - WAIT_RULE_TOP,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 34,
          fontSize: 19,
          lineHeight: 1.45,
          textAlign: "center",
        }}
      >
        {notice.notices.map((n) => (
          <div key={n.id}>
            <div>{n.text}</div>
            <div style={{ display: "inline-grid", gridTemplateColumns: "auto auto", columnGap: 18, rowGap: 8, marginTop: 16, alignItems: "center", fontSize: 17 }}>
              {n.tips.map(([what, keys]) => [
                <span key={what} style={{ textAlign: "right", opacity: 0.85 }}>
                  {what}
                </span>,
                <span key={`${what}:`} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  {keys.map((k, i) => [i > 0 && <span key={`+${k}`}>+</span>, <NoticeButton key={k} k={k} />])}
                </span>,
              ])}
            </div>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, opacity: never ? 1 : 0.75 }}>
          <Glyph b="face-lf" size={20} />
          {dontShowAgain()}
          <span style={{ width: 16, height: 16, border: "1.5px solid #fff", borderRadius: 2, lineHeight: "15px", fontSize: 14, boxSizing: "border-box" }}>{never ? "✓" : ""}</span>
        </div>
      </div>
    </Page>
  );
}

/** A button and what it does, on the PS3's grey plate at the bottom right. */
function CornerHint({ style, children }: { style?: CSSProperties; children: any }) {
  return (
    <div
      className="xmb-text"
      style={{
        overflow: "hidden",
        position: "absolute",
        right: "calc(36px - var(--xmb-edge, 0px))",
        bottom: 52,
        display: "flex",
        alignItems: "center",
        gap: 7,
        padding: "5px 13px",
        borderRadius: 4,
        fontSize: 17,
        lineHeight: "20px",
        background: "linear-gradient(rgba(120,120,120,.75), rgba(62,62,62,.75))",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.18), 0 1px 4px rgba(0,0,0,.6)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Something in the status bar's left side, its middle at x. */
function BarSlot({ x, children }: { x: number; children: any }) {
  return <div style={{ position: "absolute", left: x, top: "50%", transform: "translate(-50%, -50%)" }}>{children}</div>;
}

/** The PS3 status bar: the PlayStation Plus mark, your avatar, friends online and a message waiting; then the date, time and clock. */
function StatusBar({ now, status, shown, loading }: { now: Date; status: BarStatus; shown: number; loading?: boolean }) {
  const short = (s: string) => s.replace(/\b0(?=\d)/g, ""); // (5/3, not 05/03, as the PS3's)
  const icon = (src: string, size: number) => <img src={src} width={size} height={size} style={{ display: "block", objectFit: "contain" }} />;
  return (
    <div
      style={{
        position: "absolute",
        right: "calc(-1 * var(--xmb-edge, 0px))", // the screen's right edge, not the stage's
        top: BAR.top,
        width: status.avatar ? BAR.width : BAR.short,
        height: BAR.height,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 10,
        paddingRight: BAR.right,
        border: "1px solid rgba(255,255,255,.36)",
        borderRight: "none",
        borderRadius: "3px 0 0 3px",
        background: "rgba(0,0,0,.035)", // near clear: the background shows through
        boxShadow: "inset 1px 1px 4px rgba(255,255,255,.22), inset 1px -1px 4px rgba(255,255,255,.22)", // its edge's glow, inwards only
        transition: "width 550ms cubic-bezier(.22,.8,.3,1)",
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      {status.avatar && (
        <div className="xmb-enter">
          <BarSlot x={BAR_SLOT.plus}>{icon(PLUS, 24)}</BarSlot>
          <BarSlot x={BAR_SLOT.avatar}>
            <img src={status.avatar} width={22} height={22} style={{ display: "block", objectFit: "cover", borderRadius: 4 }} />
          </BarSlot>
          <BarSlot x={BAR_SLOT.online}>{icon(onlinePng, 16)}</BarSlot>
          <div style={{ position: "absolute", left: BAR_SLOT.online + 12, top: "50%", transform: "translateY(-50%)", fontSize: 15, filter: BAR_SHADOW }}>
            {status.online}
          </div>
          {status.message && <BarSlot x={BAR_SLOT.message}>{icon(messagePng, 32)}</BarSlot>}
        </div>
      )}
      <div style={{ display: "flex", gap: 11, fontSize: 21, filter: BAR_SHADOW }}>
        <span>{short(formatDate(now, false))}</span>
        <span>{formatTime(now).replace(/^0(?=\d)/, "")}</span>
      </div>
      {/* (going round for the game coming behind the XMB) */}
      <ClockFace key={`${shown}${loading}`} now={now} size={CLOCK} spin={loading} />
      {/* (in the room past the clock, so nothing else moves) */}
      <div style={{ position: "absolute", left: `calc(100% - ${BAR.right - 8}px)`, top: "50%", transform: "translateY(-50%)", filter: BAR_SHADOW }}>
        <BatteryStatus />
      </div>
    </div>
  );
}

/**
 * The status bar's clock: a ring and two hands showing the time, as heavy as the text beside it and with its shadow. Each time it's shown (made again, by its key) they wind round from twelve to it, the minute hand once
 * round the face first. `spin`: both go round and round (something's loading), as the PS3's do.
 */
function ClockFace({ now, size, spin }: { now: Date; size: number; spin?: boolean }) {
  const m = now.getMinutes();
  const h = (now.getHours() % 12) + m / 60;
  const hand = (deg: number, from: number, len: number, turn: number) => (
    <path
      d={`M20 20V${20 - len}`}
      style={{
        transformOrigin: "20px 20px",
        transform: `rotate(${deg}deg)`,
        ["--from" as any]: `rotate(${spin ? deg - 360 : from}deg)`,
        animation: spin ? `xmbTravel ${turn}s linear infinite` : "xmbTravel 1.4s cubic-bezier(.3,.1,.2,1) both",
      }}
    />
  );
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} style={{ display: "block", overflow: "visible", filter: BAR_SHADOW }}>
      <g fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round">
        <circle cx="20" cy="20" r="17.5" />
        {hand(h * 30, 0, 9, 3)}
        {hand(m * 6, -360, 12, 0.67)}
      </g>
    </svg>
  );
}

interface PanelEntry {
  id: string;
  label: string;
  sub?: string;
  icon: IconName;
  sound?: "open" | "launch" | "error";
  disabled?: boolean; // shown greyed out
  keepOpen?: boolean; // runs without closing the panel
  confirm?: string; // asked first (Forget)
  confirmScreen?: boolean; // asked as the PS3 does turning off: the whole screen
  confirmNo?: true; // it starts on No
  confirmGame?: Game; // the question is about this game: its picture, name and size beside it
  select?: true; // does what ✕ on the item does
  checked?: boolean; // the current choice of a setting
  tick?: true; // on or off: a little square beside it, filled while on
  image?: string; // a picture beside it (an installed theme's icon)
  head?: boolean; // listed apart, above the rest (Theme > Install)
  more?: SubOption[]; // its ▸ submenu, opened with ✕ or ▶
  moreNote?: string; // said above that submenu (why some are dimmed)
  zoom?: boolean; // while selected, the list behind at full size (Sort By)
  square?: boolean; // the □ beside it: that button does it too
  value?: string; // shown at the right of it, in a plain list (On / Off)
  run: (e?: any) => void;
}

const GET_READY = { update: "Update", resume: "Resume Download", downloading: "Download Status" }; // (what a game not ready to play is offered instead)

/** The PS3-style options for a game (△): Move Category apart at the top; Play, Trophies, details, Steam's own menu, Delete. */
function gameOptions(g: Game, nativeMenu: (g: Game, e?: any) => void, install: (g: Game) => void, getReady: (g: Game) => void, pickUp: () => void, remove: (g: Game) => void, settings: (g: Game) => void): PanelEntry[] {
  const out: PanelEntry[] = [{ id: "move", label: "Move Category", icon: "move", head: true, run: pickUp }];
  // (the collections it can be in, ticked where it is: after Sort By and Group Content, where those are listed)
  const holding = collections().filter((c) => c.holds);
  out.push({
    id: "collections",
    label: "Collection Settings",
    icon: "folder",
    head: true,
    more: holding.length
      ? holding.map((c) => ({ id: c.id, label: c.name, tick: true as const, checked: c.has(g.appid), run: () => setInCollection(c.id, g.appid, !c.has(g.appid)) }))
      : [{ id: "none", label: "No collections", disabled: true }],
    run: () => {},
  });
  const needs = isRunning(g) || g.streamed ? null : gameNeeds(g);
  // (only on the PC: it's streamed, not played; here as well: either)
  const stream: PanelEntry = { id: "stream", label: "Stream", icon: "play", sound: "launch", run: () => streamGame(g) };
  if (g.streamed && !isRunning(g)) out.push(stream);
  else if (needs) out.push({ id: "ready", label: GET_READY[needs], icon: needs === "update" ? "update" : "download", run: () => getReady(g) });
  else if (g.installed) out.push({ id: "play", label: isRunning(g) ? "Resume" : "Play", icon: "play", sound: "launch", run: () => startGame(g) });
  else out.push({ id: "install", label: "Install", icon: "download", run: () => install(g) });
  if (g.streamable && !g.streamed && !isRunning(g)) out.push(stream);
  if (g.installed) out.push({ id: "controller-settings", label: "Controller Settings", icon: "game", run: () => openControllerSettings(g.appid) });
  if (isRunning(g))
    out.push({
      id: "quit",
      label: "Quit Game",
      icon: "quit",
      confirm: `Do you want to quit ${g.name}? Any progress you haven't saved will be lost.`,
      confirmScreen: true,
      confirmNo: true,
      run: () => quitGame(g.appid),
    });
  // (the trophy list says if there are none)
  out.push({ id: "ach", label: "Trophies", icon: "trophy", run: () => openAchievements(g) });
  out.push({ id: "settings", label: "Game Settings", icon: "setting", run: () => settings(g) });
  // (SteamGridDB's page for it; without that plugin, the error sound and a notice to install it)
  const art = hasSteamGridDB();
  out.push({ id: "artwork", label: "Change Artwork", icon: "photo", sound: art ? "open" : "error", keepOpen: !art, run: () => (art ? openArtwork(g) : toaster.toast({ title: "Decky", body: "Install SteamGridDB" })) });
  out.push({ id: "menu", label: "Game Properties", icon: "quick", run: (e) => nativeMenu(g, e) });
  out.push({ id: "page", label: "Game Details", icon: "info", run: () => openGamePage(g) });
  if (g.local && !isShortcut(g) && !isRunning(g))
    out.push({
      id: "delete",
      label: "Delete",
      icon: "quit",
      confirm: "The installed game will be deleted.\nAre you sure you want to continue?",
      confirmScreen: true,
      confirmNo: true,
      confirmGame: g,
      run: () => remove(g),
    });
  return out;
}

/** Which folders the Game column lists besides All Games: each switched on or off with ✕, the panel staying open. */
function gameColumnOptions(s: Settings): PanelEntry[] {
  const toggle = (id: string, label: string, icon: IconName, key: "gameFavorites" | "gameInstalled" | "gameCollections" | "gameDemos"): PanelEntry => ({
    id,
    label,
    icon,
    tick: true,
    checked: s[key],
    keepOpen: true,
    run: () => updateSettings({ [key]: !s[key] }),
  });
  return [
    toggle("favorites", "Favorites", "star", "gameFavorites"),
    toggle("installed", "Locally Installed Games", "download", "gameInstalled"),
    toggle("collections", "Collections", "folder", "gameCollections"),
    toggle("demos", "Demos", "folder", "gameDemos"),
  ];
}

/** A setting's options, the current one ticked. Choosing one applies it and closes the panel (a head item opens instead). */
function settingOptions(item: Item, open: (it: Item) => void): PanelEntry[] {
  const c = item.choices!;
  const current = c.current();
  const options: PanelEntry[] = c.options.map((o) => ({
    id: o.value,
    label: o.label,
    icon: "check",
    checked: o.value === current,
    image: o.image,
    more: c.more?.(o.value),
    run: () => c.set(o.value),
  }));
  const head = c.head;
  const heads: PanelEntry[] = [head, c.above?.()].flatMap((h) => (h ? [{ id: h.id, label: h.label, icon: h.icon ?? "setting", head: true, run: () => open(h) }] : []));
  return [...heads, ...options];
}

const SHEET_LEFT = 884; // where the side panels start (measured from the PS3)

/** The PS3 side panel: a band of light in the panel colour (--xmb-sheet) with a lit edge, strongest across the middle. */
function PanelSheet({ children, left = SHEET_LEFT }: { children: any; left?: number }) {
  return (
    <div
      className="xmb-sheet"
      style={{ position: "absolute", left, top: -40, bottom: -40, right: "calc(-40px - var(--xmb-edge, 0px))", transition: "left 200ms ease-out" }}
    >
      <div className="xmb-sheet-glow" />
      <div className="xmb-sheet-edge" />
      {children}
    </div>
  );
}

const SWATCH = 18;
const SWATCH_STEP = 26.5;
const NAMED_STEP = 26; // height of a named option (Original) above the squares

/**
 * The PS3 colour picker. The list stays still and only the highlight moves:
 * named options (Original) on top, then a column of colour squares starting
 * level with the setting.
 */
function ColourPanel({ entries, sel, swatch }: { entries: PanelEntry[]; sel: number; swatch: (value: string) => string }) {
  const firstSquareTop = F_SEL_CY - SWATCH / 2;
  const named = entries.filter((e) => e.label).length;
  return (
    <PanelSheet>
      {entries.map((e, i) => {
        const on = i === sel;
        if (e.label) {
          return (
            <div
              key={e.id}
              className={on ? "xmb-swatch-name xmb-pulse" : "xmb-swatch-name"}
              style={{ position: "absolute", left: 11, top: 40 + firstSquareTop - (named - i) * NAMED_STEP - 4 }}
            >
              {e.label}
            </div>
          );
        }
        return (
          <div
            key={e.id}
            className={on ? "xmb-swatch xmb-swatch-on" : "xmb-swatch"}
            style={{ left: 12, top: 40 + firstSquareTop + (i - named) * SWATCH_STEP, backgroundColor: swatch(e.id) }}
          />
        );
      })}
    </PanelSheet>
  );
}

// The selected picture's glow (Theme Settings > Icon Glow Size). A plain blur fades to half at a rectangle's corners, so
// "bright" spreads it past the picture first; see-through covers, whose glow follows their shape, get a tight one under
// the wide. `tile`: a picture in the screenshots' grid; `box`: a game's in the list; `cover`: another in the list.
const PICTURE_GLOW = {
  off: {
    tile: "0 0 0 transparent",
    box: "0 2px 8px rgba(0,0,0,.4)",
    cover: "drop-shadow(0 2px 4px rgba(0,0,0,.4))",
  },
  default: {
    tile: "0 0 22px rgba(255,255,255,.35)",
    box: "0 0 24px rgba(255,255,255,.35)",
    cover: "drop-shadow(0 0 12px rgba(255,255,255,.35))",
  },
  bright: {
    tile: "0 0 24px 8px rgba(255,255,255,.23)",
    box: "0 0 24px 8px rgba(255,255,255,.23)",
    cover: "drop-shadow(0 0 4px rgba(255,255,255,.35)) drop-shadow(0 0 12px rgba(255,255,255,.3))",
  },
};
const pictureGlow = () => PICTURE_GLOW[getSettings().iconGlow] ?? PICTURE_GLOW.off;
const glows = () => getSettings().iconGlow !== "off";
const iconGlow = () => (glows() ? "xmb-glow" : undefined);

const LIST_STEP = 27; // between names in a plain list (measured from the PS3's Theme list)
const LIST_IMG = 24;
const LIST_HEAD_Y = 180; // the head item's centre line, well above the list
const LIST_BOTTOM = 680; // the list scrolls up once the selection would pass this

// An option's ▸ submenu (measured from the PS3's Theme list): the list moves left to make
// room and the submenu opens where it was, starting level with the option; the option's
// picture (a theme's preview) shows bottom-left.
const SUB_SHIFT = 400;
const LIST_ARROW_X = 306; // the ▸ beside an option with a submenu, from the sheet's edge
const LIST_ARROW_OPEN_X = SUB_SHIFT - 32; // the ◂ pointing at the open submenu, just short of it
const PICTURE = { left: 106, top: 470, width: 370, height: 208 };

/** A music folder with a cover: the folder's shape, as large as its icon is in the same box, the cover in it. */
function MusicFolderArt({ srcs, size }: { srcs: string[]; size: number }) {
  const glass = "rgba(255,255,255,.62)";
  const edge = Math.max(1, Math.round(size * 0.028));
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <div style={{ position: "absolute", left: "16%", top: "12.5%", width: "30%", height: "12%", borderRadius: `${edge * 2}px ${edge * 2}px 0 0`, background: glass }} />
      <div style={{ position: "absolute", left: "16%", top: "20%", width: "68%", height: "68%", boxSizing: "border-box", border: `${edge}px solid ${glass}`, borderRadius: edge * 2, overflow: "hidden" }}>
        <FallbackImg srcs={srcs} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    </div>
  );
}

/** A group of games: the PS3's glass folder, its first game's art in it. */
function FolderArt({ srcs, on, icon }: { srcs: string[]; on: boolean; icon?: IconName }) {
  const glass = "rgba(255,255,255,.62)";
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", filter: on && glows() ? "drop-shadow(0 0 14px rgba(255,255,255,.4))" : undefined }}>
      {/* The tab, as the PS3's folder has it: the left side carries straight on up and rounds over, a ramp down at the right */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: "100%", width: "34%", height: "14%", fill: glass }}>
        <path d="M0 100 V60 C0 22 7 0 20 0 H74 C79 0 82 8 86 24 L100 100 Z" />
      </svg>
      <div style={{ position: "absolute", inset: 0, borderRadius: "0 10px 10px 10px", border: `7px solid ${glass}`, overflow: "hidden", background: "rgba(255,255,255,.2)" }}>
        <FallbackImg
          srcs={srcs}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
          // (no picture of its first game's: the controller, as the PS3 had)
          fallback={
            !icon || icon === "game" ? (
              // (the PS3's game folder: a controller, large, inside)
              <img src={folderMotif} draggable={false} style={{ position: "absolute", right: -1, top: -1, height: "calc(100% + 2px)", aspectRatio: "1.02", objectFit: "fill" }} />
            ) : (
              <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", ["--xmb-icon" as any]: "#fff" }}>
                <Icon name={icon} size={76} />
              </div>
            )
          }
        />
      </div>
    </div>
  );
}

/**
 * □ changed what a column lists: the column's icon and the new name on a band come down from the top, for a moment
 * (options: △ : Options at the bottom too, where the column has some).
 */
function GroupBanner({ label, icon, options }: { label: string; icon: IconName; options?: boolean }) {
  const wide = "calc(-1 * var(--xmb-edge, 0px))";
  return (
    <>
      <style>{`@keyframes xmb-banner { 0% { transform: translateY(-100%); opacity: 0 } 12%, 86% { transform: none; opacity: 1 } 100% { transform: translateY(-100%); opacity: 0 } }
        @keyframes xmb-hint { 0%, 100% { opacity: 0 } 12%, 86% { opacity: 1 } }`}</style>
      <div
        style={{
          position: "absolute",
          left: wide,
          right: wide,
          top: 0,
          height: 87,
          background: "linear-gradient(rgba(255,255,255,.03), rgba(255,255,255,.18))",
          borderBottom: "1px solid rgba(255,255,255,.45)",
          animation: `xmb-banner ${BANNER_MS}ms ease-out both`,
        }}
      >
        <div className="xmb-text" style={{ position: "absolute", left: 80, bottom: 11, display: "flex", alignItems: "center", gap: 10, fontSize: 19 }}>
          <Icon name={icon} size={28} />
          {label}
        </div>
      </div>
      {options && (
        <div
          className="xmb-text"
          style={{
            position: "absolute",
            right: 80,
            top: 693,
            height: 30,
            padding: "0 14px",
            display: "flex",
            alignItems: "center",
            gap: 6,
            borderRadius: 3,
            fontSize: 17,
            background: "rgba(48,38,38,.78)",
            animation: `xmb-hint ${BANNER_MS}ms linear both`,
            zIndex: 1,
          }}
        >
          <Glyph b="face-up" size={20} /> : Options
        </div>
      )}
    </>
  );
}

/** Beside one that's ticked on or off: a small square, hollow while off and filled while on. */
function TickSquare({ on }: { on: boolean }) {
  return <span style={{ width: 12, height: 12, flex: "none", marginRight: 12, boxSizing: "border-box", border: "1.5px solid #fff", background: on ? "#fff" : "transparent", boxShadow: "0 0 4px rgba(0,0,0,.45)" }} />;
}

/** A small white pointer, as beside options with a submenu. */
function Pointer({ left }: { left: boolean }) {
  const side = left ? { borderRight: "8px solid rgba(255,255,255,.9)" } : { borderLeft: "8px solid rgba(255,255,255,.9)" };
  return (
    <div
      style={{
        width: 0,
        height: 0,
        borderTop: "5px solid transparent",
        borderBottom: "5px solid transparent",
        ...side,
        filter: "drop-shadow(0 0 3px rgba(255,255,255,.5))",
      }}
    />
  );
}

/**
 * The PS3's plain list of names (Theme): a head item (Install) on its own near the top,
 * then the options starting level with the setting, pictures beside those that have one.
 * The list stays still and only the highlight moves, until it runs off the bottom.
 * Options with a submenu have a ▸; with it open the list moves left and the selected one
 * points (◂) at the submenu beside it.
 */
function ListPanel({
  entries,
  sel,
  sub,
  note,
}: {
  entries: PanelEntry[];
  sel: number;
  note?: string; // said under the list
  sub?: { options: SubOption[]; sel: number; picture: string | null | undefined; note?: string };
}) {
  const heads = entries.filter((e) => e.head).length; // (they come first)
  const scroll = Math.max(0, F_SEL_CY + (sel - heads) * LIST_STEP - LIST_BOTTOM);
  const rowY = (i: number) => (entries[i]?.head ? LIST_HEAD_Y + i * LIST_STEP : F_SEL_CY + (i - heads) * LIST_STEP - scroll);
  return (
    <>
      <PanelSheet left={sub ? SHEET_LEFT - SUB_SHIFT : SHEET_LEFT}>
        {entries.map((e, i) => {
          const on = i === sel;
          const cy = rowY(i);
          const hidden = !e.head && cy < LIST_HEAD_Y + LIST_STEP * (heads + 0.5); // scrolled up under the head
          const pointer = sub ? on : !!e.more?.length;
          return (
            <div
              key={e.id}
              className="xmb-anim"
              style={{
                position: "absolute",
                left: 11,
                right: 0,
                top: 0,
                // (moved by a transform, on the GPU: a new top must be laid out each frame, which falls behind on the Deck)
                transform: `translateY(${40 + cy - LIST_STEP / 2}px)`,
                height: LIST_STEP,
                opacity: hidden ? 0 : e.disabled ? 0.4 : 1,
                whiteSpace: "nowrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, height: "100%" }}>
                {e.tick && <TickSquare on={!!e.checked} />}
                {e.image && (
                  <img src={e.image} style={{ width: LIST_IMG, height: LIST_IMG, flex: "none", borderRadius: 2, boxShadow: "1px 1px 3px rgba(0,0,0,.45)" }} />
                )}
                <Marquee
                  text={e.label}
                  on={on}
                  className={on && !sub ? "xmb-list-name xmb-pulse" : "xmb-list-name"}
                  style={{ maxWidth: (sub ? LIST_ARROW_OPEN_X : LIST_ARROW_X) - 12 - (e.image ? LIST_IMG + 10 : 0) }}
                />
                {e.value && (
                  <div className="xmb-list-name" style={{ position: "absolute", left: LIST_ARROW_X - 22 }}>
                    {e.value}
                  </div>
                )}
                {e.square && (
                  // (the PS3's: a pink square on a black disc)
                  <svg width={17} height={17} viewBox="0 0 18 18" style={{ flex: "none" }}>
                    <circle cx={9} cy={9} r={9} fill="#111" />
                    <rect x={5} y={5} width={8} height={8} fill="none" stroke="#e58fd0" strokeWidth={1.6} />
                  </svg>
                )}
              </div>
              {pointer && (
                <div style={{ position: "absolute", left: sub ? LIST_ARROW_OPEN_X : LIST_ARROW_X, top: LIST_STEP / 2 - 5 }}>
                  <Pointer left={!!sub} />
                </div>
              )}
            </div>
          );
        })}
        {note && !sub && (
          <div style={{ position: "absolute", left: 11, width: 300, top: 40 + rowY(entries.length - 1) + LIST_STEP, fontSize: 14, lineHeight: 1.4 }} className="xmb-text">
            {note}
          </div>
        )}
      </PanelSheet>
      {sub && (
        <PanelSheet>
          {sub.note && (
            <div style={{ position: "absolute", left: 11, width: 300, bottom: `calc(100% - ${40 + rowY(sel) - LIST_STEP}px)`, fontSize: 14, lineHeight: 1.4 }} className="xmb-text">
              {sub.note}
            </div>
          )}
          {sub.options.map((o, i) => (
            // (a long list of ticks scrolls, the selected one staying level with what opened it)
            <div
              key={o.id}
              className={i === sub.sel ? "xmb-list-name xmb-pulse" : "xmb-list-name"}
              style={{
                position: "absolute",
                left: 11,
                top: 40 + rowY(sel) + (o.tick ? i - sub.sel : i) * LIST_STEP - LIST_STEP / 2,
                height: LIST_STEP,
                display: "flex",
                alignItems: "center",
                opacity: o.disabled ? 0.4 : undefined,
              }}
            >
              {o.tick && <TickSquare on={!!o.checked} />}
              {o.label}
            </div>
          ))}
        </PanelSheet>
      )}
      {sub?.picture && (
        <img
          key={sub.picture.length}
          className="xmb-wait"
          src={sub.picture}
          style={{ position: "absolute", ...PICTURE, objectFit: "cover", boxShadow: "0 4px 18px rgba(0,0,0,.55)" }}
        />
      )}
    </>
  );
}

function PleaseWait({ title, icon }: { title: string; icon: IconName }) {
  return (
    <Page title={{ text: title, icon }}>
      <div
        className="xmb-text"
        style={{ position: "absolute", left: 0, right: 0, top: (WAIT_RULE_TOP + WAIT_RULE_BOTTOM) / 2 - 12, textAlign: "center", fontSize: 18 }}
      >
        Please wait...
      </div>
    </Page>
  );
}

// A profile, as the PS3's (measured from it, scaled to fit between the rules): the colour on the card's top and around
// it, greys inside. Its first page: latest trophies, level (with how far to the next) and trophy count; R1 goes to the
// second, trophies by grade. A friend's has buttons under it. Yours has a tab of your colour on its left (◀ opens the
// colours beside it, as on the PS3). (The PS3's comment bubble isn't kept: △ opens the Steam profile.)
const PROFILE_COLS = 5; // (the colours, five to a row)
const PROF_W = 588;
const PROF_H = 345;
const PROF = { left: (STAGE_W - PROF_W) / 2, top: (WAIT_RULE_TOP + WAIT_RULE_BOTTOM - PROF_H) / 2, width: PROF_W, height: PROF_H }; // (centred between the rules)
const PROF_PANEL_TOP = 131; // the lower panel (trophies, level), within the card
const PROF_ICON = 59;
const PROF_EDGE = 5; // the outline, in the card's colour
const BUTTON_W = 66; // the buttons under a friend's card
const BUTTON_GAP = 16;
const PROF_FRIEND_TOP = Math.round((WAIT_RULE_TOP + WAIT_RULE_BOTTOM - 445) / 2); // (card, buttons and their label, centred)
const CARD_BUTTONS = [
  { id: "message", label: "Message", icon: "mail" },
  { id: "trophies", label: "Trophies", icon: "cup" },
  { id: "call", label: "Call", icon: "headset" },
] as const;
const PROF_STEP = 31; // between the colours
const TAB = ["#e6452a", "#f2a21b", "#2165c4", "#1db5c4"]; // (the colours' tab: a few of them, whatever colour's chosen)

function ProfileScreen({ me, colour, pick, page }: { me: Friend; colour: string; pick?: number; page: number }) {
  const p = useProfile();
  const { stats, loading } = useCardStats(me.steamid);
  // (counted as progress changes, not on every redraw: each colour moved through)
  const progressVer = useAchievementProgressChanges();
  const earned = useMemo(trophiesEarned, [progressVer]);
  return (
    <ProfileCard
      person={me}
      tint={colour ? hexRgb(colour) : null}
      tab
      pick={pick}
      page={page}
      stats={stats}
      statsLoading={loading}
      level={myMiniProfile()?.level ?? p.level}
      recent={p.recent}
      trophies={earned}
      background={p.background}
    />
  );
}

/** A friend's card, as yours (without your colours, with its buttons): in their avatar's colour (profile.ts). */
function FriendProfileScreen({ friend, page, btn }: { friend: Friend; page: number; btn: number }) {
  const { profile: p, loading } = useFriendProfile(friend.steamid);
  const { stats, loading: statsLoading } = useCardStats(friend.steamid);
  const tint = useAvatarColour(friend.avatar || friend.avatarFull);
  useInbox(); // (the count on Message)
  return (
    <ProfileCard
      person={friend}
      tint={tint}
      page={page}
      btn={btn}
      mail={mailFrom(Number(BigInt.asUintN(32, BigInt(friend.steamid))))}
      stats={stats}
      statsLoading={statsLoading}
      level={friendMiniProfile(friend.steamid)?.level ?? p?.level ?? null}
      recent={p?.recent ?? []}
      trophies={p?.trophies ?? null}
      background={p?.background ?? []}
      loading={loading}
    />
  );
}

function ProfileCard({
  person,
  tint,
  tab = false,
  pick,
  page,
  btn,
  mail = 0,
  stats,
  statsLoading,
  level,
  recent,
  trophies,
  background,
  loading = false,
}: {
  person: Friend;
  tint: number[] | null;
  tab?: boolean; // (yours: the colours' tab on its left)
  pick?: number;
  page: number;
  btn?: number; // (a friend's: the button selected under it)
  mail?: number;
  stats: CardStats | null;
  statsLoading: boolean;
  level: number | null;
  recent: { name: string; image: string }[];
  trophies: number | null;
  background: string[]; // (their mini-profile's animated background: its video, in each format)
  loading?: boolean; // (being read, with nothing to show yet: the PS3's busy indicator where the trophies go)
}) {
  const [s] = useSettings();
  const buttons = btn !== undefined;
  const at = buttons ? { ...PROF, top: PROF_FRIEND_TOP } : PROF;
  const edge = `rgb(${(tint ?? [110, 110, 110]).map((v) => Math.round(v * 0.62)).join(",")})`;
  const tiers = stats?.tiers;
  const total = tiers ? tiers.platinum + tiers.gold + tiers.silver + tiers.bronze : trophies;
  // (only while the level it was read at is still theirs)
  const percent = stats && stats.percent !== null && stats.level === level ? stats.percent : null;
  return (
    <Page
      hints={
        pick !== undefined
          ? [
              ["face-dn", "Select", 480],
              ["face-rt", "Back", 770],
            ]
          : buttons
            ? [
                ["face-dn", "Enter", 480],
                ["face-rt", "Back", 770],
              ]
            : [["face-rt", "Back", 770]]
      }
    >
      {tab && (
        <div
          className="xmb-anim"
          style={{
            position: "absolute",
            left: at.left - 13,
            top: at.top + 48,
            width: 14,
            height: 63,
            borderRadius: "3px 0 0 3px",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            // (lit while the colours are open, as the PS3 shows what ◀ opened)
            boxShadow: pick !== undefined ? "0 0 0 1px rgba(255,255,255,.9), 0 0 10px 2px rgba(255,255,255,.75)" : "-1px 1px 4px rgba(0,0,0,.4)",
            transition: "box-shadow 150ms ease-out",
          }}
        >
          {TAB.map((c) => (
            <div key={c} style={{ flex: 1, background: c }} />
          ))}
        </div>
      )}
      {pick !== undefined && (
        <div className="xmb-profile-colours" style={{ left: at.left - 236, top: at.top + 32, width: 190, height: 158 }}>
          {PROFILE_COLOURS.map((c, i) => (
            <div
              key={c}
              className={i === pick ? "xmb-swatch-on" : undefined}
              style={{
                position: "absolute",
                left: 21 + (i % PROFILE_COLS) * PROF_STEP,
                top: 20 + Math.floor(i / PROFILE_COLS) * PROF_STEP,
                width: 25,
                height: 25,
                borderRadius: 3,
                background: c,
                boxShadow: i === pick ? "0 0 0 2px #fff, 0 0 10px rgba(255,255,255,.8)" : "1px 2px 3px rgba(0,0,0,.35)",
              }}
            />
          ))}
        </div>
      )}
      <div className="xmb-profile" style={{ ...at, backgroundColor: edge }}>
        {/* (the top, glossy to its middle as the PS3's) */}
        <div style={{ position: "absolute", left: PROF_EDGE, right: PROF_EDGE, top: PROF_EDGE, height: 64, borderRadius: "7px 7px 0 0", background: "linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,.2))" }} />
        {s.profileBackground && background.length > 0 && <MiniProfileBackground key={background[0]} srcs={background} />}
        <div className="xmb-profile-avatar">
          <FadeImg srcs={[person.avatarFull, person.avatar].filter(Boolean)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
        <div style={{ position: "absolute", left: 133, right: 16, top: 59, height: 30, display: "flex", alignItems: "center", gap: 11 }}>
          <PresenceDot presence={person.presence} size={15} />
          <span className="xmb-text" style={{ fontSize: 22, ...CLIP, textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {person.name}
          </span>
        </div>
        <div className="xmb-profile-panel" style={{ top: PROF_PANEL_TOP }}>
          <div className="xmb-profile-dots">
            {page > 0 && <b style={{ left: 10 }}>◂ L1</b>}
            {[0, 1].map((i) => (
              <span key={i} className={i === page ? "xmb-profile-dot-on" : undefined} />
            ))}
            {page < 1 && <b style={{ right: 10 }}>R1 ▸</b>}
          </div>
          {/* (both pages are there, side by side, and slide across together) */}
          <div className="xmb-profile-page" style={{ transform: `translateX(${-page * 100}%)` }}>
            <div
              style={{ position: "absolute", left: 0, right: 0, top: 19, height: 84, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}
            >
              {recent.length ? (
                recent.map((t, i) => (
                  <FadeImg
                    key={`${i}:${t.image}`} // (a new trophy in a place: a new image, faded in)
                    srcs={[t.image]}
                    style={{ width: PROF_ICON, height: PROF_ICON, borderRadius: 6, border: "1px solid rgba(255,255,255,.25)", display: "block" }}
                  />
                ))
              ) : loading ? (
                <Busy size={44} />
              ) : (
                <Icon name="cup" size={50} plain />
              )}
            </div>
            <div className="xmb-profile-heads">
              <span style={{ left: 19 }}>Level</span>
              <span style={{ left: 301 }}>Trophies</span>
            </div>
            <div className="xmb-text xmb-profile-value" style={{ left: 19, gap: 11 }}>
              <LevelStar size={33} />
              {level ?? "–"}
            </div>
            {percent !== null && (
              <>
                <div className="xmb-text" style={{ position: "absolute", right: 576 - 267, top: 160, fontSize: 19 }}>
                  {percent}%
                </div>
                <div className="xmb-profile-bar">
                  <div style={{ width: `${percent}%` }} />
                </div>
              </>
            )}
            <div className="xmb-text xmb-profile-value" style={{ left: 303 }}>
              {total ?? "–"}
            </div>
          </div>
          <div className="xmb-profile-page" style={{ transform: `translateX(${(1 - page) * 100}%)` }}>
            <TrophyGrades tiers={tiers ?? null} total={total} loading={statsLoading} />
          </div>
        </div>
      </div>
      {buttons && (
        <>
          {CARD_BUTTONS.map((b, i) => {
            const left = (STAGE_W - CARD_BUTTONS.length * BUTTON_W - (CARD_BUTTONS.length - 1) * BUTTON_GAP) / 2 + i * (BUTTON_W + BUTTON_GAP);
            return (
              <div key={b.id} className={i === btn ? "xmb-profile-act xmb-profile-act-on" : "xmb-profile-act"} style={{ left, top: at.top + PROF_H + 15, width: BUTTON_W }}>
                <Icon name={b.icon} size={30} plain />
                {b.id === "message" && mail > 0 && <span>{mail}</span>}
              </div>
            );
          })}
          <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top: at.top + PROF_H + 70, textAlign: "center", fontSize: 19 }}>
            {CARD_BUTTONS[btn!].label}
          </div>
        </>
      )}
    </Page>
  );
}

// A profile's second page: a step up for each grade, as the PS3's (measured from it), each with its cup and count.
const GRADES = [
  { tier: "platinum", name: "Platinum", y: 44, x: 473 },
  { tier: "gold", name: "Gold", y: 88, x: 397 },
  { tier: "silver", name: "Silver", y: 132, x: 318 },
  { tier: "bronze", name: "Bronze", y: 176, x: 239 },
] as const;

function TrophyGrades({ tiers, total, loading }: { tiers: CardStats["tiers"]; total: number | null; loading: boolean }) {
  return (
    <>
      <svg width="100%" height="100%" viewBox="0 0 576 208" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="xmb-grades" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bdbdbd" />
            <stop offset="1" stopColor="#6a6a6a" />
          </linearGradient>
        </defs>
        <path d="M262 208V155H340V111H420V67H576V208z" fill="url(#xmb-grades)" />
        {[66, 110, 154].map((y) => (
          <path key={y} d={`M0 ${y}H576`} stroke="rgba(255,255,255,.12)" />
        ))}
      </svg>
      {GRADES.map((g) => (
        <div key={g.tier}>
          <div className="xmb-text" style={{ position: "absolute", left: 18, top: g.y - 12, fontSize: 19, lineHeight: "24px" }}>
            {g.name}
          </div>
          <div style={{ position: "absolute", left: g.x - 21, top: g.y - 21 }}>
            <Cup tier={g.tier} size={42} />
          </div>
          <div className="xmb-text" style={{ position: "absolute", left: g.x + 30, top: g.y - 8, fontSize: 19, lineHeight: "24px" }}>
            {tiers ? tiers[g.tier] : loading ? "" : "–"}
          </div>
        </div>
      ))}
      {/* (the total, with the spinner just before it while the first count's made: it moves as the number widens) */}
      <div style={{ position: "absolute", right: 14, bottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
        {!tiers && loading && <Busy size={20} />}
        <span className="xmb-text" style={{ fontSize: 19 }}>
          {total ?? "–"}
        </span>
      </div>
    </>
  );
}

// The PS3's System Information screen (measured from it): its name top-left over a rule, the lines in the middle
// (names right-aligned against their values), a rule near the bottom with "Back" under it.
const INFO_SPLIT_X = 640; // between the names and their values
const INFO_TOP = 342; // the first line
const INFO_STEP = 30;

function InfoScreen({ title, icon, lines }: { title: string; icon: IconName; lines: [string, string][] }) {
  // (A list too long to start where the PS3's do is centred between the rules: the Connection Status List.)
  const height = lines.length * INFO_STEP;
  const top = INFO_TOP + height <= WAIT_RULE_BOTTOM - 20 ? INFO_TOP : Math.round((WAIT_RULE_TOP + WAIT_RULE_BOTTOM - height) / 2);
  return (
    <Page title={{ text: title, icon }} hints={[["face-rt", "Back", 770]]}>
      {lines.map(([k, v], i) => (
        <div key={k} className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top: top + i * INFO_STEP, fontSize: 19, whiteSpace: "nowrap" }}>
          <span style={{ position: "absolute", right: STAGE_W - INFO_SPLIT_X + 12 }}>{k}</span>
          <span style={{ position: "absolute", left: INFO_SPLIT_X + 12 }}>{v}</span>
        </div>
      ))}
    </Page>
  );
}

function InstallScreen({ p }: { p: InstallProgress }) {
  const pct = Math.floor(Math.max(0, Math.min(1, p.done)) * 100);
  const size = p.size >= 1 << 20 ? `${Math.round(p.size / (1 << 20))} MB` : p.size ? `${Math.max(1, Math.round(p.size / 1024))} KB` : "";
  return (
    <Page>
      <div
        style={{
          position: "absolute",
          ...INSTALL_ICON,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: p.icon ? undefined : "rgba(255,255,255,.08)",
          boxShadow: "0 2px 10px rgba(0,0,0,.4)",
        }}
      >
        {p.icon ? <img src={p.icon} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <Icon name="theme" size={72} />}
      </div>
      <div
        className="xmb-text"
        style={{
          position: "absolute",
          left: INSTALL_ICON.left - 60,
          width: INSTALL_ICON.width + 120,
          top: INSTALL_ICON.top + INSTALL_ICON.height + 22,
          textAlign: "center",
          fontSize: 16,
          ...CLIP,
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {p.file}
        <div style={{ marginTop: 14 }}>{size}</div>
      </div>
      <div className="xmb-text" style={{ position: "absolute", left: INSTALL_TEXT_X + 150, top: INSTALL_BAR.top - 88, fontSize: 18, lineHeight: "29px" }}>
        Installing...
        <br />
        Do not turn off the system.
      </div>
      <ProgressBar at={INSTALL_BAR} pct={pct} gap={26} />
    </Page>
  );
}

// The PS3's trophy sync screen (measured from it): the message in the middle, a bar under it with how far it's got
// beneath, and "Cancel" under the lower rule.
const SYNC_BAR = { left: 373, width: 534, top: 406 };

function SyncScreen({ p }: { p: { done: number; total: number } }) {
  const pct = p.total ? Math.floor((p.done / p.total) * 100) : 100;
  return (
    <Page hints={[["face-rt", "Cancel", 776]]}>
      <div
        className="xmb-text"
        style={{ position: "absolute", left: 0, right: 0, top: SYNC_BAR.top - 116, textAlign: "center", fontSize: 18, lineHeight: "26px" }}
      >
        Performing the sync operation for achievement information...
        <br />
        Please wait.
      </div>
      <ProgressBar at={SYNC_BAR} pct={pct} gap={16} />
    </Page>
  );
}

/** Information on something (a theme): its name, then a few labelled lines. ✕ or ○ closes it. */
function InfoDialog({ title, lines }: { title: string; lines: [string, string][] }) {
  return (
    <div className="xmb-enter" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center" }}>
      <div
        style={{
          width: "100%",
          padding: "40px 0",
          background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.7) 15%, rgba(0,0,0,.7) 85%, rgba(0,0,0,0))",
        }}
      >
        <div className="xmb-text" style={{ fontSize: 26, textAlign: "center", marginBottom: 22 }}>
          {title}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0, 560px)", columnGap: 28, rowGap: 10, justifyContent: "center" }}>
          {lines.map(([k, v]) => [
            <div key={k} className="xmb-text" style={{ fontSize: 18, opacity: 0.7, textAlign: "right" }}>
              {k}
            </div>,
            <div key={k + ":v"} className="xmb-text" style={{ fontSize: 18, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
              {v}
            </div>,
          ])}
        </div>
      </div>
    </div>
  );
}

function Confirm({ text, yes }: { text: string; yes: boolean }) {
  const btn = (label: string, on: boolean) => (
    <div
      className={on ? "xmb-text xmb-pulse" : "xmb-text"}
      style={{
        padding: "6px 28px",
        fontSize: 22,
        borderRadius: 4,
        background: on ? "rgba(255,255,255,.22)" : "transparent",
        border: "1px solid rgba(255,255,255,.4)",
      }}
    >
      {label}
    </div>
  );
  return (
    <div className="xmb-enter" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center" }}>
      <div
        style={{
          width: "100%",
          padding: "48px 0",
          background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.65) 15%, rgba(0,0,0,.65) 85%, rgba(0,0,0,0))",
          textAlign: "center",
        }}
      >
        <div className="xmb-text" style={{ fontSize: 26, marginBottom: 28 }}>
          {text}
        </div>
        <div style={{ display: "flex", gap: 24, justifyContent: "center" }}>
          {btn("Yes", yes)}
          {btn("No", !yes)}
        </div>
      </div>
    </div>
  );
}

// The side panel's fade across, a smooth curve fitted to the PS3's (measured from two RPCS3 shots): rises from ~40% at the edge to its
// peak ~40px in, eases down, then falls away through a long soft tail by ~300px. Drawn as a stop every 4px so its
// slope changes evenly (stops straight from the measurements kinked every few px, and each kink showed as a faint line).
// It eases down to a faint tint (SHEET_TINT) rather than to nothing, so the rest of the panel keeps a little of the colour.
const SHEET_TINT = 0.15;
const SHEET_FADE = (() => {
  const f = (x: number) => SHEET_TINT + (1 - SHEET_TINT) * (1 - 0.65 * Math.exp(-x / 13)) * (1.1 - 0.0024 * x) * (1 / (1 + Math.exp((x - 205) / 24)));
  const xs = Array.from({ length: 86 }, (_, i) => i * 4);
  const peak = Math.max(...xs.map(f));
  return `linear-gradient(90deg, ${xs.map((x) => `rgba(0,0,0,${(f(x) / peak).toFixed(4)}) ${x}px`).join(", ")})`;
})();
// Down the panel: the light nearly even (a little less at the top and bottom), the edge's line gone at both.
const SHEET_DOWN = "linear-gradient(180deg, rgba(0,0,0,.86) 0%, #000 45%, #000 55%, rgba(0,0,0,.86) 100%)";
const EDGE_DOWN = "linear-gradient(180deg, rgba(0,0,0,0) 0%, #000 45%, #000 55%, rgba(0,0,0,0) 100%)";
const mask = (m: string) => `-webkit-mask-image: ${m}; mask-image: ${m};`;

const CSS = `${BASE_CSS}
/* (no will-change: each moving piece gets a layer of its own while its transform animates; kept for good, every row,
   icon and name was a layer, dozens of them, held in the GPU's memory) */
.xmb-lift { transform: translateY(-12px) scale(1.12); animation: xmbLift 260ms cubic-bezier(.2,.9,.3,1.3); }
@keyframes xmbLift { from { transform: translateX(var(--from)); } }
.xmb-land { animation: xmbLand ${LAND_MS}ms cubic-bezier(.4,0,.6,1) both; }
@keyframes xmbLand { from { transform: translateY(-12px) scale(1.12); } 70% { transform: translateY(2px) scale(.985); } to { transform: none; } }
.xmb-sway { animation: xmbSway 2.4s ease-in-out infinite; }
@keyframes xmbSway { 0%,100% { transform: translateY(0) rotate(-.7deg); } 50% { transform: translateY(-4px) rotate(.7deg); } }
.xmb-page-gone { pointer-events: none; animation: xmbPageGone 165ms cubic-bezier(.1,.6,.4,1) both; }
@keyframes xmbPageGone { to { transform: translateX(-420px); opacity: 0; } }
.xmb-page-come { animation: xmbPageCome 280ms cubic-bezier(.1,.7,.3,1) 190ms backwards, xmbFade 150ms linear 190ms backwards; }
@keyframes xmbPageCome { from { transform: translateX(300px); } }
.xmb-page-faded { pointer-events: none; animation: xmbFade 110ms linear reverse both; }
.xmb-page-shown { animation: xmbFade 130ms linear 110ms backwards; }
[data-cdb-frozen] *, [data-cdb-frozen] *::before, [data-cdb-frozen] *::after { animation-play-state: paused !important; }
.xmb-next { animation: xmbNext 1.5s linear infinite; }
@keyframes xmbNext { 0% { transform: translateX(-12px); opacity: 0; } 50% { transform: translateX(2px); opacity: 1; } 70% { opacity: 1; } 100% { transform: translateX(12px); opacity: 0; } }
.xmb-jump .xmb-anim { transition-duration: ${JUMP_MS}ms; }
.xmb-anim { --xmb-ease: cubic-bezier(.2,.7,.3,1); transition: transform 190ms var(--xmb-ease), opacity 190ms ease-out, width 190ms var(--xmb-ease), height 190ms var(--xmb-ease), left 190ms var(--xmb-ease), top 190ms var(--xmb-ease); }
/* Download Management's glass bubble (GlassPill draws it) round a download's logo. */
.xmb-pill { position: absolute; inset: 0 ${PILL_INSET * 100}%; }
.xmb-busy { animation: xmbBusy 1s steps(8) infinite; filter: drop-shadow(0 1px 2px rgba(0,0,0,.5)); }
@keyframes xmbBusy { to { transform: rotate(360deg); } }
@keyframes xmbBg { from { opacity: 0; } to { opacity: .9; } }
/* The startup splash's text (a game starting). */
@font-face { font-family: "XMB Splash"; src: url(${splashFont}) format("truetype"); }
@keyframes xmbSplashBlack { 0% { opacity: 0; } 9.6%, 21.2% { opacity: .5; } 36.5%, 100% { opacity: 1; } }
@keyframes xmbGamebootText { 0%, 11% { opacity: 0; transform: scale(1); } 26% { opacity: 1; } 42% { opacity: 1; transform: scale(1); } 50%, 100% { opacity: 0; transform: scale(1.25); } }
@keyframes xmbGamebootEnd { 0%, 91% { opacity: 0; } 100% { opacity: 1; } }
@keyframes xmbSplash {
  0%, 21.2% { opacity: 0; transform: scale(1); }
  48.8% { opacity: 1; }
  60.4% { opacity: 1; transform: scale(1); }
  66.2%, 100% { opacity: 0; transform: scale(1.25); }
}
/* Starting a game: the menu zooms towards you and fades, once the art has gone (launch.ts). */
.xmb-launch { transform-origin: 50% 45%; animation: xmbLaunch ${LAUNCH_MENU_MS}ms ease-in ${LAUNCH_MENU_DELAY_MS}ms forwards; }
@keyframes xmbLaunch { to { opacity: 0; transform: scale(1.3); } }
/* Coming back from a game quit while starting (arrival.ts): the background out of black, the categories and clock, then
   the column down into place. */
.xmb-arrive-veil { animation: xmbFade 1300ms ease-in reverse both; }
.xmb-arrive-menu { animation: xmbFade 350ms ease-out 900ms backwards; }
.xmb-arrive-column { animation: xmbArriveColumn 800ms cubic-bezier(.15,.7,.3,1) 1200ms backwards; }
@keyframes xmbArriveColumn { from { opacity: 0; transform: translateY(-110px); } }
/* Opened over a game: the menu settles in as the game darkens, never after (the dim alone reads as a flash of black,
   seen on device 2026-12). */
.xmb-open-dim { animation: xmbFade 200ms linear backwards; }
.xmb-open-menu { transform-origin: 50% 40%; animation: xmbFade 120ms linear backwards, xmbOpenMenu 250ms cubic-bezier(.1,.7,.3,1) backwards; }
@keyframes xmbOpenMenu { from { transform: scale(1.07); } }
.xmb-open-clock { animation: xmbFade 130ms linear 100ms backwards; }
[data-cdb-waiting] :is(.xmb-open-dim, .xmb-open-menu, .xmb-open-clock) { animation-play-state: paused; }
@keyframes xmbSlide { from { opacity: 0; transform: translateX(40px); } }
/* Folders: an item travels from where it was (--from, set on it) to where it's drawn, as the PS3's column slides into
   the strip beside an open folder and back out; the folder's contents fade in once it has. (Held only until they've
   played, "backwards": one still held over a row's transform or opacity would stop them easing as the list moves.) */
@keyframes xmbTravel { from { transform: var(--from); opacity: var(--from-o, 1); } }
.xmb-travel { transform-origin: 0 0; animation: xmbTravel ${FOLDER_MS}ms cubic-bezier(.2,.7,.3,1) backwards; }
.xmb-enter-late { animation: xmbFade 160ms ease-out ${FOLDER_IN_DELAY_MS}ms backwards; }
/* Selected text too long to fit, scrolled to its end and back (Marquee). */
.xmb-marquee { display: inline-block; will-change: transform; }
/* The PS3 side panel (colour picker, game options), measured from the PS3: a band of light in the panel colour, about 60%
   opaque, that starts right at the edge (so the edge takes the colour too), peaks ~40px in and eases down through a long
   soft tail by ~300px to a faint tint over the rest (SHEET_FADE). It's nearly even top to bottom. A faint white line
   lies along the edge, brightest across the middle and gone at the top and bottom. The colour sits in background-color so it
   can fade; the shape is two masks multiplied together. */
.xmb-sheet { animation: xmbSlide 220ms ease-out; }
.xmb-sheet-glow, .xmb-sheet-edge {
  position: absolute; top: 0; bottom: 0;
  -webkit-mask-composite: source-in; mask-composite: intersect;
}
.xmb-sheet-glow {
  left: 0; right: 0; opacity: .62;
  background-color: var(--xmb-sheet);
  transition: background-color 600ms ease-out;
  ${mask(`${SHEET_FADE}, ${SHEET_DOWN}`)}
}
.xmb-sheet-edge { left: 0; width: 1.5px; background: rgba(255,255,255,.28); ${mask(EDGE_DOWN)} }
/* Friends (PS3 friends list): bordered avatars, presence dots and the selected friend's card. */
.xmb-avatar { border: 2px solid rgba(255,255,255,.85); border-radius: 4px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.35); background: rgba(0,0,0,.25); }
.xmb-dot { display: inline-block; flex: none; border-radius: 50%; transition: width 190ms ease-out, height 190ms ease-out; box-shadow: inset 0 1px 2px rgba(255,255,255,.55), 0 0 3px rgba(0,0,0,.4); }
/* The card, as the PS3's: near solid in the friend's colour (the theme's by default) with a drop shadow, a faint light edge, the top half lighter to a line across the middle. */
.xmb-friend-card { position: absolute; border-radius: 10px; transition: opacity 190ms ease-out, top 190ms ease-out, background-color 600ms ease-out; background-color: rgba(var(--xmb-glow), .6); background-image: linear-gradient(180deg, rgba(255,255,255,.2), rgba(255,255,255,.08) 50%, rgba(255,255,255,0) 50%); border: 1px solid rgba(0,0,0,.25); box-shadow: 0 5px 14px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.18), inset 0 0 10px rgba(255,255,255,.1); }
.xmb-list-name, .xmb-swatch-name { color: #fff; text-shadow: ${TEXT_SHADOW}; }
.xmb-list-name { font-size: 21px; }
.xmb-swatch-name { font-size: 19px; }
/* Colour squares: flat colour, slightly rounded, soft shadow to the lower right. */
.xmb-swatch { position: absolute; width: 18px; height: 18px; border-radius: 3px; box-shadow: 1.5px 2px 3px rgba(0,0,0,.35); }
/* The highlight: a soft white glow hugging the square, breathing about every 1.2s (as on the PS3). */
@keyframes xmbHalo {
  0%,100% { box-shadow: 0 0 0 1.5px rgba(255,255,255,.95), 0 0 6px 2px rgba(255,255,255,.75), inset 0 0 4px rgba(255,255,255,.7), 1.5px 2px 3px rgba(0,0,0,.3); }
  50% { box-shadow: 0 0 0 1px rgba(255,255,255,.65), 0 0 4px 1px rgba(255,255,255,.4), inset 0 0 2px rgba(255,255,255,.35), 1.5px 2px 3px rgba(0,0,0,.3); }
}
.xmb-swatch-on { animation: xmbHalo 1.2s ease-in-out infinite; }
/* Your profile (the PS3's card): a glossy frame in your colour, a dark panel in it with a silver bar of headings. */
.xmb-profile { position: absolute; border-radius: 12px; overflow: hidden; box-shadow: 0 6px 22px rgba(0,0,0,.55), 0 2px 6px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.18); transition: background-color 200ms ease-out; }
.xmb-profile-panel { position: absolute; left: 6px; right: 6px; bottom: 6px; border-radius: 6px; background: #1c1c1c; box-shadow: 0 0 0 1px rgba(0,0,0,.5); overflow: hidden; }
.xmb-profile-page { position: absolute; inset: 0; transition: transform 320ms cubic-bezier(.3,.1,.2,1); }
.xmb-profile-dots { position: absolute; left: 0; right: 0; top: 0; height: 19px; background: linear-gradient(180deg, #6c6c6c, #464646); display: flex; align-items: center; justify-content: center; gap: 14px; }
.xmb-profile-dots span { width: 11px; height: 11px; border-radius: 50%; background: #252525; box-shadow: inset 0 1px 2px rgba(0,0,0,.6); }
.xmb-profile-dots span.xmb-profile-dot-on { background: #4a8fee; box-shadow: 0 0 4px rgba(74,143,238,.8); }
.xmb-profile-dots b { position: absolute; top: 2px; font-size: 13px; line-height: 15px; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.7); }
.xmb-profile-bar { position: absolute; left: 19px; width: 248px; top: 186px; height: 9px; border-radius: 5px; background: #6e6e6e; border: 1px solid rgba(255,255,255,.35); box-sizing: border-box; overflow: hidden; }
.xmb-profile-bar div { height: 100%; background: linear-gradient(180deg, #f6dc52, #b89012); }
.xmb-profile-act { position: absolute; height: 44px; border-radius: 6px; display: flex; align-items: center; justify-content: center; background: linear-gradient(180deg, rgba(150,150,150,.75), rgba(90,90,90,.75) 50%, rgba(60,60,60,.75) 50%, rgba(90,90,90,.75)); border: 1px solid rgba(255,255,255,.35); box-sizing: border-box; box-shadow: 0 3px 8px rgba(0,0,0,.45); opacity: .75; transition: opacity 120ms, box-shadow 120ms; }
.xmb-profile-act-on { opacity: 1; box-shadow: 0 0 12px 2px rgba(255,255,255,.55); border-color: rgba(255,255,255,.85); }
.xmb-profile-act > span { position: absolute; left: -9px; top: -11px; min-width: 20px; height: 23px; padding: 0 3px; box-sizing: border-box; border-radius: 3px; background: #f08a1d; color: #fff; font-size: 15px; line-height: 23px; text-align: center; }
.xmb-profile-heads { position: absolute; left: 0; right: 0; top: 103px; height: 25px; background: linear-gradient(180deg, #c4c4c4, #7c7c7c); }
.xmb-profile-value { position: absolute; top: 135px; height: 38px; display: flex; align-items: center; font-size: 38px; line-height: 38px; }
.xmb-profile-heads span { position: absolute; top: 2px; font-size: 18px; line-height: 21px; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.7); }
/* (the card's top, whole in its corner, clipped by the card's own, and gone by its left and lower edges: nothing to cut off against the card) */
.xmb-profile-video { position: absolute; top: 5px; right: 5px; width: 63%; height: 126px; overflow: hidden; pointer-events: none; transition: opacity 600ms ease-out; --fade: radial-gradient(ellipse 100% 100% at 100% 0%, #000 35%, rgba(0,0,0,.6) 65%, transparent 100%); -webkit-mask-image: var(--fade); mask-image: var(--fade); }
.xmb-profile-video video { width: 100%; height: 100%; object-fit: cover; object-position: right top; display: block; }
.xmb-profile-avatar { position: absolute; left: 6px; top: 6px; width: 115px; height: 115px; border-radius: 7px; overflow: hidden; background: rgba(0,0,0,.25); box-shadow: 0 2px 8px rgba(0,0,0,.4); }
/* View Profile: a small pill, the grey of the bars on the card. */
/* (its right edge just inside the end of a full row of trophies under it) */
.xmb-profile-button { position: absolute; right: 28px; top: 47px; height: 30px; padding: 0 14px 0 5px; border-radius: 15px; background: linear-gradient(180deg, #5a5a5a, #2e2e2e); box-shadow: 0 2px 7px rgba(0,0,0,.45); display: flex; align-items: center; gap: 8px; color: #fff; font-size: 15px; text-shadow: 0 1px 2px rgba(0,0,0,.7); white-space: nowrap; }
.xmb-profile-glyph { width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.xmb-profile-colours { position: absolute; border-radius: 2px; background: rgba(120,120,120,.88); border: 1px solid rgba(255,255,255,.35); box-shadow: 0 4px 14px rgba(0,0,0,.45); }
.xmb-bg { position: absolute; inset: 0; opacity: .9; animation: xmbBg 900ms ease-out; }
`;
