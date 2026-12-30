// Browser preview entry: renders the XMB with mocked Steam/Decky globals (see mocks.js).
// ?ingame=<appid> shows it as over that game (with &held, the menu for the Steam button held);
// ?trophies=<appid> shows the trophy page instead; ?theme=<key> picks a colour.
import { useEffect, useState } from "react";
import { initSettings, updateSettings, useSettings } from "../src/settings";
import { Banner, BANNER } from "../src/notifications";
import { watchSteamButton } from "../src/ingame";
import { initThemes } from "../src/themes";
import { refreshWallpapers } from "../src/wallpapers";
import { shuffleAtStart, watchThemeShuffle } from "../src/shuffle";
import { requestTrophyList, setTrophyPageFromCollection, takeTrophyListRequest, trophyPageFromCollection } from "../src/library";
import { startControllerGlyphs } from "../src/glyphs";
import { TrophyPage } from "../src/xmb/TrophyPage";
import { GameMenu } from "../src/xmb/GameMenu";
import { XMBHome } from "../src/xmb/XMBHome";

/** The XMB; over a game, window.__xmbReopen(resumed) closes it and opens it again (as back from Steam's layout editor, or afresh). */
function Home({ inGame }: { inGame?: number }) {
  const [at, setAt] = useState<{ n: number; resumed: boolean }>({ n: 0, resumed: false });
  (window as any).__xmbReopen = (resumed: boolean) => setAt((a) => ({ n: a.n + 1, resumed }));
  if (new URLSearchParams(location.search).has("held")) return <GameMenu appid={inGame} />;
  return <XMBHome key={at.n} inGame={inGame} resumed={at.resumed} />;
}

// N shows a notification's banner, the next one each time (as Steam's pop-ups would come).
// (a stand-in for an achievement's picture)
const ART = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><rect width="44" height="44" fill="#3a1410"/><circle cx="22" cy="22" r="13" fill="#d8862c"/></svg>')}`;
const SAMPLES: [string, boolean, ("gold" | "silver" | "bronze")?, "discord"?][] = [
  ["Alex is now online.", true],
  ["Alex is now playing Portal 2.", true],
  ["A message has been received.\nSender: Alex\nSubject: want to play?", true],
  ["A message has been received.\nSender: Alex\nSubject: Are you free tonight? We are jumping into a few matches around 8 and could really use you on the team.", true],
  ["First Steps", false, "bronze"],
  ["Halfway There", false, "silver"],
  ["Untouchable", false, "gold"],
  ["Screenshot saved.", false],
  ["A message has been received.\nSender: Sky\nSubject: from Discord", true, undefined, "discord"],
];
function SampleBanners() {
  const [n, setN] = useState(-1);
  const [s] = useSettings();
  useEffect(() => {
    let next = 0;
    let hide: number | undefined;
    const press = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      clearTimeout(hide);
      setN(next++ % SAMPLES.length);
      hide = window.setTimeout(() => setN(-1), 5000);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  if (n < 0 || !s.ps3Notifications) return null;
  // Where it is on the Deck: its screen (the XMB's 1280 × 800) is 924 wide as Steam measures it.
  const fit = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  const scale = (fit * 1280) / 924;
  const top = (window.innerHeight - 800 * fit) / 2 + BANNER.top * scale;
  const right = (window.innerWidth - 1280 * fit) / 2 + BANNER.right * scale;
  return (
    <div style={{ position: "fixed", top, right, transform: `scale(${scale})`, transformOrigin: "top right", zIndex: 9999 }}>
      {/* (in and out as on the Deck: a fade) */}
      <style>{"@keyframes sample-in { from { opacity: 0 } } @keyframes sample-out { to { opacity: 0 } }"}</style>
      <div key={n} style={{ animation: "sample-in .3s, sample-out .3s 4.7s forwards" }}>
        <Banner text={SAMPLES[n][0]} friend={SAMPLES[n][1]} discord={!!SAMPLES[n][3]} trophy={SAMPLES[n][2] && { name: SAMPLES[n][0], tier: SAMPLES[n][2]!, image: ART }} />
      </div>
    </div>
  );
}

const ReactDOM = (window as any).ReactDOM;
const DFL = (window as any).DFL;
const ready = initSettings();
void initThemes(ready, shuffleAtStart); // (as the plugin does: a reload here is Steam starting)
watchThemeShuffle();
void refreshWallpapers();
watchSteamButton(); // (as the plugin does)
startControllerGlyphs(); // (as the plugin does: here, on the preview page itself)
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.get("theme")) updateSettings({ theme: q.get("theme") as any });
  // In the preview, "navigating" to the trophy page reloads with ?trophies=.
  const nav = DFL.Navigation.Navigate;
  DFL.Navigation.Navigate = (r: string) => {
    const m = r.match(/^\/deckyxmb\/trophies\/(\d+)/);
    if (m) location.search = `?trophies=${m[1]}${trophyPageFromCollection() ? "&collection=1" : ""}`;
    else nav(r);
  };
  // (and back again, the trophies to list in the XMB carried across the reload).
  DFL.Navigation.NavigateBack = () => {
    const a = takeTrophyListRequest();
    location.search = a ? `?xmbTrophies=${a}` : "";
  };
  setTrophyPageFromCollection(!!q.get("collection"));
  if (q.get("xmbTrophies")) requestTrophyList(Number(q.get("xmbTrophies")));
  const trophies = Number(q.get("trophies"));
  ReactDOM.createRoot(document.getElementById("root")).render(
    <>
      {trophies ? <TrophyPage appid={trophies} /> : <Home inGame={Number(q.get("ingame")) || undefined} />}
      <SampleBanners />
    </>,
  );
});
