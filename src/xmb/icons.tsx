// White XMB-style glyphs on a 64×64 grid. Filled shapes use currentColor.
import { discordPath } from "../discord";
import { themeIcon } from "../themes";
import chatsPng from "../icons/chats.png";
import friendsPng from "../icons/friends.png";
import gamePng from "../icons/game.png";
import mailPng from "../icons/mail.png";
import musicPng from "../icons/music.png";
import networkPng from "../icons/network.png";
import steamNetworkPng from "../icons/steamnetwork.png";
import accountPng from "../icons/account.png";
import whatsNewPng from "../icons/whatsnew.png";
import accountInfoPng from "../icons/accountinfo.png";
import redeemPng from "../icons/redeem.png";
import privacyPng from "../icons/privacy.png";
import blockListPng from "../icons/blocklist.png";
import playersMetPng from "../icons/playersmet.png";
import photoPng from "../icons/photo.png";
import searchPng from "../icons/search.png";
import settingsPng from "../icons/settings.png";
import steamPng from "../icons/steam.png";
import usersPng from "../icons/users.png";
import addUserPng from "../icons/adduser.png";
import headsetPng from "../icons/headset.png";
import videoPng from "../icons/video.png";
import tvPng from "../icons/tv.png";
import powerPng from "../icons/power.png";
import restartPng from "../icons/restart.png";
import folderPng from "../icons/folder.png";
import gamesfolderPng from "../icons/gamesfolder.png";
import trophyPng from "../icons/trophy.png";
import downloadsPng from "../icons/downloads.png";
import chatPng from "../icons/chat.png";
import wrenchPng from "../icons/wrench.png";
import desktopPng from "../icons/desktop.png";
import moonPng from "../icons/moon.png";
import cartPng from "../icons/cart.png";
// The PS3's own Settings icons (the wrench already on them, but for System Update's).
import audioPng from "../icons/settings/audio.png";
import bluetoothPng from "../icons/settings/bluetooth.png";
import clockPng from "../icons/settings/clock.png";
import controllerPng from "../icons/settings/controller.png";
import displayPng from "../icons/settings/display.png";
import networkSettingsPng from "../icons/settings/network.png";
import systemPng from "../icons/settings/system.png";
import themePng from "../icons/settings/theme.png";
import musicFolderPng from "../icons/musicfolder.png";
import videoSettingsPng from "../icons/settings/video.png";
import updatePng from "../icons/settings/update.png";
import allSettingsPng from "../icons/settings/all.png";
import musicSettingsPng from "../icons/settings/music.png";
import notificationsPng from "../icons/settings/notifications.png";
import tvSettingsPng from "../icons/settings/tv.png";

/** The PS3's own category icons (src/icons), used in place of the drawn glyphs when no theme replaces them. */
const CATEGORY_PNG: Partial<Record<IconName, string>> = {
  users: usersPng,
  addUser: addUserPng,
  headset: headsetPng,
  settings: settingsPng,
  photo: photoPng,
  search: searchPng,
  music: musicPng,
  musicSettings: musicPng,
  tvSettings: tvSettingsPng,
  // (the icon pack's, where these were line drawings; and ours in its manner: Desktop, Suspend and the cart)
  tv: tvPng,
  power: powerPng,
  restart: restartPng,
  desktop: desktopPng,
  moon: moonPng,
  folder: folderPng,
  gamesFolder: gamesfolderPng,
  trophy: trophyPng,
  download: downloadsPng,
  downloads: downloadsPng,
  chat: chatPng,
  cart: cartPng,
  setting: wrenchPng,
  musicFolder: musicFolderPng,
  video: videoPng,
  game: gamePng,
  network: networkPng,
  steamNetwork: steamNetworkPng,
  account: accountPng,
  whatsNew: whatsNewPng,
  accountInfo: accountInfoPng,
  redeem: redeemPng,
  privacy: privacyPng,
  blockList: blockListPng,
  playersMet: playersMetPng,
  friends: friendsPng,
  // Friends & Chat and what's in it: the PS3's message and paper plane, and Steam's mark.
  mail: mailPng,
  chats: chatsPng,
  steam: steamPng,
  store: steamPng,
  update: updatePng,
};

