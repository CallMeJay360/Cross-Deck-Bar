// Steam's pop-ups as the PS3 showed its notifications: a banner at the top right, where the clock is, silent but for
// trophies. Steam still makes each pop-up (so its own notification settings hold, and it shows over games too); it's
// asked to put it at the top right, and what it draws there is swapped for the banner, with its own words.
import { afterPatch } from "@decky/ui";
import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { timeToast } from "./bannerTime";
import { popupComing } from "./launchCover";
import { fromDiscord, offerView, viewOf } from "./bannerView";
import { discordPath } from "./discord";
import friendsPng from "./icons/friends.png";
import { getSettings, subscribeSettings } from "./settings";
import { signal } from "./signal";
import { FONT } from "./xmb/common";
import { Cup, Tier, tierOf } from "./xmb/TrophyPage";

// Steam's numbers for its notifications.
const ACHIEVEMENT = 5;
const ONLINE = 4;
const MESSAGES = new Set([8, 9]); // a friend's, a group chat's
const FRIENDS = new Set([2, 3, 4, 8, 9, 10, 17]); // invites, friend online / in a game, messages, voice chat
const POPUP = 1; // where the pop-up is drawn (the tray and Quick Access list them too, and are left alone)
const TOP_RIGHT = 1; // Steam's notification positions

// Where the PS3 had it (measured from a video of it): level with the status bar, in Big Picture's CSS px (924 wide).
export const BANNER = { height: 58, min: 190, max: 281, top: 40, right: 43 };
const INSET = { x: BANNER.right, y: BANNER.top };
// Steam puts its own gap above a pop-up at the top, besides ours: taken away. And its window made tall enough for a
// banner grown to fit a long message. (Both by Steam's names for them.)
const WINDOW = ".k6iWTEEifb0-.wik-rfEIZmI- { top: 0 !important; height: 160px !important; }";
const STYLE_ID = "deckyxmb-popups";

// Steam slides its pop-ups in from the side: the banner fades in instead (the slide's keyframes, by Steam's name for
// them, redone while a banner's up). It fades out by Steam's own.
// (and the banner at the window's top, not its middle, so that it grows downwards)
const FADE_IN = "@keyframes jNIm4N4EoI0- { from { opacity: 0 } to { opacity: 1 } } [role=alert] { align-items: flex-start !important; }";

/** Banners on screen: the XMB's clock makes way for them. */
let showing = 0;
const changed = signal();
export function useBannerShowing(): boolean {
  changed.use();
  return showing > 0;
}

/** An earned trophy, as the PS3's banner had it: its picture, and its cup small beside its name. */
export interface Earned {
  name: string;
  tier: Tier;
  image?: string;
}

// Steam's own picture of the PlayStation button, for the PlayStation and XMB controller symbols.
const PS_BUTTON = "https://steamloopback.host/steaminputglyphs/ps4_button_logo.svg";

/** The Steam button as Controller Symbols has the others: the PlayStation button, or (Steam's own symbols) its name. */
function SteamButton() {
  if (getSettings().controllerGlyphs === "steam") {
    return <span style={{ padding: "0 5px", border: "1px solid currentColor", borderRadius: 7, fontSize: 9.5 }}>STEAM</span>;
  }
  return <img src={PS_BUTTON} alt="PS" style={{ width: 16, height: 16, verticalAlign: "-4px" }} />;
}

