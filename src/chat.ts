// One friend's conversation, for the XMB's message screen: read from, and sent through, Steam's friends UI's own chat
// store (names confirmed on device 2026-12). Nothing is kept here: Steam has the messages.
import { joinGame } from "./launch";
import { codeOf, findValue, lookup } from "./webpack";

/** A piece of a message: words, or one of Steam's pictures (an emoticon sits among the words, the others on their own). */
export type Part = { text: string; invite?: true } | { img: string; kind: "emoticon" | "sticker" | "picture"; full?: string } | { video: string };

export interface ChatLine {
  key: string;
  mine: boolean;
  at: number; // unix seconds
  parts: Part[];
}

export interface Conversation {
  name: string;
  myName: string;
  avatar: string[];
  lines: ChatLine[];
  loaded: boolean;
  more: boolean; // older ones can still be asked for
}

const CDN = "https://community.akamai.steamstatic.com/economy";
const global = () => globalThis as any;
const people = () => global().friendStore?.m_FriendsUIFriendStore;
const chats = () => global().g_FriendsUIApp?.ChatStore?.FriendChatStore;
const chatWith = (account: number) => chats()?.GetFriendChat?.(account);

/** A screenshot or video waiting to be sent: shown in the chat, and sent only as Send is pressed. */
export interface Attachment {
  kind: "picture" | "video";
  preview?: string; // what's shown of it meanwhile
  name: string;
  send: (anchor: EventTarget, win: Window, progress: (done: number) => void) => Promise<void>;
}

