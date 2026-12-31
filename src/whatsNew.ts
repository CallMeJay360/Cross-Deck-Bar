// Steam Network > What's New: what Steam's own home shelves show, read from the client's stores (the news of your
// games, what's trending among your friends) and from the sale banner's address.
import { signal } from "./signal";

declare const libraryEventStore: any;
declare const trendingStore: any;
declare const StoreItemCache: any;
declare const friendStore: any;
declare const appStore: any;

export type Block = { text: string; head?: boolean } | { image: string };
export type News = { id: string; appid: number; title: string; game: string; when: string; kind: string; image: string; body: () => Block[] };
export type Trend = { appid: number; name: string; image: string; friends: string[]; total: number };
export type Sale = { image: string; alt: string };

const changes = signal();
export const useWhatsNew = changes.use;

let news: News[] = [];
let trending: Trend[] = [];
let sale: Sale | undefined;

export const whatsNew = () => ({ news, trending, sale });

const STORE = "https://store.steampowered.com";
export const SALE_PAGE = `${STORE}/deckbanner`; // (where Steam's own banner goes)
export const storePage = (appid: number) => `${STORE}/app/${appid}`;
const header = (appid: number) => `https://shared.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;

/** "Today", "Yesterday", "This week", "2 weeks ago": as over each of Steam's own cards. */
function ago(time: number) {
  const day = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((day(Date.now()) - day(time * 1000)) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "This week";
  if (days < 30) return days < 14 ? "1 week ago" : `${Math.floor(days / 7)} weeks ago`;
  return days < 60 ? "1 month ago" : `${Math.floor(days / 30)} months ago`;
}

/** A news post's markup (Steam's BBCode) as paragraphs, headings and pictures. */
export function blocks(markup: string): Block[] {
  const text = markup
    .replace(/\{STEAM_CLAN(_LOC)?_IMAGE\}/g, "https://clan.steamstatic.com/images")
    .replace(/\[img[^\]]*?src="([^"]+)"[^\]]*\](\s*\[\/img\])?/gi, "\n\u0001$1\n")
    .replace(/\[img\]\s*(.*?)\s*\[\/img\]/gi, "\n\u0001$1\n")
    .replace(/\[(previewyoutube|video)[^\]]*\][\s\S]*?\[\/\1\]/gi, "\n")
    .replace(/\[h[1-6]\]/gi, "\n\u0002")
    .replace(/\[\*\]/g, "\n• ")
    .replace(/\[\/(p|h[1-6]|list|olist|quote|table|tr|\*)\]|\[br\]/gi, "\n")
    .replace(/\[\/?(p|h[1-6]|list|olist|quote|table|tr|td|th|url|b|i|u|s|strike|spoiler|code|noparse|hr|c|\*|img|expand|carousel|dynamiclink|color|size|font|align|center)([ =][^\]]*)?\]/gi, "")
    .replace(/\\\[/g, "[");
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l): Block => (l[0] === "\u0001" ? { image: l.slice(1) } : l[0] === "\u0002" ? { text: l.slice(1), head: true } : { text: l }));
}

function readNews(): News[] {
  return (libraryEventStore.GetWhatsNewEvents().eventsToShow as any[]).map((e) => ({
    id: String(e.GID),
    appid: e.appid,
    title: e.GetNameWithFallback(0),
    game: appStore.GetAppOverviewByAppID(e.appid)?.display_name ?? "",
    when: ago(e.startTime || e.postTime),
    kind: e.GetCategoryAsString?.() ?? "",
    image: e.GetImageURL?.("capsule", 0) || header(e.appid),
    body: () => blocks(e.GetDescriptionWithFallback(0) ?? ""),
  }));
}

async function readTrending(): Promise<Trend[]> {
  const apps = (trendingStore.TrendingApps as { appid: number; rgAccountIDs: number[]; totalFriends: number }[]).slice(0, 20);
  await trendingStore.RequestStoreItems(apps.map((a) => a.appid));
  return apps.map((a) => {
    const item = StoreItemCache.GetApp(a.appid);
    return {
      appid: a.appid,
      name: item?.GetName?.() ?? appStore.GetAppOverviewByAppID(a.appid)?.display_name ?? "",
      image: item?.GetAssets?.()?.GetHeaderURL?.() || header(a.appid),
      friends: a.rgAccountIDs.flatMap((id) => friendStore.GetFriendState?.({ GetAccountID: () => id, accountid: id })?.display_name ?? []),
      total: a.totalFriends,
    };
  });
}

async function readSale(): Promise<Sale | undefined> {
  const data = await (await fetch(`${STORE}/api/seasonalsale?l=english`)).json();
  return data?.deckImage ? { image: data.deckImage, alt: data.alt ?? "Featured Promotion" } : undefined;
}

/** Reads all three again; each shows as it arrives, and one that fails keeps what it had. */
export function loadWhatsNew() {
  const failed = (what: string) => (e: unknown) => console.warn(`[DeckyXMB] couldn't read ${what}`, e);
  try {
    news = readNews();
    changes.notify();
  } catch (e) {
    failed("What's New")(e);
  }
  void readTrending()
    .then((t) => ((trending = t), changes.notify()))
    .catch(failed("what's trending"));
  void readSale()
    .then((s) => ((sale = s), changes.notify()))
    .catch(failed("the sale banner"));
}