export function Banner({ text, friend, discord, trophy, press }: { text?: string; friend?: boolean; discord?: boolean; trophy?: Earned; press?: boolean }) {
  useEffect(() => {
    showing++;
    changed.notify();
    return () => {
      showing--;
      changed.notify();
    };
  }, []);
  const box: CSSProperties = {
    width: "max-content",
    minWidth: BANNER.min,
    maxWidth: BANNER.max,
    minHeight: BANNER.height, // (taller for text that needs it)
    marginLeft: "auto",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "7px 14px",
    background: "rgba(48, 53, 51, 0.96)", // (all but solid, sampled from a close-up of the PS3's)
    border: "1px solid rgb(61, 64, 63)",
    textShadow: "1px 1px 2px rgba(0, 0, 0, 0.8)",
    borderRadius: 6,
    color: "#fff",
    fontFamily: FONT,
    fontSize: 13.5,
    lineHeight: "17px",
    textAlign: "left",
  };
  return (
    <div style={box}>
      {discord ? (
        <svg width={32} height={32} viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
          {discordPath}
        </svg>
      ) : (
        friend && <img src={friendsPng} style={{ width: 32, height: 32, objectFit: "contain", flexShrink: 0 }} />
      )}
      {trophy?.image && (
        <img
          src={trophy.image}
          style={{ width: 44, height: 44, objectFit: "cover", flexShrink: 0 }}
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
      <div style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 7, WebkitBoxOrient: "vertical", whiteSpace: "pre-line" }}>
        {trophy ? (
          <>
            {"You have earned a trophy.\n"}
            <span style={{ display: "inline-block", verticalAlign: "-2px", marginRight: 3 }}>
              <Cup tier={trophy.tier} size={14} />
            </span>
            {trophy.name}
          </>
        ) : (
          text
        )}
        {press && (
          <div style={{ marginTop: 3, fontSize: 11.5, opacity: 0.8 }}>
            Press <SteamButton /> to view
          </div>
        )}
      </div>
    </div>
  );
}

const TIME = /^\d{1,2}[:.]\d{2}(\s?[AP]\.?M\.?)?$/i;

/** What the banner says, from the pieces of Steam's pop-up (a name, what it did...), as the PS3 put it. */
export function wordsFor(type: number, pieces: string[], discord = false): string {
  const parts = pieces.map((p) => p.trim()).filter((p) => p && !TIME.test(p));
  if (discord && parts.length) return discordWords(parts);
  if (MESSAGES.has(type) && parts.length > 1) {
    let subject = parts.slice(1).join(" ");
    // ("Alex invited you to play Portal 2": the sender's named above, so the game is what's to be seen)
    const game = /\binvited you to play (.+?)\.?$/i.exec(subject)?.[1];
    if (game) subject = `Game invite - ${game}`;
    return `A message has been received.\nSender: ${parts[0]}\nSubject: ${subject}`;
  }
  const line = parts.reduce((all, p) => {
    if (!all) return p;
    p = p.replace(/^Friend (?=is )/, ""); // ("Alex", "Friend is now online": "Alex is now online")
    const runsOn = /^\p{Ll}/u.test(p) || /[.!?:…]$/.test(all) || /\bplaying$/i.test(all);
    return `${all}${runsOn ? " " : ": "}${p}`;
  }, "");
  return type === ONLINE && line && !/[.!]$/.test(line) ? `${line}.` : line;
}

/** A Discord notice's words, saying it's Discord's: a message, one of Steamcord's own (an update, say), or a call or share. */
function discordWords([who, ...rest]: string[]): string {
  const said = rest.join(" ");
  if (!said) return `Discord\n${who}`; // (its name or its words not in yet)
  if (who === "Steamcord") return `Steamcord (Discord plugin)\n${said}`;
  if (/^(📞|🖥|📷)/u.test(said)) return `Discord\n${who}: ${said}`;
  return `A Discord message has been received.\nSender: ${who}\nSubject: ${said}`;
}

function piecesIn(el: HTMLElement): string[] {
  const walk = el.ownerDocument.createTreeWalker(el, 4 /* text nodes */);
  const parts: string[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const tag = n.parentElement?.tagName;
    if (tag !== "STYLE" && tag !== "title") parts.push(n.nodeValue ?? "");
  }
  return parts;
}

