// Your Discord friends among Steam's in the Friends column (with the Steamcord plugin), the ways they're grouped and sorted, and
// your chat with one opened as Steamcord shows it.
import { hushMusic } from "./player";
import { accountOf, forgetDiscordDm } from "./discordInbox";
import { useEffect, useState } from "react";
import { page } from "./cover";
import { hasSteamcord, openSteamcord } from "./discord";
import { ask, avatarUrl, recentFriends } from "./discordCall";
import { OPEN_ONLY } from "./discordInbox";
import { Friend, loadFriends } from "./friends";
import { openSteamChat } from "./inbox";
import { getSettings, Settings } from "./settings";

export const FRIEND_SORTS: [Settings["friendSort"], string, "friends" | "discord"][] = [
  ["all", "All Friends", "friends"],
  ["steam", "Steam First", "friends"],
  ["discord", "Discord First", "discord"],
  ["steamOnly", "Steam Only", "friends"],
  ["discordOnly", "Discord Only", "discord"],
];

const STATUS: Record<string, string> = { online: "Online", idle: "Idle", dnd: "Do Not Disturb" };
const ORDER: Record<Friend["presence"], number> = { ingame: 0, online: 1, away: 2, offline: 3 };
const byStatus = (a: Friend, b: Friend) => ORDER[a.presence] - ORDER[b.presence] || a.name.localeCompare(b.name);

let friends: Friend[] = [];
let recent: string[] = []; // who you have chats with, the latest first (asked only when sorted so)
let held = ""; // what they were made from: unchanged, nothing's redrawn
let version = 0;
const listeners = new Set<() => void>();

function toFriend(f: any): Friend {
  const playing = f.activity?.type === 0 ? String(f.activity.name ?? "") : "";
  const about = f.status === "online" || f.status === "idle" || f.status === "dnd";
  const avatar = avatarUrl(f.id, f.avatar);
  return {
    steamid: String(f.id), // (Discord's own: never taken for Steam's, `discord` says which)
    name: String(f.global_name || f.username),
    avatar,
    avatarFull: avatar,
    presence: !about ? "offline" : playing ? "ingame" : f.status === "online" ? "online" : "away",
    game: playing,
    appid: 0,
    detail: playing || STATUS[f.status] || "Offline",
    profileUrl: "",
    discord: true,
  };
}

const changed = () => {
  version++;
  listeners.forEach((told) => told());
};

// Steamcord's own On/Off switch for Discord (its "Turn off Discord"), as last read.
let on = true;
export const discordOn = (): boolean => on;
function isOn(now: boolean) {
  if (now === on) return;
  on = now;
  if (!on) [friends, held] = [[], ""]; // (none of them to be had while it's off)
  changed();
}

export async function turnDiscord(to: boolean) {
  const said = await ask<any>("set_discord_runtime", to);
  if (said?.ok === false) throw new Error(String(said.error ?? "refused"));
  isOn(to);
}

// Just turned on, Discord takes a while to start: asked for your chats till then, Steamcord's view showed an error.
const UP_LOOK_MS = 500;
const UP_MOST_MS = 60000; // (then it's opened regardless: it says itself what's wrong)
let starting = false;
export const discordStarting = (): boolean => starting;

const ready = async (): Promise<boolean> => {
  const s = await ask<any>("get_state");
  if (!s?.logged_in && (s?.qr_login || s?.captcha_needed)) return true; // (waiting for you to sign in)
  if (!(s?.loaded && s?.logged_in)) return false;
  await ask("get_dm_channels"); // (throws till it has them)
  return true;
};

/** Once Discord can be shown. */
export async function discordReady() {
  const until = Date.now() + UP_MOST_MS;
  if (await ready().catch(() => false)) return;
  [starting] = [true];
  changed();
  try {
    while (Date.now() < until) {
      await new Promise((go) => setTimeout(go, UP_LOOK_MS));
      if (await ready().catch(() => false)) return;
    }
  } finally {
    starting = false;
    changed();
  }
}

let reading = false;
export async function refreshDiscordFriends() {
  if (reading || !hasSteamcord()) return;
  reading = true;
  try {
    isOn((await ask<any>("get_discord_runtime").catch(() => undefined))?.enabled !== false);
    if (!on) return;
    const said = await ask<any>("get_friends");
    if (!Array.isArray(said?.friends)) return; // (Discord not signed in, say)
    const next: Friend[] = said.friends.map(toFriend).sort(byStatus);
    const latest = getSettings().discordOrder === "recent" ? await recentFriends().then((l) => l.map((f) => f.id), () => recent) : recent;
    const made = JSON.stringify([next, latest]);
    if (made === held) return;
    held = made;
    friends = next;
    recent = latest;
    changed();
  } catch (e) {
    console.warn("[DeckyXMB] Discord friends not read", e);
  } finally {
    reading = false;
  }
}

/** Changes as they arrive or change. */
export function useDiscordFriends() {
  const [seen, setSeen] = useState(version);
  useEffect(() => {
    const told = () => setSeen(version);
    listeners.add(told);
    told();
    return () => void listeners.delete(told);
  }, []);
  return seen;
}

/** Whether there's anything to sort. */
export const hasDiscordFriends = (): boolean => hasSteamcord() && friends.length > 0;

// (Standard is as they come: by status, then name)
const sorted = (list: Friend[], by: Settings["discordOrder"]) => (by === "az" || by === "za" ? [...list].sort((a, b) => a.name.localeCompare(b.name) * (by === "az" ? 1 : -1)) : list);

