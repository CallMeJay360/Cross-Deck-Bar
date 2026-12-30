import { watchInstallPrompt } from "./installAsk";
import { watchPairing } from "./pairing";
import { definePlugin, routerHook, toaster } from "@decky/api";
import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, staticClasses, ToggleField, useParams } from "@decky/ui";
import { ReactNode, useState } from "react";
import { dropOrder } from "./checkout";
import { lastTrophyAppid, TROPHY_ROUTE } from "./library";
import { watchDiscordDms } from "./discordInbox";
import { watchCallJoins } from "./partyCalls";
import { HOME_ROUTE, IN_GAME_ROUTE, watchSteamButton, xmbForAsking } from "./ingame";
import { musicStop } from "./music";
import { hushMusic } from "./player";
import { patchNotifications } from "./notifications";
import { SafeBoundary } from "./safety";
import { arrivedAsUpdate, checkSelfUpdate, installSelfUpdate, OFFLINE, selfUpdate, updateAvailable, useSelfUpdate, watchSelfUpdate } from "./selfUpdate";
import { getSettings, initSettings, settingsLoaded, subscribeSettings, updateSettings, useSettings } from "./settings";
import { shuffleAtStart, watchThemeShuffle } from "./shuffle";
import { startControllerGlyphs } from "./glyphs";
import { whileInBigPicture } from "./uiMode";
import { patchSteamSounds } from "./sound";
import { mainHistory, reloadHome } from "./system";
import { dropCoverWhenDrawn, holdBlack, holdCover, xmbDrawn } from "./cover";
import { initThemes } from "./themes";
import { refreshWallpapers } from "./wallpapers";
import { Icon } from "./xmb/icons";
import { Glyph } from "./xmb/common";
import { TrophyPage } from "./xmb/TrophyPage";
import { InGameSwitch } from "./xmb/InGame";
import { XMBHome } from "./xmb/XMBHome";

/** Renders the XMB in place of Steam's home, or Steam's home when turned off / on error. */
function HomeSwitch({ original }: { original: ReactNode }) {
  const [s, loaded] = useSettings();
  if (!loaded || !s.enabled) return <>{original}</>;
  return (
    <SafeBoundary fallback={original}>
      {/* (flexShrink: Steam's keyboard, below it, would squash it otherwise; it's drawn over it instead) */}
      <div style={{ position: "relative", width: "100%", height: "100vh", flexShrink: 0 }}>
        <XMBHome />
      </div>
    </SafeBoundary>
  );
}