// Steam's uploader of a chat's files (the one behind its own "Upload" box), found by what it does.
const Uploader = lookup<any>(() => findValue((v) => [/^class/, /m_fileUploadProps=/, /BeginFileUpload\(/, /SetFileToUpload\(/, /StartFileExportToUpload\(/].every((r) => r.test(codeOf(v)))));
export const canUpload = () => !!Uploader();

/** Puts a file in a friend's chat: `fill` gives the uploader the file. Throws, with Steam's own words, if it doesn't go. */
export async function uploadToChat(account: number, fill: (uploader: any) => unknown, progress: (done: number) => void) {
  const Found = Uploader();
  const uploader = new Found(chatWith(account));
  const state = () => uploader.file_upload_props.eUploadState as number;
  const check = () => {
    // (Steam's states: 3, 4 and 5 are its errors, 6 done)
    if ([3, 4, 5].includes(state())) throw new Error(uploader.file_upload_props.strErrorDescription || "Steam couldn't send it");
  };
  await fill(uploader);
  check();
  const t = setInterval(() => progress(Math.min(1, (Number(uploader.file_upload_props.uploadProgress) || 0) / 100)), 250);
  try {
    await uploader.BeginFileUpload();
    check();
    if (state() !== 6) throw new Error("Steam couldn't send it");
  } finally {
    clearInterval(t);
  }
}

// For an XMB not up yet: it comes up on this friend's messages, with nothing of itself seen first.
let wanted: number | null = null;
/** False if there's no message screen to open (as showChat). */
export function wantChat(account: number): boolean {
  if (typeof chatWith(account)?.SendChatMessage !== "function") return false;
  wanted = account;
  return true;
}
/** The friend whose messages the XMB should open on (once). */
export function takeWantedChat(): number | null {
  const account = wanted;
  wanted = null;
  return account;
}

// The screen itself is the XMB's (XMBHome): what asks for it says so here.
const openers = new Set<(account: number, attached?: Attachment) => boolean>();
export function onShowChat(open: (account: number, attached?: Attachment) => boolean) {
  openers.add(open);
  return () => void openers.delete(open);
}

/** Opens the XMB's message screen on this friend; false if there's none to open (Steam's chat can't be read). */
export function showChat(account: number, attached?: Attachment): boolean {
  if (typeof chatWith(account)?.SendChatMessage !== "function") return false;
  return [...openers].some((open) => open(account, attached));
}

// Steam's markup, a tag or a `\[` that was typed; and its emoticons as the older messages have them.
const TOKEN = /\\(\[)|\[(\/?)([a-z0-9_]+)([^\]]*)\]|\u02d0([A-Za-z0-9_]+)\u02d0/g;
const emoticon = (name: string): Part => ({ img: `${CDN}/emoticon/${encodeURIComponent(name)}`, kind: "emoticon" });
const attribute = (rest: string, name: string) => new RegExp(`${name}="([^"]*)"|${name}=([^\\s\\]]+)`).exec(rest)?.slice(1).find(Boolean);

export function parse(said: string, gameName: (appid: number) => string | undefined): Part[] {
  const parts: Part[] = [];
  let words = "";
  const flush = () => {
    if (words) parts.push({ text: words });
    words = "";
  };
  const add = (part: Part) => {
    flush();
    parts.push(part);
  };
  let skip = ""; // (the tag whose insides aren't shown: it's been said another way)
  let emote: string | null = null;
  let last = 0;
  const take = (text: string) => {
    if (skip) return;
    if (emote !== null) emote += text;
    else words += text;
  };
  for (const m of said.matchAll(TOKEN)) {
    take(said.slice(last, m.index));
    last = m.index! + m[0].length;
    const [, bracket, closing, tag, rest, old] = m;
    if (bracket) take(bracket);
    else if (old) !skip && add(emoticon(old));
    else if (closing) {
      if (tag === skip) skip = "";
      else if (tag === "emoticon" && emote !== null) {
        add(emoticon(emote));
        emote = null;
      }
    } else if (!skip) {
      if (tag === "emoticon") emote = "";
      else if (tag === "sticker") {
        const type = attribute(rest, "type");
        if (type) add({ img: `${CDN}/sticker/${encodeURIComponent(type)}`, kind: "sticker" });
        skip = tag;
      } else if (tag === "img") {
        const src = attribute(rest, "thumbnail_src") ?? attribute(rest, "src");
        if (src) add({ img: src, kind: "picture", full: attribute(rest, "src") ?? src });
        skip = tag;
      } else if (tag === "video") {
        const src = attribute(rest, "src");
        if (src) add({ video: src });
        skip = tag;
      } else if (tag === "gameinvite" || tag === "lobbyinvite") {
        const game = gameName(Number(attribute(rest, "appid")));
        add({ text: game ? `Game invite - ${game}` : "Game invite", invite: true });
        skip = tag;
      }
      // (any other: its insides are words, as a link's are)
    }
  }
  take(said.slice(last));
  flush();
  return parts;
}

/** Has Steam fetch what's been said, if it hasn't. */
export function loadHistory(account: number) {
  try {
    void Promise.resolve(chatWith(account)?.LoadChatLogs?.()).catch((e) => console.warn("[DeckyXMB] chat history not read", e));
  } catch (e) {
    console.warn("[DeckyXMB] chat history not read", e);
  }
}

export function loadOlder(account: number) {
  try {
    void Promise.resolve(chatWith(account)?.LoadMoreHistory?.()).catch((e) => console.warn("[DeckyXMB] older messages not read", e));
  } catch (e) {
    console.warn("[DeckyXMB] older messages not read", e);
  }
}

/** It's being read: Steam marks it so, as when its own chat is looked at. */
export function markRead(account: number) {
  try {
    chatWith(account)?.OnActivate?.();
  } catch (e) {
    console.warn("[DeckyXMB] chat not marked read", e);
  }
}

export function leftChat(account: number) {
  try {
    chatWith(account)?.OnDeactivate?.();
  } catch {
    /* nothing to undo */
  }
}

export function conversation(account: number): Conversation {
  const empty: Conversation = { name: "", myName: "", avatar: [], lines: [], loaded: false, more: false };
  try {
    const chat = chatWith(account);
    const player = people()?.GetPlayer?.(account);
    const persona = player?.persona;
    const self = people()?.self;
    const gameName = (appid: number) => global().appStore?.GetAppOverviewByAppID?.(appid)?.display_name;
    return {
      name: String(player?.display_name || persona?.m_strPlayerName || "Friend"),
      myName: String(self?.display_name || self?.persona?.m_strPlayerName || "Me"),
      avatar: [persona?.avatar_url_medium, persona?.avatar_url_full].filter(Boolean),
      lines: [...(chat?.m_rgChatMessages ?? [])].map((m: any, i: number) => ({
        key: `${m.rtTimestamp}:${m.unOrdinal ?? i}:${m.unAccountID}`,
        mine: m.unAccountID !== account,
        at: m.rtTimestamp,
        parts: m.eDeleteState ? [{ text: "(message deleted)" }] : parse(String(m.strMessage || m.strMessageInternal || ""), gameName),
      })),
      loaded: !!chat?.m_bReceivedChatLogs,
      more: !!chat?.IsMoreHistoryAvailable?.(),
    };
  } catch (e) {
    console.warn("[DeckyXMB] chat not read", e);
    return empty;
  }
}

/**
 * The invite sent at that time, if it can still be answered: it's their latest, and they're still in that game. (One
 * turned away or already taken can be taken again while that's so: it may have been missed, or left.)
 */
export function liveInvite(account: number, at: number): { accept: () => void; decline: () => void } | null {
  try {
    const store = global().g_FriendsUIApp.ChatStore.GameInviteStore;
    const invite = store.m_mapGameInvites?.get(account)?.get(at);
    if (!invite || store.m_mapLatestInvite?.get(account) !== invite) return null;
    if (people()?.GetPlayer?.(account)?.persona?.m_unGamePlayedAppID != invite.appID) return null;
    return { accept: () => joinGame(invite.appID, () => invite.AcceptGameInvite()), decline: () => invite.DismissInvite() };
  } catch (e) {
    console.warn("[DeckyXMB] invite not read", e);
    return null;
  }
}

/** Sends it; false if Steam says it didn't go. */
export async function sendChat(account: number, text: string): Promise<boolean> {
  try {
    const chat = chatWith(account);
    const typed = text.replace(/\[/g, "\\["); // (words, not Steam's markup)
    const failed = () => (chat.m_MessageSendQueue?.queued_messages ?? []).filter((m: any) => m.message === typed && m.eError).length;
    const before = failed();
    await chat.SendChatMessage(typed);
    return failed() === before;
  } catch (e) {
    console.warn("[DeckyXMB] message not sent", e);
    return false;
  }
}
