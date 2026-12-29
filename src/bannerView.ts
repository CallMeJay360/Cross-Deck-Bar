import { accountOf } from "./discordInbox";
import { isDiscordAccount } from "./discord";

// What the banner on screen is about, when the Steam button can open it: an earned trophy, or a friend's message
// (a Discord one too, by way of Steamcord).
// Offered while the banner's up (notifications.tsx), taken by the button (ingame.ts).

export type BannerView = { kind: "trophy"; appid: number; trophy: string } | { kind: "chat"; account: number } | { kind: "discord"; account: number };

const ACHIEVEMENT = 5;
const FRIEND_MESSAGE = 8;
const GROUP_MESSAGE = 9;
// (Steam may take the pop-up down as its button's pressed, before the press is told)
const JUST_GONE_MS = 500;

let offers: { view: BannerView; gone?: number }[] = [];

/** Whether a friend message's pop-up is one of Discord's. */
export function fromDiscord(type: number, data: any): boolean {
  try {
    return (type === FRIEND_MESSAGE || type === GROUP_MESSAGE) && isDiscordAccount(Number(BigInt.asUintN(32, BigInt(data.steamid()))));
  } catch {
    return false;
  }
}

/** From Steam's notification; nothing for one there's nowhere to go from. */
export function viewOf(type: number, data: any): BannerView | undefined {
  try {
    if (type === ACHIEVEMENT) {
      const appid = Number(data.appid());
      const trophy = String(data.achievement_id() ?? "");
      return data.achieved() && appid && trophy ? { kind: "trophy", appid, trophy } : undefined;
    }
    if (type === FRIEND_MESSAGE) {
      const account = Number(BigInt.asUintN(32, BigInt(data.steamid())));
      // (Steamcord's own notices, an update say, have nothing to open: no button for them)
      if (!account || (isDiscordAccount(account) && account === accountOf("Steamcord"))) return undefined;
      return { kind: isDiscordAccount(account) ? "discord" : "chat", account };
    }
  } catch {
    /* Steam changed it: no button for it */
  }
  return undefined;
}

/** The banner's up; returns what says it's gone. */
export function offerView(view: BannerView): () => void {
  const offer: (typeof offers)[number] = { view };
  offers.push(offer);
  return () => void (offer.gone = Date.now());
}

/** What the newest banner up is about, once. */
export function takeView(): BannerView | undefined {
  offers = offers.filter((o) => !o.gone || Date.now() - o.gone < JUST_GONE_MS);
  const view = offers[offers.length - 1]?.view;
  if (view) offers = [];
  return view;
}