const BRANDS = new Set<IconName>(["spotify", "appleMusic"]); // (their marks as they are, whatever the wave's colour)
const FOLDERS = new Set([folderPng, gamesfolderPng, musicFolderPng]); // (white whatever the wave's colour)
const COLOURED = new Set([steamNetworkPng, whatsNewPng]);

/** Those for the Settings column with the wrench already on them (used only where a wrench is asked for). */
const WRENCHED_PNG: Partial<Record<IconName, string>> = {
  controller: controllerPng,
  display: displayPng,
  clock: clockPng,
  wifi: networkSettingsPng,
  audio: audioPng,
  system: systemPng,
  theme: themePng,
  videoSettings: videoSettingsPng,
  bluetooth: bluetoothPng,
  settings: allSettingsPng,
  musicSettings: musicSettingsPng,
  tvSettings: tvSettingsPng,
  message: notificationsPng,
};

export type IconName =
  | "users"
  | "addUser"
  | "headset"
  | "settings"
  | "photo"
  | "music"
  | "video"
  | "game"
  | "search"
  | "network"
  | "steamNetwork"
  | "account"
  | "whatsNew"
  | "accountInfo"
  | "redeem"
  | "privacy"
  | "blockList"
  | "playersMet"
  | "friends"
  | "message"
  | "mail"
  | "chats"
  | "steam"
  | "discord"
  | "bell"
  | "decline"
  | "move"
  | "folder"
  | "tv"
  | "tvSet"
  | "gamesFolder"
  | "star"
  | "display"
  | "audio"
  | "controller"
  | "bluetooth"
  | "wifi"
  | "power"
  | "quit"
  | "moon"
  | "restart"
  | "update"
  | "desktop"
  | "store"
  | "cart"
  | "download"
  | "downloads"
  | "browser"
  | "chat"
  | "quick"
  | "info"
  | "system"
  | "play"
  | "trophy"
  | "cup"
  | "clock"
  | "check"
  | "theme"
  | "videoSettings"
  | "musicSettings"
  | "tvSettings"
  | "musicFolder"
  | "spotify"
  | "appleMusic"
  | "setting";

/** One edge of the Video icon's film, its left side at x: 13.5 wide, notched top and bottom, with three rounded holes. */
function filmEdge(x: number) {
  const hole = (y: number) => `M${x + 5.3} ${y}h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z`;
  const outline = `M${x + 1.5} 16h2.8v2h5v-2h2.7a1.5 1.5 0 0 1 1.5 1.5v29a1.5 1.5 0 0 1-1.5 1.5h-2.7v-2h-5v2h-2.8a1.5 1.5 0 0 1-1.5-1.5v-29a1.5 1.5 0 0 1 1.5-1.5z`;
  return outline + hole(21.5) + hole(29.5) + hole(37.5);
}

