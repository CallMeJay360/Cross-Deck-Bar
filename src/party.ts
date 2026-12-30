// Party Chat's Steam Call: a one-on-one voice chat with a friend, through Steam's own voice chat store and invites (what
// its friends UI calls; names confirmed on device 2026-12).
import { makeRoom, unduck } from "./player";
import { findByAccount } from "./partyFriends";

const global = () => globalThis as any;
const chat = () => global().g_FriendsUIApp?.ChatStore;
const voice = () => chat()?.VoiceChat ?? chat()?.m_VoiceChat;
const uiStore = () => global().friendStore?.m_FriendsUIFriendStore;

function safely<T>(run: () => T, otherwise: T): T {
  try {
    return run() ?? otherwise;
  } catch (e) {
    console.warn("[DeckyXMB] voice chat", e);
    return otherwise;
  }
}

/** Who you're in a voice chat with (or calling): their account, 0 with none. */
export const callAccount = (): number => safely(() => voice().GetActiveOneOnOneVoiceChatAccountID(), 0);
/** Whether they're on the line yet (till then, it's ringing). */
export const callConnected = (account: number): boolean => safely(() => voice().BIsAccountFullyConnectedToActiveVoiceChat(account), false);
/** Rings a friend (or answers, if they're already ringing you). */
export const call = (account: number) => (makeRoom("steam"), safely(() => void voice().InitiateFriendChat(account), undefined));
export const hangUp = () => safely(() => void voice().OnUserEndVoiceChat(), undefined);

// The voice chat room: yours from opening Steam Call till you leave it, with someone in it or not (Steam has no call
// of one, so it's only held here).
let room = false;
export const inRoom = (): boolean => room || callAccount() !== 0;
export const enterRoom = () => void (room = true);
export function leaveRoom() {
  room = false;
  unduck("steam");
  hangUp();
}

export const micMuted = (): boolean => safely(() => voice().IsMicMuted(), false);
export const toggleMic = () => safely(() => void voice().ToggleMicMuting(), undefined);

/** Whether you started the call: its leader, who can put the other out of it. */
export const leading = (): boolean => safely(() => !!voice().m_VoiceCallState.m_bInitiatedOneOnOneCall, false);
/** Whether they've muted their own microphone (Steam says so). */
export const theirMicMuted = (account: number): boolean => safely(() => voice().GetUserMutedRemotely(account), false);
/** Them muted for you alone; it lasts till Steam restarts and isn't saved. */
export const silenced = (account: number): boolean => safely(() => voice().GetPerUserMuting(account), false);
export const silence = (account: number, on: boolean) => safely(() => void voice().SetPerUserMuting(account, on), undefined);

export type Knob = "mic" | "speaker";
const MOST_GAIN = 4; // Steam's limit; half way along its sliders is as recorded

/** Steam's microphone and speaker knobs for voice chat, 0 to 100. */
export const knob = (which: Knob): number =>
  safely(() => {
    const v = voice();
    return Math.round(v.ConvertGainValueToSliderValue(which === "mic" ? v.GetVoiceInputGain() : v.GetVoiceOutputGain(), MOST_GAIN));
  }, 0);

export function setKnob(which: Knob, to: number) {
  safely(() => {
    const v = voice();
    const gain = v.ConvertSliderToGainValue(Math.max(0, Math.min(100, to)), MOST_GAIN);
    if (which === "mic") v.SetVoiceInputGain(gain);
    else v.SetVoiceOutputGain(gain);
  }, undefined);
}

const playing = () => global().SteamUIStore?.RunningApps?.[0]?.appid as number | undefined;

/** Whether the game being played can be played together from their screen (Remote Play Together). */
export async function canPlayTogether(): Promise<boolean> {
  const appid = playing();
  if (!appid) return false;
  try {
    const can = !!(await global().SteamClient.RemotePlay.BCanCreateInviteForGame(String(appid), true));
    togetherFor = can ? appid : 0;
    return can;
  } catch {
    return false;
  }
}

// (as last asked, for a menu that can't wait for the answer)
let togetherFor = 0;
export const playsTogether = (): boolean => !!togetherFor && togetherFor === playing();

/** What there is to invite them into: the game's lobby, or what it says to join by. Nothing otherwise. */
function joinable(): { lobby?: string; connect?: string } | undefined {
  return safely(() => {
    if (!playing()) return undefined;
    const me = uiStore()?.self?.persona; // (the friends UI's own you: the store above has none)
    const lobby = String(me?.m_game_lobby_id ?? "");
    if (lobby && lobby !== "0") return { lobby };
    const connect = String(me?.connect_string ?? "");
    return connect ? { connect } : undefined;
  }, undefined);
}

export const canInviteToGame = (): boolean => !!joinable();

export function playTogether(account: number): boolean {
  return safely(() => {
    const friend = findByAccount(account);
    if (!friend) return false;
    global().SteamClient.Friends.InviteUserToRemotePlayTogetherCurrentGame(friend.steamid);
    return true;
  }, false);
}

export function inviteToGame(account: number): boolean {
  return safely(() => {
    const to = joinable();
    const player = uiStore()?.GetPlayer(account);
    if (!to || !player) return false;
    const appid = uiStore().self?.persona?.m_unGamePlayedAppID || playing();
    if (to.lobby) uiStore().InviteToLobby(player, appid, to.lobby);
    else uiStore().InviteToGame(player, appid, to.connect);
    return true;
  }, false);
}

// The screens themselves are the XMB's (XMBHome): the menu says so here.
export type Party = "steam" | "discord";
const openers = new Set<(which: Party) => boolean>();
export function onShowParty(open: (which: Party) => boolean) {
  openers.add(open);
  return () => void openers.delete(open);
}
export const showParty = (which: Party) => void [...openers].some((open) => open(which));

// (the row the XMB is on, if it's on screen: for what opens after a wait, and shouldn't once you've moved on)
const places = new Set<() => string | undefined>();
export function onPlace(place: () => string | undefined) {
  places.add(place);
  return () => void places.delete(place);
}
export const placeNow = () => [...places].map((place) => place()).find(Boolean);

// (a few words on screen, from the menu)
const sayers = new Set<(words: string) => void>();
export function onSay(say: (words: string) => void) {
  sayers.add(say);
  return () => void sayers.delete(say);
}
export const sayDiscord = (words: string) => sayers.forEach((say) => say(words));
