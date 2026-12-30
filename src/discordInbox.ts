// Discord direct messages kept for Friends > Notifications, in case their pop-up's missed: Steam keeps no chat for
// Steamcord's made-up friends. Heard as Steamcord's own notice is given (window.STEAMCORD.dispatchNotification, passed
// straight on). One a sender, the latest, kept on the device till opened or cleared.
import { inboxChanged } from "./inbox";

export interface DiscordDm {
  account: number; // Steamcord's made-up one for them
  name: string;
  text: string;
  icon: string; // their Discord picture
  time: number; // seconds
  count?: number; // how many have come from them while waiting (none kept by an older version: 1)
}

const KEY = "DeckyXMB.discordDms";
const MOST = 30;
const WATCH_MS = 2000; // (Steamcord can load, or load again, after this plugin)

const heard = new Set<number>(); // since Steamcord last loaded: it still knows which message a click is for

/** The account Steamcord makes up for a sender's name (its notify.ts, fakeSenderSid). */
export function accountOf(name: string): number {
  let h = 5381;
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 33) ^ name.charCodeAt(i)) >>> 0;
  return 0xde000000 + (h & 0xfffff);
}

export function discordDms(): DiscordDm[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function keep(list: DiscordDm[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST)));
  } catch (e) {
    console.warn("[DeckyXMB] Discord messages not kept", e);
  }
  inboxChanged();
}

/** Whether Steamcord can still open this one's chat on the message (else: its full view). */
export const discordHeard = (account: number) => heard.has(account);

/** How many messages are waiting from one. */
export function waitingFrom(account: number): number {
  const dm = discordDms().find((m) => m.account === account);
  return dm ? (dm.count ?? 1) : 0;
}

export function forgetDiscordDm(account: number) {
  const list = discordDms();
  if (list.some((m) => m.account === account)) keep(list.filter((m) => m.account !== account));
}

function hear(payload: any) {
  if (payload?.body === OPEN_ONLY) return; // (asked for only to open a chat: discordChatWindow.ts)
  if (payload?.kind !== "dm" || !payload.title) return;
  const name = String(payload.title);
  const account = accountOf(name);
  heard.add(account);
  const dm = { account, name, text: String(payload.body ?? ""), icon: String(payload.icon ?? ""), time: Math.floor(Date.now() / 1000), count: waitingFrom(account) + 1 };
  keep([dm, ...discordDms().filter((m) => m.account !== account)]);
}

/** A notification asked of Steamcord that's never shown: only for what its click does. */
export const OPEN_ONLY = "cdb:open-chat";

/** While the plugin's loaded; returns what stops it. */
export function watchDiscordDms(): () => void {
  let on = true;
  let of: any; // the Steamcord that's been wrapped
  let was: any;
  let mine: any;
  const look = () => {
    const steamcord = (globalThis as any).STEAMCORD;
    const next = steamcord?.dispatchNotification;
    if (typeof next !== "function" || (steamcord === of && next === mine)) return;
    if (steamcord !== of) heard.clear();
    of = steamcord;
    was = next;
    mine = function (this: any, ...a: any[]) {
      try {
        if (on) hear(a[0]);
      } catch (e) {
        console.warn("[DeckyXMB] Discord message not kept", e);
      }
      return next.apply(this, a);
    };
    steamcord.dispatchNotification = mine;
  };
  look();
  const id = setInterval(look, WATCH_MS);
  return () => {
    on = false;
    clearInterval(id);
    if (of?.dispatchNotification === mine) of.dispatchNotification = was;
  };
}