/** Everyone, as grouped and sorted. */
export function allFriends({ friendSort: group, friendOrder, discordOrder }: Settings): Friend[] {
  const steam = loadFriends();
  if (!hasDiscordFriends()) return steam;
  if (group === "discordOnly") {
    if (discordOrder !== "recent") return sorted(friends, discordOrder);
    return recent.map((id) => friends.find((f) => f.steamid === id)).filter((f): f is Friend => !!f);
  }
  const by = (list: Friend[]) => sorted(list, friendOrder);
  if (group === "steam") return [...by(steam), ...by(friends)];
  if (group === "discord") return [...by(friends), ...by(steam)];
  if (group === "steamOnly") return by(steam);
  return friendOrder === "standard" ? [...steam, ...friends].sort(byStatus) : by([...steam, ...friends]);
}

// Steamcord's small chat (the one a notification's click opens) has no other way in: so a notification is asked of it
// for that chat, taken back before Steam shows it, and its click run.
const kept = () => globalThis as any; // (on the window: put there once, however often the plugin's loaded)

function takeNotices() {
  const client = kept().SteamClient?.ClientNotifications;
  if (kept().__cdbTakesNotices || typeof client?.DisplayClientNotification !== "function") return;
  kept().__cdbTakesNotices = true;
  const show = client.DisplayClientNotification;
  client.DisplayClientNotification = function (this: unknown, ...args: any[]) {
    try {
      const said = JSON.parse(args[1]);
      if (said?.body === "cdb:open-chat") return void (kept().__cdbNoticeFrom = String(said.steamid));
    } catch {
      /* not one of ours */
    }
    return show.apply(this, args);
  };
}

/** Opens it; false if it couldn't (Steamcord's notifications off, held for a stream, or shown as Decky's own). */
function openSmallChat(channel: string, name: string, avatar: string): boolean {
  if (localStorage.getItem("steamcord_native_toasts") === "1" || localStorage.getItem("necro_streamer_mode") === "always") return false;
  takeNotices();
  kept().__cdbNoticeFrom = undefined;
  kept().STEAMCORD.dispatchNotification({ title: name, body: OPEN_ONLY, kind: "dm", icon: avatar, channel_id: channel, channel_name: name });
  const from = kept().__cdbNoticeFrom;
  return !!from && openSteamChat(Number(BigInt.asUintN(32, BigInt(from))));
}

// Failing that, Steamcord's full view, then its own "open this chat" (which its parts share through React).
function chatOpener(doc: Document): ((channel: string, name: string, isDm: boolean) => void) | undefined {
  const seen = new Set<any>();
  for (const el of Array.from(doc.querySelectorAll(".ModalOverlayContent.active div"))) {
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
    for (let fiber = key && (el as any)[key]; fiber && !seen.has(fiber); fiber = fiber.return) {
      seen.add(fiber);
      const shared = fiber.memoizedProps?.value;
      if (typeof shared?.openChat === "function" && typeof shared.openMembers === "function") return shared.openChat;
    }
  }
  return undefined;
}

const LOOK_MS = 50;
const MOST_MS = 4000;
let look: ReturnType<typeof setInterval> | undefined;

function openFullChat(channel: string, name: string, closed?: () => void) {
  openSteamcord(closed);
  const from = Date.now();
  clearInterval(look);
  look = setInterval(() => {
    const doc = page();
    const open = doc && chatOpener(doc);
    if (!open && Date.now() - from < MOST_MS) return;
    clearInterval(look);
    if (open) open(channel, name, true);
    else console.warn("[DeckyXMB] Steamcord's view has no chat to open");
  }, LOOK_MS);
}

// Steamcord shows a call on a page of its full view reached from another, so ○ there went back through it first. Opened
// from here for a call, ○ closes the view: back where you were.
function backCloses(view: Element): (() => void) | undefined {
  for (const el of Array.from(view.querySelectorAll("div"))) {
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
    for (let fiber = key && (el as any)[key]; fiber; fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (typeof props?.closeModal !== "function" || !("serverContent" in props)) continue;
      const close = (e: Event) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        props.closeModal();
      };
      view.addEventListener("vgp_oncancel", close, true);
      return () => view.removeEventListener("vgp_oncancel", close, true);
    }
  }
  return undefined;
}

/** Steamcord's view over the XMB, on the call. `closed`: called as it goes. */
export function openCallView(closed?: () => void) {
  void hushMusic();
  let undo: (() => void) | undefined;
  openSteamcord(() => {
    undo?.();
    closed?.();
  });
  const from = Date.now();
  clearInterval(look);
  look = setInterval(() => {
    for (const view of Array.from(page()?.querySelectorAll(".ModalOverlayContent.active") ?? [])) undo ??= backCloses(view);
    if (undo || Date.now() - from >= MOST_MS) clearInterval(look);
  }, LOOK_MS);
}

/** Your chat with them: the small one, else in Steamcord's full view. */
export function openDiscordChat(f: Friend, closed?: () => void) {
  forgetDiscordDm(accountOf(f.name)); // (read: no longer waiting)
  void ask<any>("open_dm", f.steamid)
    .then((dm) => {
      if (!dm?.id) throw new Error("no conversation");
      if (!openSmallChat(String(dm.id), f.name, f.avatar)) openFullChat(String(dm.id), f.name, closed);
    })
    .catch((e) => console.warn("[DeckyXMB] Discord chat not opened", e));
}
