// The XMB over a running game (ingame.ts): on Steam's clear page over it, once the Steam button's pressed; held, its menu.
import { ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { uncover } from "../launchCover";
import { appRunning, drawnOverGame, focusInGame, hasWindow, inGameCloser, leaveTrophy, overGame, useInGameWindow } from "../ingame";
import { SafeBoundary } from "../safety";
import { GameMenu } from "./GameMenu";
import { TrophyPage } from "./TrophyPage";
import { StartingScreen, XMBHome } from "./XMBHome";

const STARTING = "cross-deck-bar-over-starting";
const GONE_MS = 1000; // how often the game's looked for: gone, so is the XMB over it

function OverGame({ appid, resumed, menuPad, trophy, loading, starting }: { appid: number; resumed: boolean; menuPad: number | null; trophy: number | null; loading: boolean; starting: boolean }) {
  useLayoutEffect(uncover, []);
  useLayoutEffect(drawnOverGame, []); // (at once: seen late, it was drawn anew over itself and its entrance played twice)
  // (a game still coming, between its launcher's window and its own, say: black behind, not Steam's loading page)
  const [bare, setBare] = useState(() => !hasWindow(appid));
  useEffect(() => {
    const id = setInterval(() => setBare(!hasWindow(appid)), 30); // (quick: a window gone with this not yet black flashes, seen on device 2026-12)
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const close = inGameCloser();
    const release = overGame();
    const id = setInterval(() => !appRunning(appid) && close(), GONE_MS);
    return () => {
      clearInterval(id);
      release();
      close(); // (Steam gone to another page: not still open on coming back)
    };
  }, []);
  // (the loading screen, and its window comes: to it)
  useEffect(() => {
    if (loading && !hasWindow(appid)) return void focusInGame();
    if (loading) inGameCloser()();
  }, [loading, bare]);
  return (
    <div className={starting ? STARTING : undefined} style={{ position: "fixed", inset: 0, zIndex: 1, background: bare ? "#000" : undefined }}>
      {/* (nothing of Steam's loading page seen through it, even for the moment a window takes to close) */}
      {starting && <style>{`*:has(> .${STARTING}) > :not(.${STARTING}) { visibility: hidden !important; }`}</style>}
      {trophy !== null ? (
        <TrophyPage appid={trophy} onBack={leaveTrophy} />
      ) : menuPad !== null ? (
        <GameMenu appid={appid} pad={menuPad} resumed={resumed} />
      ) : loading ? (
        <StartingScreen appid={appid} />
      ) : (
        <XMBHome inGame={appid} resumed={resumed} loading={bare} />
      )}
    </div>
  );
}

/** Steam's page over a game, with the XMB on it while that's open. (Each of Steam's windows has this page: only in its own.) */
export function InGameSwitch({ original }: { original: ReactNode }) {
  const at = useInGameWindow();
  const [here, setHere] = useState<HTMLSpanElement | null>(null); // (state: this page can be made with the XMB already to be open)
  const mine = !!at && here?.ownerDocument.defaultView === at.browser;
  return (
    <>
      {/* (not drawn at all for a game still coming: its loading page, built each time there's no window, takes the
          controller from what's here and flashes its logo, seen on device 2026-12) */}
      {mine && at.starting ? null : original}
      <span ref={setHere} style={{ display: "none" }} />
      {mine && (
        <SafeBoundary fallback={null}>
          <OverGame appid={at.appid} resumed={at.resumed} menuPad={at.menuPad} trophy={at.trophy} loading={at.loading} starting={at.starting} />
        </SafeBoundary>
      )}
    </>
  );
}