/** An achievement just earned, as a PS3 trophy, its cup by how rare it is (as the trophy page). Nothing for anything else (progress towards one keeps Steam's words). */
export function trophyOf(type: number, data: any): Earned | undefined {
  if (type !== ACHIEVEMENT) return;
  try {
    if (!data.achieved()) return;
    const name = String(data.name() ?? "");
    const rarity = Number(data.global_achieved_pct()) || 100; // (not known: bronze)
    return { name, tier: tierOf({ rarity } as Parameters<typeof tierOf>[0]), image: String(data.image_url?.() ?? "") || undefined };
  } catch {
    return; // Steam's words
  }
}

// The low battery warning on a TV or monitor, where the pop-up's window is narrower than the banner's usual width: no
// wider than its words need, so its right edge isn't cut off.
const LOW_BATTERY = 6; // Steam's number for it
const TIGHT = "@media (max-width: 230px) { .deckyxmb-tight > div:last-child { min-width: 0 !important; padding: 7px 8px !important; } }";

/** Steam's pop-up drawn out of sight, and the banner saying what it says. */
function FromSteam({ type, data, children }: { type: number; data: any; children: ReactNode }) {
  const trophy = trophyOf(type, data);
  const [view] = useState(() => viewOf(type, data));
  useEffect(() => (view ? offerView(view) : undefined), []);
  const steams = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  useLayoutEffect(() => {
    const el = steams.current;
    if (!el) return;
    const read = () => setText(wordsFor(type, piecesIn(el), fromDiscord(type, data)));
    read();
    // (a friend's name, say, can arrive after it's drawn)
    const watch = new (el.ownerDocument.defaultView as any).MutationObserver(read);
    watch.observe(el, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, []);
  return (
    // (the pop-up's window wide but for Steam's own margin, so the banner is at its right)
    <div className={type === LOW_BATTERY ? "deckyxmb-tight" : undefined} style={{ width: "calc(100vw - 20px)", maxWidth: 301 }}>
      <style>{FADE_IN + TIGHT}</style>
      <div ref={steams} style={{ display: "none" }}>
        {children}
      </div>
      {trophy ? <Banner trophy={trophy} press={!!view} /> : text && <Banner text={text} friend={FRIENDS.has(type)} discord={fromDiscord(type, data)} press={!!view} />}
    </div>
  );
}

const global = () => globalThis as any;

/** The launch cover out of a pop-up's way. */
function uncoverFor(toast: any) {
  if (toast) popupComing(Number(toast.nToastDurationMS) || 5000);
}

/** Whether pop-ups are the PS3's now: its own switch, and the plugin's. */
const banners = () => getSettings().enabled && getSettings().ps3Notifications;
const BOTTOM_RIGHT = 3; // where Steam itself has its pop-ups

// Where Steam had its pop-ups on each of its windows, to put back.
const before = new Map<any, { position: number; horizontalInset: number; verticalInset: number }>();

function gap(win: any, take: boolean) {
  const doc = win.BrowserWindow?.document;
  const had = doc?.getElementById(STYLE_ID);
  if (!take) return had?.remove();
  if (!doc || had) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = WINDOW;
  doc.head.appendChild(style);
}

function place() {
  try {
    const on = banners();
    for (const win of global().SteamUIStore.WindowStore.SteamUIWindows) {
      gap(win, on);
      const now = win.NotificationPosition;
      if (!now) continue;
      if (on) {
        if (now.position === TOP_RIGHT && now.horizontalInset === INSET.x && now.verticalInset === INSET.y) continue;
        before.set(win, { position: now.position, horizontalInset: now.horizontalInset, verticalInset: now.verticalInset });
        win.SetNotificationPosition(TOP_RIGHT, INSET.x, INSET.y);
      } else putBack(win);
    }
  } catch (e) {
    console.warn("[DeckyXMB] pop-ups not moved", e);
  }
}

function putBack(win: any) {
  // (still where we put it, with no note of where it was, as after the plugin was loaded again: Steam's own place)
  const now = win.NotificationPosition;
  const ours = now?.position === TOP_RIGHT && now.horizontalInset === INSET.x && now.verticalInset === INSET.y;
  const was = before.get(win) ?? (ours ? { position: BOTTOM_RIGHT, horizontalInset: 0, verticalInset: 0 } : undefined);
  if (!was) return;
  before.delete(win);
  try {
    gap(win, false);
    win.SetNotificationPosition(was.position, was.horizontalInset, was.verticalInset);
  } catch {
    /* window gone */
  }
}

/** Puts `make(original)` in place of a method on one object; returns what takes it off. */
function wrap(object: any, name: string, make: (original: (...a: any[]) => any) => (...a: any[]) => any): () => void {
  if (typeof object?.[name] !== "function") return () => {};
  const had = Object.prototype.hasOwnProperty.call(object, name);
  const original = object[name];
  const patched = make(original);
  object[name] = patched;
  return () => {
    if (object[name] !== patched) return; // (patched again over ours since: left alone)
    if (had) object[name] = original;
    else delete object[name];
  };
}

export function patchNotifications(): () => void {
  const undo: (() => void)[] = [];
  try {
    // Steam's pop-up renderer, which Decky Loader has already made patchable (for plugins' own pop-ups).
    const decky = global().__TOASTER_INSTANCE?.toastPatch;
    if (decky?.object) {
      const patch = afterPatch(decky.object, decky.property, (args: any[], ret: any) => {
        const { location, group } = args?.[0] ?? {};
        if (location !== POPUP || !group || !banners()) return ret;
        return <FromSteam type={Number(group.eType)} data={group.notifications?.[0]?.data}>{ret}</FromSteam>;
      });
      undo.push(() => patch.unpatch());

      const store = global().NotificationStore;
      // Silent, but for trophies (their sound is the PS3's chime: sound.ts), unless sounds are asked for.
      undo.push(
        wrap(store, "PlayNotificationSound", (original) => function (this: any, n: any) {
          const s = getSettings();
          if (banners() && !s.notificationSound && n?.eType !== ACHIEVEMENT) return;
          return original.call(this, n);
        }),
      );
      // Steam holds a friend's next message for a while and bundles what comes meanwhile: not Discord's, if so set.
      if (typeof store.BRollupFriendMessage === "function")
        undo.push(
          wrap(store, "BRollupFriendMessage", (original) => function (this: any, n: any) {
            const seconds = getSettings().discordHoldSeconds;
            if (seconds < 5 && fromDiscord(Number(n?.eType), n?.data)) {
              if (seconds <= 0) return false;
              // (Steam waits out what's left of its 30, 5 at most: cut to what's asked)
              const sender = this.m_mapFriendMessageRollups?.get(n.data.steamid());
              const now = performance.now();
              if (sender && !sender.rgPending.length && now < sender.msWindowEnd) sender.msWindowEnd = now + seconds * 1000;
            }
            return original.call(this, n);
          }),
        );
      // (Steam can set the position again, as for a game starting: seen to with each pop-up)
      undo.push(
        wrap(store, "DispatchNextToast", (original) => function (this: any, ...a: any[]) {
          place();
          if (banners()) timeToast(this.m_rgNotificationToasts?.[0]); // (the one it's about to show)
          uncoverFor(this.m_rgNotificationToasts?.[0]);
          return original.apply(this, a);
        }),
      );
      // (those over a game come by their own queue)
      undo.push(
        wrap(store, "PopNextToastNotification", (original) => function (this: any, ...a: any[]) {
          const toast = original.apply(this, a);
          if (banners() && a[0]) timeToast(toast);
          if (a[0]) uncoverFor(toast);
          return toast;
        }),
      );
      place();
      undo.push(subscribeSettings(place), () => [...before.keys()].forEach(putBack));
    }
  } catch (e) {
    console.warn("[DeckyXMB] notifications left as Steam's", e);
  }
  return () => undo.splice(0).forEach((u) => u());
}
