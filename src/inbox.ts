// What's waiting for you, for Friends > Notifications: game invites, friend requests and unread messages, read from
// Steam's friends UI's own stores (names confirmed on device 2026-12).
import { hasSteamcord, isDiscordAccount, openSteamcord } from "./discord";
import { discordDms, discordHeard, forgetDiscordDm } from "./discordInbox";
import { backOverGame } from "./ingame";
import { freezeBehindPopup } from "./freeze";
import { showChat } from "./chat";
import { formatDate, formatTime } from "./datetime";
import { Friend, personFriend } from "./friends";
import { joinGame } from "./launch";
import { signal } from "./signal";
import { openFriends } from "./system";
import { findExport, lookup } from "./webpack";

const changed = signal();
export const useInbox = changed.use;
export const inboxChanged = changed.notify;

export interface InboxEntry {
  id: string;
  key: string; // this one of them, as cleared (a later message from the same friend is another)
  kind: "invite" | "request" | "message";
  from: Friend; // who it's from, its line under their name
  accept?: () => void;
  decline?: () => void;
  open?: () => void; // a message: Steam's own chat
}

const global = () => globalThis as any;
const uiStore = () => global().friendStore?.m_FriendsUIFriendStore;
const app = () => global().g_FriendsUIApp;

function when(unix: number): string {
  if (!unix) return "";
  const d = new Date(unix * 1000);
  return d.toDateString() === new Date().toDateString() ? formatTime(d) : formatDate(d, false);
}

// Steam's friends store for this UI: what its own "Send Message" buttons call.
const steamChat = lookup<any>(() =>
  findExport(
    "SetQAMFriendsChatExpanded",
    (v) => typeof v?.SetQAMFriendsChatExpanded === "function" && typeof v.ShowFriendChatDialog === "function",
  ),
);

/**
 * A friend's chat: the XMB's message screen. If Steam's chats can't be read for it, Steam's own in the side panel (where B
 * goes back), or failing that the friends list.
 */
export function openChat(account: number) {
  if (showChat(account)) return;
  if (!openSteamChat(account)) openFriends();
}

/** Steam's own "open this friend's chat" (which Steamcord takes over for its Discord ones). False if it can't be asked. */
export function openSteamChat(account: number): boolean {
  try {
    const chat = steamChat();
    if (!chat) return false;
    if (isDiscordAccount(account)) {
      freezeBehindPopup(backOverGame()); // (Steamcord's chat covers the XMB: discord.tsx, freeze.ts)
      forgetDiscordDm(account); // (read: no longer waiting)
    }
    chat.ShowFriendChatDialog(global().SteamUIStore.WindowStore.GamepadUIMainWindowInstance, { GetAccountID: () => account });
    return true;
  } catch (e) {
    console.warn("[DeckyXMB] chat not opened", e);
    return false;
  }
}

/** The line under the sender's name (with when it came, if Steam says). */
const line = (text: string, unix = 0) => [text, when(unix)].filter(Boolean).join("  \u00b7  ");

/** Runs one of Steam's, then has the list read again (Steam's answer can take a moment). */
function then(run: () => unknown) {
  return () => {
    void Promise.resolve()
      .then(run)
      .catch((e) => console.warn("[DeckyXMB] notification not answered", e))
      .finally(() => {
        changed.notify();
        setTimeout(changed.notify, 1500);
      });
  };
}

/** Each kind is read on its own: one that can't be (Steam changed it) doesn't take the others with it. */
function read(from: () => InboxEntry[]): InboxEntry[] {
  try {
    return from();
  } catch (e) {
    console.warn("[DeckyXMB] notifications not read", e);
    return [];
  }
}

const gameName = (appid: number) => global().appStore?.GetAppOverviewByAppID?.(appid)?.display_name;

/** A chat message that is only an invite to play (Steam's markup for one). */
const INVITE = /^\s*\[(gameinvite|lobbyinvite)\b[^\]]*?appid="?(\d+)/;