const S = { fill: "none", stroke: "currentColor", strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

// Shapes with parts cut out of them, built as plain outlines (no masks: a mask's id is shared by every icon on the page)

type Span = (y: number) => [number, number] | null;

/** The outline of the region whose row at each y (from y0 to y1) is span(y); rows where it's empty are left out. */
function scan(y0: number, y1: number, span: Span): string {
  const left: string[] = [];
  const right: string[] = [];
  const f = (n: number) => +n.toFixed(2);
  for (let y = y0; y <= y1 + 1e-9; y += 0.1) {
    const r = span(y);
    if (!r || r[1] - r[0] < 0.05) continue;
    left.push(`${f(r[0])} ${f(y)}`);
    right.unshift(`${f(r[1])} ${f(y)}`);
  }
  return left.length ? `M${[...left, ...right].join("L")}Z` : "";
}

/** Half the width of an ellipse (or circle) at y; NaN outside it. */
const half = (cy: number, rx: number, ry: number, y: number) => rx * Math.sqrt(1 - ((y - cy) / ry) ** 2);
const clip = (a: [number, number], b: [number, number]): [number, number] | null => {
  const l = Math.max(a[0], b[0]);
  const r = Math.min(a[1], b[1]);
  return r > l ? [l, r] : null;
};

// The friend behind: its head and shoulders, less what's within a gap of the friend in front (head r 9.5 at 24,23;
// shoulders: the top half of an ellipse 17 by 16 at 24,52).
const FRIEND_BEHIND = (() => {
  const G = 2.6;
  const frontRight = (y: number) => {
    let r = -99;
    for (let dy = -G; dy <= G; dy += 0.2) {
      const yy = y + dy;
      const out = Math.sqrt(Math.max(0, G * G - dy * dy)); // (a gap of G all round)
      const h = half(23, 9.5, 9.5, yy);
      if (h > 0) r = Math.max(r, 24 + h + out);
      const b = yy <= 52 ? half(52, 17, 16, yy) : NaN;
      if (b > 0) r = Math.max(r, 24 + b + out);
    }
    return r;
  };
  const head = scan(10, 26, (y) => {
    const h = half(18, 7.5, 7.5, y);
    return h > 0 ? clip([43 - h, 43 + h], [frontRight(y), 99]) : null;
  });
  const body = scan(31, 47, (y) => {
    const h = half(47, 15, 16, y);
    return h > 0 ? clip([44 - h, 44 + h], [frontRight(y), 99]) : null;
  });
  return head + body;
})();

const GLYPHS: Record<Exclude<IconName, "setting">, JSX.Element> = {
  // (pictures only: see CATEGORY_PNG)
  steamNetwork: <></>,
  account: <></>,
  whatsNew: <></>,
  accountInfo: <></>,
  redeem: <></>,
  privacy: <></>,
  blockList: <></>,
  playersMet: <></>,
  // The category icons: filled, as the PS3's are (the detail cut out of them), each with its middle on y 32
  headset: <path fill="none" stroke="currentColor" strokeWidth={6} d="M14 40V30a18 18 0 0 1 36 0v10M50 42c0 8-8 12-16 12" />,
  addUser: (
    <g fill="currentColor">
      <circle cx="28" cy="23" r="10" />
      <path d="M8 56C8 44 17 37 28 37S48 44 48 56Z" />
      <path d="M47 8h6v7h7v6h-7v7h-6v-7h-7v-6h7z" />
    </g>
  ),
  users: (
    <g fill="currentColor" transform="translate(0 -0.5)">
      <circle cx="32" cy="21" r="10" />
      <path d="M12 54C12 42 21 35 32 35S52 42 52 54Z" />
    </g>
  ),
  // The PS3 Settings column icon is a toolbox: its lid line and latch cut out of it, the handle on top.
  settings: (
    <g transform="translate(0 -1)">
      <path d="M24 25v-7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M11 24h42a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V27a3 3 0 0 1 3-3zM8 35.2v2.6h20v4.4h8v-4.4h20v-2.6H33.5v4.4h-3v-4.4z"
      />
    </g>
  ),
  // A framed picture: the frame, and inside it a sun and hills.
  photo: (
    <g fill="currentColor">
      <path fillRule="evenodd" d="M11 14h42a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3zM13.5 19.5v25h37v-25z" />
      <path d="M13.5 44.5L25 32l8 8 8-10 9.5 11.5v3z" />
      <circle cx="22" cy="26" r="3.6" />
    </g>
  ),
  // Two beamed quavers. Each stem runs down the right of its note head and stops where the head is widest,
  // so no corner of it shows outside the head.
  music: (
    <g fill="currentColor" transform="translate(0 1.1)">
      <path d="M23.2 15.6L52.8 9.2v8.4L23.2 24z" />
      <rect x="23.2" y="18" width="3.6" height="25.9" />
      <rect x="49.2" y="12" width="3.6" height="26.9" />
      <ellipse cx="19.5" cy="45" rx="7.5" ry="5.6" transform="rotate(-20 19.5 45)" />
      <ellipse cx="45.5" cy="40" rx="7.5" ry="5.6" transform="rotate(-20 45.5 40)" />
    </g>
  ),
  // The PS3's Video icon: two strips of film edge, standing, three sprocket holes down each and a notch in either end,
  // joined by a thin bar at the top and bottom of an open frame.
  video: (
    <g fill="currentColor">
      <path fillRule="evenodd" d={filmEdge(6)} />
      <path fillRule="evenodd" d={filmEdge(44.5)} />
      <path d="M19.5 20.5h25v3.5h-25zM19.5 40h25v3.5h-25z" />
    </g>
  ),
  // The PS3's Game icon: a DualShock 3 from above, solid. A flat top with its shoulders a little raised at the ends,
  // and the two grips flaring out and down from either side of a high arch.
  game: (
    <g fill="currentColor" transform="translate(0 -0.5)">
      <path d="M14 15C22 13 26 16.5 32 16.5S42 13 50 15C56 16 58.5 22 59.5 30S61 46 58 49C55 52 50 51.5 48 47.5S44 39 40 37.2C37 35.8 27 35.8 24 37.2S18 43.5 16 47.5S9 52 6 49C3 46 3.5 38 4.5 30S8 16 14 15Z" />
    </g>
  ),
  // The PS3 Network icon: a wire globe in thick lines (its rim, the equator, two latitudes bowed in towards it,
  // and the middle meridian with an oval one round it).
  network: (
    <g fill="none" stroke="currentColor" strokeWidth="2.8">
      <circle cx="32" cy="32" r="19.5" strokeWidth="4.4" />
      <ellipse cx="32" cy="32" rx="8.6" ry="19.5" />
      <path d="M32 12.5v39M12.5 32h39M15.8 21.1Q32 28.4 48.2 21.1M15.8 42.9Q32 35.6 48.2 42.9" />
    </g>
  ),
  // Two people, the one behind (smaller, up and to the right) with a gap cut where the one in front overlaps it.
  bell: (
    <path
      fill="currentColor"
      d="M32 6a4 4 0 0 1 4 4v2c8 2 13 9 13 18v10l6 8v3H9v-3l6-8V30c0-9 5-16 13-18v-2a4 4 0 0 1 4-4ZM25 55h14a7 7 0 0 1-14 0Z"
    />
  ),
  decline: <path fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" d="M16 16l32 32M48 16L16 48" />,
  message: <path fill="currentColor" d="M12 12h40a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H30L17 56V46h-5a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z" />,
  // (the pictures above are what's shown; these only where the XMB's own drawn icons are asked for)
  mail: <path fill="currentColor" fillRule="evenodd" d="M8 17h48v32H8zM42 23v9h8v-9z" />,
  chats: <path fill="currentColor" d="M6 14h52L44 52 32 40l-9 8V34z" />,
  discord: discordPath,
  steam: (
    <g {...S}>
      <circle cx="43" cy="24" r="13" />
      <circle cx="43" cy="24" r="5" />
      <path d="M8 34l20 9M32 30L18 40M38 36l-10 10" />
    </g>
  ),
  friends: (
    <g fill="currentColor" transform="translate(0 0.7)">
      <path d={FRIEND_BEHIND} />
      <circle cx="24" cy="23" r="9.5" />
      <path d="M7 52C7 42 15 36 24 36S41 42 41 52Z" />
    </g>
  ),
  move: (
    <g {...S}>
      <path d="M32 10v44M10 32h44M25 17l7-7 7 7M25 47l7 7 7-7M17 25l-7 7 7 7M47 25l7 7-7 7" />
    </g>
  ),
  search: (
    <>
      <circle cx="26" cy="26" r="16" {...S} />
      <path d="M38 38l16 16" {...S} strokeWidth={7} />
    </>
  ),
  // TV/Video Services: a set with its signal coming off the corner, and the PS3's little colour-bar one under it
  tv: (
    <g>
      <path fill="currentColor" fillRule="evenodd" d="M7 22h31a4 4 0 0 1 4 4v29a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4zm4 8v21h23V30z" />
      <path fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" d="M47 8a9 9 0 0 0 9 9M38 8a18 18 0 0 0 18 18" />
      <circle cx="56" cy="8" r="3.8" fill="currentColor" />
    </g>
  ),
  tvSet: (
    <g>
      <defs>
        <linearGradient id="xmbTvBezel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a9498" />
          <stop offset=".45" stopColor="#3a3134" />
          <stop offset="1" stopColor="#17100f" />
        </linearGradient>
        <linearGradient id="xmbTvShine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="7.5" width="61" height="49" rx="11" fill="url(#xmbTvBezel)" stroke="#e8e8ea" strokeWidth="1.6" />
      <path fill="#c8102e" d="M9 15h12v29H9z" />
      <path fill="#f2c200" d="M21 15h11v29H21z" />
      <path fill="#14a89a" d="M32 15h11v29H32z" />
      <path fill="#2a7fd4" d="M43 15h12v29H43z" />
      <path d="M3 18Q4 9 13 9h38q9 0 10 9v7Q32 20 3 30z" fill="url(#xmbTvShine)" />
      <circle cx="32" cy="11.5" r="1.4" fill="#e03a2f" />
      <g stroke="#cfcfd4" strokeWidth="1" fill="none">
        <path d="M20.5 52.500l2.500-4.500 2.500 4.500z" />
        <circle cx="29" cy="50.3" r="2.300" />
        <path d="M33.800 48l4.500 4.500M38.3 48l-4.500 4.500" />
        <path d="M40.800 48h4.500v4.500h-4.500z" />
      </g>
    </g>
  ),
  folder: (
    <g {...S}>
      <path d="M8 18a3 3 0 0 1 3-3h13l5 5h24a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" />
    </g>
  ),
  // All Games: the folder with the Game category's controller in it (as the PS3's game folders).
  gamesFolder: (
    <g>
      <path {...S} d="M8 18a3 3 0 0 1 3-3h13l5 5h24a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" />
      <image href={gamePng} x="15.65" y="19" width="32.7" height="32.7" />
    </g>
  ),
  star: (
    <g {...S}>
      <path d="M32 9l6.8 14.2 15.2 2-11 10.8 2.7 15.2L32 44l-13.7 7.2L21 36 10 25.2l15.2-2z" />
    </g>
  ),
  display: (
    <g {...S}>
      <rect x="8" y="12" width="48" height="32" rx="3" />
      <path d="M24 54h16M32 44v10" />
    </g>
  ),
  audio: (
    <g {...S}>
      <path d="M10 26h10l12-10v32L20 38H10z" />
      <path d="M40 24c3 2 4 5 4 8s-1 6-4 8M46 18c5 4 7 9 7 14s-2 10-7 14" />
    </g>
  ),
  controller: (
    <g {...S}>
      <rect x="6" y="20" width="52" height="24" rx="12" />
      <path d="M18 28v8M14 32h8" />
      <circle cx="44" cy="29" r="1.6" fill="currentColor" />
      <circle cx="48" cy="35" r="1.6" fill="currentColor" />
    </g>
  ),
  bluetooth: (
    <g {...S}>
      <path d="M22 20l20 22-10 10V12l10 10-20 22" />
    </g>
  ),
  wifi: (
    <g {...S}>
      <path d="M8 26c14-12 34-12 48 0M16 34c9-8 23-8 32 0M24 42c5-4 11-4 16 0" />
      <circle cx="32" cy="50" r="2.4" fill="currentColor" />
    </g>
  ),
  power: (
    <g {...S}>
      <path d="M32 10v20M20 18a18 18 0 1 0 24 0" />
    </g>
  ),
  // The PS3's Quit Game: a disc in outline, cut in two by a slanting gap (measured from it).
  quit: (
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M44.95 14.21A22 22 0 0 1 24.21 52.57ZM46 20.68A18 18 0 0 1 30.19 49.91ZM19.05 49.79A22 22 0 0 1 39.79 11.43ZM18 43.32A18 18 0 0 1 33.81 14.09Z"
    />
  ),
  cart: (
    <g {...S}>
      <path d="M7 13h8l7 29h27l7-21H17.5" strokeWidth={4} />
      <circle cx="26" cy="51" r="4" fill="currentColor" stroke="none" />
      <circle cx="45" cy="51" r="4" fill="currentColor" stroke="none" />
    </g>
  ),
  moon: (
    <g {...S}>
      <path d="M44 42A18 18 0 0 1 26 14a18 18 0 1 0 24 24 18 18 0 0 1-6 4z" />
    </g>
  ),
  restart: (
    <g {...S}>
      <path d="M50 32a18 18 0 1 1-6-13.4M50 10v12H38" />
    </g>
  ),
  // System Update: two arrows chasing each other round, as on the PS3.
  update: (
    <g {...S}>
      <path d="M13 30a19 19 0 0 1 32-12.5M45 8v10H35M51 34a19 19 0 0 1-32 12.5M19 56V46h10" />
    </g>
  ),
  desktop: (
    <g {...S}>
      <rect x="8" y="12" width="48" height="32" rx="3" />
      <path d="M8 36h48M24 54h16M32 44v10" />
    </g>
  ),
  // Steam's logo, as Steam's own UI draws it (its SteamLogo icon, on a 36 grid: made 48 wide here).
  store: (
    <g fill="currentColor" transform="translate(3.2 3.2) scale(1.6)">
      <path d="M17.974 3C10.0808 3 3.61438 9.07573 3 16.7967L11.0534 20.121C11.7357 19.6551 12.56 19.383 13.447 19.383C13.5265 19.383 13.6056 19.3849 13.684 19.3892L17.2658 14.2073C17.2658 14.1826 17.2652 14.1585 17.2652 14.1342C17.2652 11.0149 19.807 8.47686 22.9319 8.47686C26.0568 8.47686 28.5987 11.0149 28.5987 14.1342C28.5987 17.2532 26.0568 19.7915 22.9319 19.7915C22.8887 19.7915 22.8463 19.7903 22.8035 19.7889L17.6954 23.4276C17.6981 23.4944 17.7004 23.5615 17.7004 23.6287C17.7004 25.9704 15.7923 27.8749 13.447 27.8749C11.3885 27.8749 9.66695 26.4079 9.27686 24.4652L3.51756 22.0881C5.30075 28.3844 11.0953 33 17.974 33C26.2726 33 33 26.2842 33 18.0001C32.9999 9.71534 26.2725 3 17.974 3Z" />
      <path d="M12.4163 25.7599L10.5704 24.9989C10.8977 25.6791 11.4633 26.2478 12.2149 26.5608C13.8388 27.2363 15.7116 26.4665 16.3884 24.8446C16.7162 24.0596 16.7186 23.193 16.3933 22.4064C16.0691 21.6196 15.457 21.0054 14.6698 20.6778C13.889 20.3538 13.0526 20.3656 12.317 20.6422L14.2241 21.4296C15.4222 21.928 15.9884 23.3013 15.4894 24.497C14.9906 25.6931 13.6143 26.2586 12.4163 25.7599Z" />
      <path d="M26.7079 14.1338C26.7079 12.0555 25.0142 10.3645 22.9321 10.3645C20.8502 10.3645 19.1559 12.0554 19.1559 14.1338C19.1559 16.2122 20.8501 17.9027 22.9321 17.9027C25.0141 17.9027 26.7079 16.2122 26.7079 14.1338ZM20.1018 14.1273C20.1018 12.5634 21.372 11.296 22.9384 11.296C24.505 11.296 25.7749 12.5634 25.7749 14.1273C25.7749 15.6912 24.5051 16.9586 22.9384 16.9586C21.372 16.9585 20.1018 15.6912 20.1018 14.1273Z" />
    </g>
  ),
  download: (
    <g {...S}>
      <path d="M32 10v30M20 28l12 12 12-12M12 50h40" />
    </g>
  ),
  // Download Management, as on the PS3: two dots falling into a downward triangle.
  downloads: (
    <g {...S}>
      <circle cx="32" cy="9" r="3.4" fill="currentColor" stroke="none" />
      <circle cx="32" cy="20" r="3.4" fill="currentColor" stroke="none" />
      <path d="M18 32h28L32 55z" strokeWidth={5.5} />
    </g>
  ),
  browser: (
    <g {...S}>
      <rect x="8" y="12" width="48" height="40" rx="3" />
      <path d="M8 22h48" />
      <circle cx="14" cy="17" r="1" fill="currentColor" />
      <circle cx="19" cy="17" r="1" fill="currentColor" />
    </g>
  ),
  chat: (
    <g {...S}>
      <path d="M10 14h44v28H28l-10 9v-9h-8z" />
    </g>
  ),
  quick: (
    <g fill="currentColor">
      <circle cx="16" cy="32" r="5" />
      <circle cx="32" cy="32" r="5" />
      <circle cx="48" cy="32" r="5" />
    </g>
  ),
  info: (
    <g {...S}>
      <circle cx="32" cy="32" r="22" />
      <path d="M32 29v14" />
      <circle cx="32" cy="21" r="1.6" fill="currentColor" />
    </g>
  ),
  // The PS3 Theme Settings icon: a picture with the wave across it.
  videoSettings: <path fill="currentColor" d="M10 14h44v36H10zM18 20v10h28V20zm0 16v8h28v-8z" />,
  musicSettings: <path fill="currentColor" d="M24 10l28-4v34a9 8 0 1 1-6-7.5V18l-16 2.3V48a9 8 0 1 1-6-7.5z" />,
  tvSettings: <path fill="currentColor" d="M10 18h36v32H10zM16 24v20h24V24zM48 8h6v6h-6z" />,
  musicFolder: <path fill="currentColor" d="M8 14h18l5 6h25v34H8zM14 26v22h36V26z" />,
  // (Spotify's mark, white like the rest: its three arcs cut out of the disc)
  appleMusic: (
    // (in its own colours, not the menu's white)
    <>
      <linearGradient id="xmb-apple" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fb5c74" />
        <stop offset="1" stopColor="#fa233b" />
      </linearGradient>
      <rect x="6" y="6" width="52" height="52" rx="12" fill="url(#xmb-apple)" stroke="none" />
      <path
        fill="#fff"
        stroke="none"
        d="M24.4 19.2c0-1.1.5-1.7 1.6-1.9l16.6-3.4c.9-.2 1.4.4 1.4 1.3V40c0 2.9-1.8 5.1-4.8 5.7-3.1.7-5.6-.9-5.9-3.5-.3-2.5 1.2-4.6 3.9-5.2l3-.6c.8-.2 1.2-.7 1.2-1.5V23.6c0-.8-.5-1.2-1.3-1l-12.5 2.6c-.7.1-.9.5-.9 1.2v17.2c0 2.9-1.8 5.1-4.8 5.7-3.1.7-5.6-.9-5.9-3.5-.3-2.5 1.2-4.6 3.9-5.2l3-.6c.9-.2 1.5-.8 1.5-1.7z"
      />
    </>
  ),
  spotify: (
    <>
      <mask id="xmb-spotify">
        <rect width="64" height="64" fill="#fff" />
        <g fill="none" stroke="#000" strokeLinecap="round">
          <path d="M14 23.5C26 20 41 21 51 27.5" strokeWidth="5.5" />
          <path d="M16 34.5C26 32 38 33.5 46.5 38.5" strokeWidth="4.6" />
          <path d="M18 44C26 42 35 43.5 42 47.5" strokeWidth="3.8" />
        </g>
      </mask>
      <circle cx="32" cy="32" r="29" fill="currentColor" mask="url(#xmb-spotify)" />
    </>
  ),
  theme: (
    <g {...S}>
      <rect x="8" y="14" width="48" height="36" rx="3" />
      <path d="M8 38c10-8 18-8 26-3s14 5 22-3" />
    </g>
  ),
  clock: (
    <g {...S}>
      <circle cx="32" cy="32" r="22" />
      <path d="M32 18v14l9 6" />
    </g>
  ),
  check: (
    <g {...S}>
      <path d="M14 33l12 12 24-26" />
    </g>
  ),
  play: (
    <g {...S}>
      <path d="M20 12l32 20-32 20z" />
    </g>
  ),
  trophy: (
    <g {...S}>
      <path d="M20 10h24v14a12 12 0 0 1-24 0zM20 16H10c0 8 4 12 10 13M44 16h10c0 8-4 12-10 13M32 36v8M22 54h20M26 44h12v10H26z" />
    </g>
  ),
  // Trophy Collection's: a solid cup, its handles open loops, on a stem and a stepped base (as the PS3's).
  cup: (
    <g fill="currentColor">
      <path d="M16 11h32v9c0 10.5-6.5 17.5-13 19h-6c-6.5-1.5-13-8.5-13-19z" />
      <path d="M17 15h-6c-1.6 0-2.4 1.4-2.1 3.4.9 6.4 5.6 10.6 11.1 11.6" fill="none" stroke="currentColor" strokeWidth="4.4" />
      <path d="M47 15h6c1.6 0 2.4 1.4 2.1 3.4-.9 6.4-5.6 10.6-11.1 11.6" fill="none" stroke="currentColor" strokeWidth="4.4" />
      <path d="M29 38h6v6h-6z" />
      <path d="M25.5 44h13l2.5 7h-18z" />
      <rect x="20" y="50.5" width="24" height="4.5" rx="1" />
    </g>
  ),
  system: (
    <g {...S}>
      <circle cx="32" cy="32" r="8" />
      <path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M15 49l6-6M43 21l6-6" />
    </g>
  ),
};

/**
 * The PS3 settings mark: a white disc with a wrench cut out of it (the background
 * shows through). Every instance shares one mask definition, so the id can repeat.
 */
const WRENCH_DISC = (
  <>
    <defs>
      <mask id="xmb-wrench-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
        <rect width="64" height="64" fill="#fff" />
        {/* Drawn upright (head at the top), then turned 45° so the head points top-right. */}
        <g transform="rotate(45 32 32)">
          <rect x="28.5" y="27" width="7" height="25" rx="3.5" fill="#000" />
          <circle cx="32" cy="20.5" r="10" fill="#000" />
          {/* the jaw: a slot whose sides widen slightly going in, with a gently curved bottom */}
          <path d="M28.6 8 L35.4 8 L36 17 Q32 21.5 28 17 Z" fill="#fff" />
        </g>
      </mask>
    </defs>
    <circle cx="32" cy="32" r="26" fill="currentColor" mask="url(#xmb-wrench-cut)" />
  </>
);

/**
 * `plain` keeps the XMB's own icon even when a PS3 theme is installed (a "Please wait..." screen's).
 * Themed icons follow theme changes through XMBHome, which re-renders on them.
 */
export function Icon({ name, size, badge, plain }: { name: IconName; size: number; badge?: boolean; plain?: boolean }) {
  // An installed PS3 theme's own icon (its settings icons already include the wrench disc), or the category's.
  const themed = plain ? undefined : themeIcon(name === "musicSettings" ? "music" : name);
  const wrenched = badge && !themed ? WRENCHED_PNG[name] : undefined;
  const src = themed ?? wrenched ?? CATEGORY_PNG[name];
  if (src) {
    // (the wrenched ones have room around them, made up for; the see-through look is in the pictures)
    // (drawn larger, not scaled after: scaling would blur them)
    const px = wrenched ? size * 1.2 : size;
    const look = wrenched ? { margin: (size - px) / 2 } : undefined;
    // (the white pictures are used as the icon's shape, so it can take on the wave's colour; themes' and coloured ones as they are)
    const img =
      themed || COLOURED.has(src) ? (
        <img src={src} width={px} height={px} style={{ display: "block", objectFit: "contain", ...look }} />
      ) : (
        <div style={{ width: px, height: px, background: FOLDERS.has(src) ? "#fff" : "var(--xmb-icon, #fff)", WebkitMask: `url("${src}") center / contain no-repeat`, ...look }} />
      );
    if ((themed && name !== "musicSettings") || wrenched || !badge) return img;
    return (
      <div style={{ position: "relative", width: size, height: size }}>
        {img}
        <svg viewBox="0 0 64 64" width={size} height={size} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <g transform="translate(-5 -5) scale(0.4)">{WRENCH_DISC}</g>
        </svg>
      </div>
    );
  }
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible", ...(BRANDS.has(name) ? { color: "#fff" } : { opacity: 0.8, color: "var(--xmb-icon, currentColor)" }) }}>
      {name === "setting" ? WRENCH_DISC : GLYPHS[name as Exclude<IconName, "setting">]}
      {/* Items in the PS3's Settings column carry a small wrench disc on their top-left corner. */}
      {/* Tucked onto the corner (barely past the icon's box) so it never runs into the category label above. */}
      {badge && <g transform="translate(-5 -5) scale(0.4)">{WRENCH_DISC}</g>}
    </svg>
  );
}