/** At the panel's foot: the same update as Settings > Cross-Deck-Bar Update, kept when the plugin's off. */
function UpdateSection() {
  useSelfUpdate();
  const u = selfUpdate();
  const [percent, setPercent] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const available = updateAvailable();
  const press = async () => {
    setNote("");
    if (!available) return checkSelfUpdate();
    setPercent(0);
    try {
      await installSelfUpdate(setPercent);
      setNote("Confirm the update in Decky's box.");
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      setNote(why === OFFLINE ? "You're offline. Connect to the internet to update." : `The update couldn't be completed: ${why}.`);
    }
    setPercent(null);
  };
  const status = u.error
    ? u.error === OFFLINE
      ? "You're offline. Connect to the internet to check for updates."
      : `The update couldn't be checked for: ${u.error}.`
    : available
      ? `Version ${u.latest} is available. You have ${u.current}.`
      : u.checked
        ? `Up to date (${u.current}). Last checked ${new Date(u.checked * 1000).toLocaleString()}.`
        : "Updates Cross-Deck-Bar from its GitHub releases.";
  return (
    <PanelSection title="Update">
      <PanelSectionRow>
        <ButtonItem layout="below" disabled={u.checking || percent !== null} description={note || status} onClick={() => void press()}>
          {percent !== null ? `Downloading (${percent}%)…` : u.checking ? "Checking…" : available ? `Update to ${u.latest}` : "Check for Update"}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

function QuickAccessPanel() {
  const [s] = useSettings();
  return (
    <>
      <PanelSection>
        <PanelSectionRow>
          <ToggleField
            label="Enable"
            description="Off: Steam as it was, with nothing of Cross-Deck-Bar's."
            checked={s.enabled}
            onChange={(v: boolean) => updateSettings({ enabled: v })}
          />
        </PanelSectionRow>
      </PanelSection>
      {s.enabled && (
        <>
          <PanelSection title="Home">
            <PanelSectionRow>
              <ToggleField
                label="XMB in games"
                description="The Steam button opens the XMB over the game, and held down a menu to quit it. Off: Steam's own menus in games. The home screen's menu stays."
                checked={s.inGame}
                onChange={(v: boolean) => updateSettings({ inGame: v })}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <DropdownItem
                label={
                  <>
                    <Glyph b="face-dn" size={20} /> on a game
                  </>
                }
                rgOptions={[
                  { data: "launch", label: "Play straight away" },
                  { data: "menu", label: "Show options (Play, Trophies…)" },
                  { data: "page", label: "Open game page" },
                ]}
                selectedOption={s.gameConfirm}
                onChange={(o: any) => updateSettings({ gameConfirm: o.data })}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField
                label="Installed games only"
                description="In the Game column (folders always show everything)."
                checked={s.installedOnly}
                onChange={(v: boolean) => updateSettings({ installedOnly: v })}
              />
            </PanelSectionRow>
          </PanelSection>
          <PanelSection title="Look">
            <PanelSectionRow>
              <ToggleField label="Animated wave" checked={s.wave} onChange={(v: boolean) => updateSettings({ wave: v })} />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField label="Game backgrounds" checked={s.backgrounds} onChange={(v: boolean) => updateSettings({ backgrounds: v })} />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField
                label="Seasonal events"
                description="Dresses the Store for the time of year: snow in December, till the 6th of January."
                checked={s.seasonal}
                onChange={(v: boolean) => updateSettings({ seasonal: v })}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField label="Clock" checked={s.clock} onChange={(v: boolean) => updateSettings({ clock: v })} />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField
                label="Sounds"
                description="The PS3's sound effects (or a theme's), in place of Steam's. Off: Steam's own."
                checked={s.sounds}
                onChange={(v: boolean) => updateSettings({ sounds: v })}
              />
            </PanelSectionRow>
          </PanelSection>
          <PanelSection title="Notifications">
            <PanelSectionRow>
              <ToggleField
                label="PS3 Notifications"
                description="Steam's pop-ups as the PS3's banner, at the top right. Off: Steam's own."
                checked={s.ps3Notifications}
                onChange={(v: boolean) => updateSettings({ ps3Notifications: v })}
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ToggleField
                label="Notification Sound"
                description="Off: silent, but for trophies."
                checked={s.notificationSound}
                onChange={(v: boolean) => updateSettings({ notificationSound: v })}
              />
            </PanelSectionRow>
          </PanelSection>
          <PanelSection title="Music">
            <PanelSectionRow>
              <ToggleField
                label="Game music on hover"
                description="Plays the game's ThemeDeck track while it's selected (needs ThemeDeck)."
                checked={s.music}
                onChange={(v: boolean) => updateSettings({ music: v })}
              />
            </PanelSectionRow>
          </PanelSection>
        </>
      )}
      <PanelSection title="About">
        <PanelSectionRow>
          <div style={{ fontSize: 13, opacity: 0.7, lineHeight: 1.5 }}>
            Forked by CallMeJay
            <br />
            Originally created by InsaneCallum
          </div>
        </PanelSectionRow>
      </PanelSection>
      <UpdateSection />
    </>
  );
}

function TrophyRoute() {
  let appid = 0;
  try {
    appid = Number((useParams as any)?.()?.appid) || 0;
  } catch {
    /* fall back below */
  }
  appid ||= lastTrophyAppid();
  return (
    <SafeBoundary fallback={<div style={{ padding: 48 }}>Cross-Deck-Bar: the trophy list failed to load.</div>}>
      <TrophyPage appid={appid} />
    </SafeBoundary>
  );
}

const REDRAW_AFTER_MS = 1500; // (the new copy's settings read and its patches in)
const BACK_HOME_MS = 700; // (reloadHome's there and back)

/**
 * A home screen already on show is still the earlier copy's, after an update or reload: gone to the Library and back, it's
 * drawn anew. Left alone anywhere else (it's drawn anew on the way there), or with a game running. Returns what calls it off.
 */
function redrawHome(): () => void {
  let lifting: ReturnType<typeof setTimeout> | undefined;
  const timer = setTimeout(() => {
    if (mainHistory()?.location?.pathname === HOME_ROUTE) reloadHome();
    // (the picture the old copy held comes down once the new XMB is under it: after the trip to the Library and back)
    lifting = setTimeout(dropCoverWhenDrawn, BACK_HOME_MS);
  }, REDRAW_AFTER_MS);
  return () => {
    clearTimeout(timer);
    clearTimeout(lifting);
  };
}

const LOOK_MS = 50;
const DRAWN_MS = 100; // (the settings in: an XMB that was going to be drawn is, by now)
const LIBRARY_MS = 150; // (nothing to be seen there, under the black)
const ART_MS = 250;

/**
 * Steam's own home, drawn before Decky had the plugin in (back from desktop mode): as soon as the settings are in, black
 * goes over it and the Library trip is made under that. Returns what calls it off.
 */
function takeSteamsHome(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const look = () => {
    if (!settingsLoaded()) return void (timer = setTimeout(look, LOOK_MS));
    timer = setTimeout(() => {
      if (!getSettings().enabled || xmbDrawn() || mainHistory()?.location?.pathname !== HOME_ROUTE) return;
      if ((globalThis as any).SteamUIStore?.RunningApps?.length) return; // (no trip with a game running)
      holdBlack();
      reloadHome(LIBRARY_MS);
      dropCoverWhenDrawn(ART_MS);
    }, DRAWN_MS);
  };
  look();
  return () => clearTimeout(timer);
}

const SAY_AFTER_MS = 3000; // (the banner's patch in, and the home screen redrawn)
const SAID_LATELY_MS = 60000; // (an install and a reload right after it are said once)

/** Says an update or reload is in, by a banner: over a game there's nothing else to see it by. Returns what calls it off. */
function sayRefreshed(): () => void {
  const timer = setTimeout(() => {
    const told = globalThis as any;
    if (!getSettings().enabled || Date.now() - (told.__crossDeckBarSaid ?? 0) < SAID_LATELY_MS) return;
    told.__crossDeckBarSaid = Date.now();
    toaster.toast({ title: "Cross-Deck-Bar", body: "XMB refreshed" });
  }, SAY_AFTER_MS);
  return () => clearTimeout(timer);
}

/** Puts the XMB and the rest in Steam's Big Picture screens; returns what takes them out. */
function startXmb(replaced: boolean): () => void {
  const unwatchShuffle = watchThemeShuffle();
  // (turned off: whatever the XMB was playing stops with it)
  const unwatchOff = subscribeSettings(() => {
    if (getSettings().enabled) return;
    musicStop();
    void hushMusic();
  });
  const stopGlyphs = startControllerGlyphs();
  const unpatchSounds = patchSteamSounds();
  const unpatchNotifications = patchNotifications();
  routerHook.addRoute(TROPHY_ROUTE, TrophyRoute, { exact: true });
  const homePatch = routerHook.addPatch(HOME_ROUTE, (props: any) => {
    const original = props.children;
    if (original?.type !== HomeSwitch) props.children = <HomeSwitch original={original} />;
    return props;
  });
  const inGamePatch = routerHook.addPatch(IN_GAME_ROUTE, (props: any) => {
    const original = props.children;
    if (original?.type !== InGameSwitch) props.children = <InGameSwitch original={original} />;
    return props;
  });
  const unwatchSteamButton = watchSteamButton();
  const unwatchDiscord = watchDiscordDms();
  const unwatchCallJoins = watchCallJoins();
  const unwatchInstall = watchInstallPrompt(xmbForAsking);
  const unwatchPairing = watchPairing(xmbForAsking);
  arrivedAsUpdate(); // (tells an XMB update page still waiting that it's in)
  const cancelRedraw = replaced ? redrawHome() : takeSteamsHome();
  const cancelSaying = replaced ? sayRefreshed() : undefined;
  const unwatchUpdates = watchSelfUpdate();
  return () => {
    cancelRedraw();
    cancelSaying?.();
    unwatchUpdates();
    unwatchInstall();
    unwatchPairing();
    unwatchSteamButton();
    unwatchDiscord();
    unwatchCallJoins();
    unwatchOff();
    unwatchShuffle();
    routerHook.removePatch(IN_GAME_ROUTE, inGamePatch);
    musicStop();
    void hushMusic();
    dropOrder();
    stopGlyphs();
    unpatchSounds();
    unpatchNotifications();
    routerHook.removeRoute(TROPHY_ROUTE);
    routerHook.removePatch(HOME_ROUTE, homePatch);
  };
}

export default definePlugin(() => {
  // Decky can start the plugin twice over (as one's installed), never dismounting the first: that copy would carry on,
  // deaf to the switches. So whatever's still running is stopped first (noted on Steam's window, which outlasts it).
  const running = globalThis as any;
  // An earlier copy has run since Steam started (__xmbStarted: the mark 1.0.0 left too; read before shuffleAtStart sets it).
  const replaced = !!(running.__crossDeckBarStop || running.__xmbStarted);
  try {
    running.__crossDeckBarStop?.();
  } catch (e) {
    console.warn("[DeckyXMB] an earlier copy not stopped", e);
  }
  void initThemes(initSettings(), shuffleAtStart);
  void refreshWallpapers();
  // Everything that touches Steam's screens is put in only for Big Picture (Game Mode): desktop mode is left as it is.
  let first = true;
  const mode = whileInBigPicture(() => {
    const stopXmb = startXmb(first && replaced);
    first = false;
    return stopXmb;
  });
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    holdCover(); // (first, while the XMB's still there to copy)
    mode.stop();
  };
  running.__crossDeckBarStop = stop;
  return {
    name: "Cross-Deck-Bar",
    titleView: <div className={staticClasses.Title}>Cross-Deck-Bar</div>,
    content: (
      <SafeBoundary fallback={<div style={{ padding: 16 }}>Cross-Deck-Bar: settings failed to load.</div>}>
        <QuickAccessPanel />
      </SafeBoundary>
    ),
    icon: <Icon name="game" size={20} plain />,
    onDismount: stop,
  };
});