// A game invite: Steam keeps it while the friend is still in that game.
const invites = (): InboxEntry[] =>
  (app()?.ChatStore?.GameInviteStore?.GetPendingInvites?.(() => true) ?? []).map((invite: any) => {
    const player = uiStore().GetPlayer(invite.unAccountIDInviter);
    const game = gameName(invite.appID) ?? player.current_game_name;
    const from = personFriend(player, line(game ? `Game invite - ${game}` : "Game invite", invite.rtTimestamp), invite.appID);
    return {
      id: `invite:${invite.unAccountIDInviter}`,
      key: `invite:${invite.unAccountIDInviter}:${invite.rtTimestamp}`,
      kind: "invite",
      from,
      accept: then(() => joinGame(invite.appID, () => invite.AcceptGameInvite())),
      decline: then(() => invite.DismissInvite()),
    };
  });

const requests = (): InboxEntry[] =>
  [...(uiStore()?.m_setIncomingInviteAccountIDs ?? [])].map((account: number) => {
    const from = personFriend(uiStore().GetPlayer(account), "Friend request");
    return {
      id: `request:${account}`,
      key: `request:${account}`,
      kind: "request",
      from,
      // (adding someone who has asked you is how Steam accepts them; removing them turns them down)
      accept: then(() => uiStore().SendFriendInviteBySteamID(from.steamid)),
      decline: then(() => uiStore().RemoveFriendBySteamID(from.steamid)),
    };
  });

// An invite comes as a chat message too: that isn't listed beside the invite itself.
function message(chat: any): InboxEntry | null {
  const account = chat.m_unAccountIDFriend;
  const unread: string[] = (chat.m_rgChatMessages ?? [])
    .slice(-chat.unread_message_count)
    .filter((m: any) => m.unAccountID === account)
    .map((m: any) => String(m.strMessageInternal ?? ""));
  const said = unread.length ? unread : [String(chat.m_strLastMessage ?? "")];
  const words = said.filter((text) => !INVITE.test(text));
  const from = (text: string) => personFriend(uiStore().GetPlayer(account), line(text, chat.time_last_message));
  const open = () => {
    openChat(account);
    setTimeout(changed.notify, 1500);
  };
  if (words.length) {
    // (Steam's markup, for emoticons, links and such, taken out)
    const text = asWords(words[words.length - 1]);
    return { id: `message:${account}`, key: `message:${account}:${chat.time_last_message}`, kind: "message", from: from(text || "New message"), open };
  }
  // Only invites: nothing more if Steam has it listed, or it's been answered.
  const gis = app().ChatStore.GameInviteStore;
  const invite = gis?.m_mapLatestInvite?.get(account);
  if (invite && (invite.bAccepted || invite.bDismissed || gis.GetPendingInvite?.(account))) return null;
  // (one that's run out, the friend having left the game: still said, once, as what it was)
  const game = gameName(Number(INVITE.exec(said[said.length - 1])![2]));
  const stamp = invite?.rtTimestamp ?? chat.time_last_message;
  return { id: `invite:${account}`, key: `invite:${account}:${stamp}`, kind: "message", from: from(game ? `Game invite - ${game}` : "Game invite"), open };
}

const messages = (): InboxEntry[] =>
  [...(app()?.ChatStore?.FriendChatStore?.m_rgFriendChats ?? [])]
    .filter((chat: any) => chat.unread_message_count > 0 && !chat.is_blocked_friend)
    .sort((a: any, b: any) => b.time_last_message - a.time_last_message)
    .map(message)
    .filter((entry): entry is InboxEntry => !!entry);

/** A line of chat as words: Steam's markup taken out, an invite or a picture said as what it is. */
function asWords(said: string): string {
  if (INVITE.test(said)) return "Game invite";
  if (/^\s*\[sticker\b/i.test(said)) return "Sticker";
  if (/^\s*\[(img|image)\b/i.test(said) || /^\s*https?:\/\/images\.steamusercontent\.com\//i.test(said)) return "Picture";
  if (/^\s*\[video\b/i.test(said)) return "Video";
  return said.replace(/\[[^\]]*\]/g, "").trim();
}

/** How many messages (invites among them) are waiting, unread, from a Steam friend. */
export function mailFrom(account: number): number {
  try {
    const chat = [...(app()?.ChatStore?.FriendChatStore?.m_rgFriendChats ?? [])].find((c: any) => c.m_unAccountIDFriend === account);
    const unread = Number(chat?.unread_message_count ?? 0);
    if (unread) return unread;
    return (app()?.ChatStore?.GameInviteStore?.GetPendingInvites?.(() => true) ?? []).some((i: any) => i.unAccountIDInviter === account) ? 1 : 0;
  } catch {
    return 0;
  }
}

export interface ChatEntry {
  account: number;
  from: Friend; // its line under their name: the last thing said, and when
  open: () => void;
}

/** Friends & Chat > Chats: every friend you've a conversation with, the latest first. */
export function loadChats(): ChatEntry[] {
  try {
    return [...(app()?.ChatStore?.FriendChatStore?.m_rgFriendChats ?? [])]
      .filter((chat: any) => chat.time_last_message > 0 && !chat.is_blocked_friend)
      .sort((a: any, b: any) => b.time_last_message - a.time_last_message)
      .map((chat: any) => {
        const account: number = chat.m_unAccountIDFriend;
        const last = asWords(String(chat.m_strLastMessage ?? ""));
        const unread = chat.unread_message_count > 0 ? `${chat.unread_message_count} new` : "";
        const from = personFriend(uiStore().GetPlayer(account), line([unread, last].filter(Boolean).join("  \u00b7  "), chat.time_last_message));
        const open = () => {
          openChat(account);
          setTimeout(changed.notify, 1500);
        };
        return { account, from, open };
      });
  } catch (e) {
    console.warn("[DeckyXMB] chats not read", e);
    return [];
  }
}

// What's been cleared from the list: hidden here only. Nothing is turned down or marked read in Steam.
const CLEARED = "DeckyXMB.clearedNotifications";

function cleared(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLEARED) ?? "[]");
  } catch {
    return [];
  }
}

// Discord's direct messages (discordInbox.ts), marked as Discord's.
const discord = (): InboxEntry[] =>
  !hasSteamcord()
    ? []
    : discordDms().map((m) => ({
        id: `discord:${m.account}`,
        key: `discord:${m.account}:${m.time}`,
        kind: "message",
        from: {
          steamid: `discord:${m.account}`,
          name: m.name,
          avatar: m.icon,
          avatarFull: m.icon,
          presence: "online",
          game: "",
          appid: 0,
          detail: line(["Discord", m.text].filter(Boolean).join("  \u00b7  "), m.time),
          profileUrl: "",
          discord: true,
        },
        open: () => {
          // (from before Steamcord last loaded it no longer knows the message: its full view, then)
          if (discordHeard(m.account)) openSteamChat(m.account);
          else {
            forgetDiscordDm(m.account);
            openSteamcord(backOverGame());
          }
        },
      }));

const everything = (): InboxEntry[] => [...read(invites), ...read(requests), ...read(messages), ...read(discord)];

/** Invites first, then friend requests, then messages (newest first), less what's been cleared. */
export function loadInbox(): InboxEntry[] {
  const gone = new Set(cleared());
  return everything().filter((n) => !gone.has(n.key));
}

function hide(keys: string[]) {
  try {
    // (kept only while Steam still has them, so the list of them doesn't grow)
    const gone = new Set([...cleared(), ...keys]);
    localStorage.setItem(CLEARED, JSON.stringify(everything().map((n) => n.key).filter((k) => gone.has(k))));
  } catch (e) {
    console.warn("[DeckyXMB] notifications not cleared", e);
  }
  changed.notify();
}

export const dismissNotice = (n: InboxEntry) => hide([n.key]);
export const clearInbox = () => hide(everything().map((n) => n.key));
