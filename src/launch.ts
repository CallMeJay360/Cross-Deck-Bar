// Starting a game as the PS3 does. The XMB plays it: the game's art goes, the menu zooms towards you and fades, and the
// game starts with the XMB's background (and the game's music) carrying on. Steam's own pages for a game starting are
// kept off the screen meanwhile: its game page isn't gone to, and (in Game Mode) its app running page, where it shows
// the game, waits. Once the game is ready to be seen, the background goes black but for the wave's sparkles, which
// drift on, spread towards you and fade, the music fading with them; then the game is shown.
// (With a startup text set, and no other game running, it's the startup splash instead of the sparkles.)
// In Game Mode the XMB then stays black till the game has a window: Steam has its app running page up as soon as the
// game's process is, seconds before any window, with its logo, loading bar and bottom bar on it (launchCover.ts covers it
// between one window and the next).
import { homeArrives } from "./arrival";
import { appRunning, closeInGame, openOverStarting, otherGames, takeLaunchPress } from "./ingame";
import { coverTillGame } from "./launchCover";
import { Game, gameByAppid, launchGame } from "./library";
import { musicHold, musicRelease, musicStop } from "./music";
import { closeSteamNotices, dropSteamNotices, Notice, noticesFor, noticesRead, noticeWaiting } from "./notices";
import { endOtherSession, holdOtherSession, OTHER_SESSION, otherSessionText } from "./otherSession";
import { getSettings } from "./settings";
import { loadStartupSound, muteSteamSounds, playSound, playGamebootSound, playStartupChime } from "./sound";
import { steamText } from "./steamText";
import { inGamescope, mainHistory } from "./system";

declare const SteamClient: any;

export const LAUNCH_ART_MS = 700; // the game's art fading away
export const LAUNCH_MENU_DELAY_MS = 350; // the menu zooming towards you and fading, after this
export const LAUNCH_MENU_MS = 550; // (over this)
export const LAUNCH_START_MS = LAUNCH_MENU_DELAY_MS + LAUNCH_MENU_MS; // the game started (the menu gone)
export const LAUNCH_BLACK_MS = 900; // the background going black, once the game's ready
export const LAUNCH_SPARKS_MS = 2200; // the sparkles left, then fading out (from when it starts going black); then the game
// With the startup splash (System Settings > Startup Text), timed from a recording of a PS3 starting a game: plain black
// instead of the sparkles, the text fading in, held a moment, then gone as it grows towards you.
export const SPLASH_MS = 2600; // from the game being ready to it being shown
const SPLASH_CHIME_MS = 480; // (the chime's file starting: its first strike, just after, comes with the text)
// The other one (System Settings > Startup Style > Gameboot): the PS3's own picture behind the text, its length.
export const GAMEBOOT_MS = 4300;
/** The splash's text ("": none). */
export const startupText = (): string => getSettings().startupText.trim();
const RESET_MS = 400; // the XMB put back as it was, once the game's on show
const RUNNING_HOLD_MS = 25000; // the game shown this long after it's running, if it's never seen to be ready
const GIVE_UP_MS = 60000; // (and the XMB back, if it's never running, this long after Steam's done with starting it)
const STEAM_APPID = 769; // what has the focus while Big Picture is in front
const RUNNING = 4; // (Steam's display status)
const SILENT_MS = 10 * 60000; // (or if Steam, part way through starting it, says nothing for this long)
const WATCH_MS = 250;
const APP_RUNNING = "/apprunning"; // (in Game Mode, where Steam shows the game: Big Picture goes clear over it)
const APP_PAGE = "/library/app/";
const HOME = "/library/home";
const STEAM_KEY = 0; // (the Steam button, among Steam's system keys)
const OVER_MS = 10000;
const SAME_PRESS_MS = 250; // (one press told of both ways)
const UNSEEN_MS = 8000; // a window there this long with Steam not gone to it: it's brought forward

/** The app whose window is in front (gamescope's focus, as Steam's UI sounds follow it). */
function focusedApp(): number | undefined {
  try {
    return (globalThis as any).SteamUIStore?.m_GamepadUIAudioStore?.m_currentlyFocusedAppid?.m_currentValue;
  } catch {
    return undefined;
  }
}

// Steam's requests while a game starts that put up a question (the rest it answers itself).
const ASKS = new Set([
  "ShowEula",
  "ShowLaunchOption",
  "ShowVROculusOnly",
  "RunningInstallScript",
  "KickingOtherSession",
  "SynchronizingControllerConfig",
  "SynchronizingCloud",
  "ShowDurationControl",
  "ShowCDKey",
  "ShowGameArgs",
]);
// (Some it then answers by itself, a launch option already settled say: it's only asking if it stays there this long.)
const ASK_MS = 300;
const NOTICES = "ShowInterstitials"; // it has something to tell you about the game first, if it's new (notices.ts)

/** Whether a game is running (Steam's running apps). */
export const isRunning = (g: Game): boolean => appRunning(g.appid);

// While the XMB is up over a game coming in (the Steam button): a game chosen there goes back to the loading screen.
let backToLoading: (() => boolean) | null = null;

/** Back to a running game, as Steam's Resume does: (in Game Mode) its app running page, and its window raised. */
function resumeGame(g: Game) {
  try {
    const store = (globalThis as any).SteamUIStore;
    const main = store.WindowStore.GamepadUIMainWindowInstance;
    // (gone back to before it has a window: black till it has, not Steam's loading screen)
    if (inGamescope() && (main?.CompositionStateStore?.BHasAnyFocusableWindowsForAppID(g.appid) === false)) coverTillGame(g.appid);
    if (inGamescope()) main?.NavigateToRunningApp();
    store.SetRunningApp(g.appid);
    store.WindowStore.GetOverlayInstances?.(g.appid)?.forEach((w: any) => w?.NavigateToRunningApp?.());
    SteamClient.Apps.RaiseWindowForGame(g.gameid);
  } catch {
    /* not there */
  }
}

// The steps of a launch worth telling of, in Steam's words ("%1$s": what's being installed, or how far it's got); the rest
// (starting, the game's window coming) are just the clock going round.
const STEPS: Record<string, string> = {
  RunningInstallScript: "Running install script (%1$s)",
  ProcessingShaderCache: "Processing Vulkan shaders (%1$s%)",
  DownloadingDepots: "Downloading content (%1$s%)",
  DownloadingWorkshop: "Downloading workshop (%1$s%)",
  DelayLaunch: "Delaying launch (%1$s%)",
  SynchronizingCloud: "Synchronizing cloud",
  VerifyingFiles: "Verifying executable",
  UpdatingAppInfo: "Checking configuration",
  UpdatingDRM: "Updating executable",
  GettingLegacyKey: "Updating product key",
  ConnectingToSteam: "Connecting to Steam",
};
const COUNTED = new Set(["ProcessingShaderCache", "DownloadingDepots", "DownloadingWorkshop", "DelayLaunch"]); // with how far they've got
const STEP_AFTER_MS = 1200; // told of once it's taken this long: most are over in a moment
const STEP_POLL_MS = 500;

function stepText(task: string, details: string, percent: number): string {
  const token = `#LaunchApp_Action_${task}`;
  if (task === "RunningInstallScript" && !details) return steamText(`${token}_NoParens`, "Running install script");
  return steamText(token, STEPS[task]).replace("%1$s", COUNTED.has(task) ? String(percent) : details);
}

/** Follows a launch's steps, telling `screen` of each that takes a while. */
function followSteps(screen: LaunchScreen) {
  let after: ReturnType<typeof setTimeout> | undefined;
  let poll: ReturnType<typeof setInterval> | undefined;
  let shown = false;
  let current = 0; // (counts the steps: what's asked of Steam during one can be answered after it)
  const clear = () => {
    current++;
    clearTimeout(after);
    clearInterval(poll);
  };
  return {
    step(action: number, task: string, details: string) {
      clear();
      if (!STEPS[task]) {
        if (shown) screen.status(null);
        shown = false;
        return;
      }
      const mine = current;
      let percent = 0;
      const tell = () => {
        shown = true;
        screen.status({
          text: stepText(task, details, percent),
          ...(task === "RunningInstallScript" && { note: "Setting up for the first time. This can take a few minutes." }),
          ...(task === "ProcessingShaderCache" && { skip: () => SteamClient.Apps.ContinueGameAction(action, "SkipShaders") }),
        });
      };
      if (COUNTED.has(task)) {
        poll = setInterval(() => {
          try {
            SteamClient.Apps.GetGameActionDetails(action, (d: any) => {
              if (mine !== current) return;
              const done = Number(d?.strNumDone);
              const of = Number(d?.strNumTotal);
              const now = of > 0 && done <= of ? Math.floor((done * 100) / of) : percent;
              if (now === percent) return;
              percent = now;
              if (shown) tell();
            });
          } catch {
            /* not known */
          }
        }, STEP_POLL_MS);
      }
      if (shown) tell(); // (one after another: no gap between)
      else after = setTimeout(tell, STEP_AFTER_MS);
    },
    stop: clear,
  };
}

// (one for each XMB there is, the last the one in front: over a game, its own)
const animators: ((g: Game, start?: () => void) => void)[] = [];

/**
 * Starts a game (or, already running, goes back to it): with the XMB's animation if it's on screen, or else straight away.
 * Any other that's running is left running, as Steam does.
 */
export function startGame(g: Game) {
  if (backToLoading?.()) return;
  aborts.get(g.appid)?.(); // (wanted after all)
  const animate = animators[animators.length - 1];
  if (isRunning(g)) {
    closeInGame();
    resumeGame(g);
  } else if (g.streamed) streamGame(g); // (only on the PC: asked to start here, Steam says "invalid platform")
  else if (animate) animate(g);
  else launchGame(g);
}

/** Streams it from the PC that has it, as Steam's own Stream does; the XMB's launch animation round it. */
export function streamGame(g: Game) {
  joinGame(g.appid, () => SteamClient.Apps.StreamGame(g.appid, g.streamClient, -1));
}

/**
 * Takes up an invite to play: Steam starts the game itself (`accept`), so the XMB's animation and startup splash are put
 * round that. A game that isn't installed is offered for install by the XMB (and joined again once it is). With the game
 * already running, or the XMB not on screen, it's left to Steam.
 */
export function joinGame(appid: number, accept: () => void) {
  const g = gameByAppid(appid);
  if (g && !g.installed && installers.some((offer) => offer(g))) return;
  const animate = animators[animators.length - 1];
  if (!g?.installed || isRunning(g) || !animate) return accept();
  aborts.get(g.appid)?.();
  animate(g, accept);
}

// (likewise one for each XMB: false if it isn't the one on screen)
const installers: ((g: Game) => boolean)[] = [];

/** The XMB's install screen, for a game to be joined that isn't installed. Returns what takes it off. */
export function setJoinInstaller(offer: (g: Game) => boolean) {
  installers.push(offer);
  return () => {
    const at = installers.lastIndexOf(offer);
    if (at >= 0) installers.splice(at, 1);
  };
}

/** Starts it: the usual way, or by what was handed over (an invite being taken up). */
export function runLaunch(g: Game, start?: () => void): boolean {
  if (!start) return launchGame(g);
  musicStop();
  try {
    start();
    return true;
  } catch (e) {
    console.warn("[DeckyXMB] invite not taken up", e);
    return false;
  }
}

/** The XMB's animation, while it's on screen. Returns what takes it off. */
export function setLaunchAnimator(fn: (g: Game, start?: () => void) => void) {
  animators.push(fn);
  return () => {
    const at = animators.lastIndexOf(fn);
    if (at >= 0) animators.splice(at, 1);
  };
}

/** What the XMB does as the game comes: goes black but for the sparkles, and is put back as it was after. */
export interface LaunchScreen {
  dark(splash: boolean): void; // (splash: with the startup splash)
  waiting(): void; // (black, the game's window still to come: ○ held gives it up again)
  peek(on: boolean): void; // (the XMB itself shown meanwhile, or the black again)
  handOver(): void; // (that XMB's about to be the one over the game: its place kept)
  done(): void;
  notice(n: LaunchNotice): void;
  question(q: LaunchQuestion): void;
  status(s: LaunchStep | null): void;
}

/** What Steam's doing before the game comes, when it takes a while. */
export interface LaunchStep {
  text: string;
  note?: string;
  skip?: () => void; // it can be skipped
}

/** Steam asking whether to go on, in its own words. */
export interface LaunchQuestion {
  text: string;
  accept(): void;
  refuse(): void;
}

/** What Steam has to say about a game before it starts: it waits to be told to go on, or not to. */
export interface LaunchNotice {
  notices: Notice[];
  accept(never: boolean): void; // never: not to be told of these for other games either
  refuse(): void;
}

/** The XMB over the game just come, once Steam's page for it is up. */
function openOver(appid: number, quiet = false) {
  const from = Date.now();
  const id = setInterval(() => {
    if (openOverStarting(appid, quiet) || Date.now() - from > OVER_MS) clearInterval(id);
  }, 100);
}

/**
 * Starts the game with the XMB left on screen. Big Picture's page changes are held meanwhile: to the game's page,
 * dropped; to the app running page (Game Mode's showing the game), kept till the XMB has gone black. A question or
 * error from Steam puts the XMB straight back, to be seen. Returns what gives it up (not once the game's ready).
 */
export function launchBehindXMB(g: Game, screen: LaunchScreen, start?: () => void): () => void {
  const history = mainHistory();
  if (!history) {
    screen.done();
    runLaunch(g, start);
    return () => {};
  }
  musicHold();
  muteSteamSounds(true);
  const handles: { unregister?: () => void }[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  let held: (() => void) | null = null; // the app running page, waiting
  let showing = false;
  let finished = false;
  let action: number | undefined; // Steam's own id for this launch
  let noticeDue = false; // Steam's been asked for its notices: one in its queue, or its going to the game's page, is it showing one
  let giveUp: ReturnType<typeof setTimeout>;
  let starting = false; // Steam's at its steps before the game
  let otherHeld = false; // Steam's question about another computer's session, kept from its box: the XMB's to answer
  let asking: { request: string; timer: ReturnType<typeof setTimeout> } | undefined; // a question Steam may be putting up
  const notAsking = () => {
    clearTimeout(asking?.timer);
    asking = undefined;
  };
  // Games left running beside it: theirs aren't its window, and with one Steam doesn't go to the new one by itself.
  const others = otherGames(g.appid).map((o) => o.appid);
  const splash = !!startupText() && !others.length; // (the startup splash: only from nothing running)
  if (splash && getSettings().startupStyle !== "gameboot") void loadStartupSound();
  const forWindow = inGamescope() && !others.length; // (stays black till the game has a window)
  let listed = false; // it has one (gamescope's list: not put in front while the app running page is held)
  let splashOver = false; // black, and only the window still to come
  const windowUp = () => {
    const app = focusedApp();
    return listed || (!!app && app !== STEAM_APPID);
  };
  let peeked = false; // the XMB's up over the loading screen: it stays on top, whatever window comes, till it's left
  const tryFinish = () => {
    if (!splashOver || (forWindow && !windowUp())) return;
    if (!peeked) return finish(true);
    // (its window's there with the XMB up: on to the XMB over it, where it was left, so it's seen behind)
    if (!getSettings().inGame) return; // (there's none: this one stays, till it's left)
    screen.handOver();
    finish(true);
    openOver(g.appid, true); // (it was up already: no entrance again)
  };
  const up = () => others.length > 0 && isRunning(g) && Number(g.overview?.local_per_client_data?.display_status) === RUNNING;
  const waitForGame = (ms = GIVE_UP_MS) => {
    clearTimeout(giveUp);
    giveUp = setTimeout(() => (peeked && isRunning(g) ? waitForGame(ms) : finish(showing)), ms);
  };
  const steps = followSteps(screen);
  let unpress = () => {};
  const wanted = () => !finished;

  // The game's ready: the XMB goes black but for the sparkles, the music fading with them, then the game is shown.
  const show = () => {
    if (showing || finished) return;
    showing = true;
    steps.stop();
    // (the Steam button on the black screen: the XMB over it, and again for the loading screen; the game still comes)
    const peek = (on: boolean) => {
      peeked = on;
      playSound(on ? "options" : "back");
      screen.peek(on);
      if (!on) tryFinish(); // (its window came meanwhile: to it now)
    };
    let pressedAt = 0;
    const press = () => {
      if (!splashOver || finished || Date.now() - pressedAt < SAME_PRESS_MS) return;
      pressedAt = Date.now();
      if (history.location?.pathname !== HOME) history.push(HOME);
      // (Steam done with its steps: on to the XMB over the game there and then, so it's the one XMB till the game's in)
      if (held && forWindow && !starting && getSettings().inGame) {
        playSound("options");
        screen.handOver();
        finish(true);
        openOver(g.appid);
      } else peek(!peeked);
    };
    unpress = takeLaunchPress(press);
    // (with the page held, Steam doesn't pass the press on to Big Picture: only its system key is told of, seen on device
    // 2026-12; on the app running page it's Big Picture's again, and taken there)
    on(() =>
      SteamClient.System.UI.RegisterForSystemKeyEvents((e: any) => {
        if (e?.eKey === STEAM_KEY && history.location?.pathname !== APP_RUNNING) press();
      }),
    );
    backToLoading = () => {
      if (!peeked) return false;
      peek(false);
      return true;
    };
    screen.dark(splash);
    musicRelease(LAUNCH_SPARKS_MS);
    const gameboot = getSettings().startupStyle === "gameboot";
    if (splash && gameboot) playGamebootSound(); // (with its picture)
    else if (splash) timers.push(setTimeout(playStartupChime, SPLASH_CHIME_MS));
    timers.push(
      setTimeout(() => {
        splashOver = true;
        tryFinish();
        if (!finished) screen.waiting();
      }, splash ? (gameboot ? GAMEBOOT_MS : SPLASH_MS) : LAUNCH_SPARKS_MS),
    );
  };
  const unpatch = holdPages(history, (path, go) => {
    if (splashOver) {
      // (gone there from Steam's menu while it's black: let through)
      if (path === APP_RUNNING) {
        if (peeked) {
          held = go; // (not over the XMB)
          return true;
        }
        held = null;
        finish(true);
      }
      return false;
    }
    if (path.startsWith(APP_PAGE)) {
      if (asking) {
        finish(false); // (it's putting its question up there)
        return false;
      }
      if (noticeDue) void showNotices();
      return true;
    }
    if (path !== APP_RUNNING) {
      // (gone to another page, a web page an install script opens say: the XMB's off screen, so the launch is Steam's)
      if (!showing && path !== HOME) finish(false);
      return false;
    }
    held = go;
    show();
    return true;
  });
  // The game's notices shown by the XMB, and Steam told to go on once they're read (as its own do); one that isn't known
  // here is left to Steam, on the game's page.
  const showNotices = async () => {
    noticeDue = false;
    const id = action;
    const notices = await noticesFor(g.appid);
    if (finished) return;
    if (!notices || id === undefined) {
      finish(false);
      history.push(APP_PAGE + g.appid);
      return;
    }
    const goOn = (never = false) => {
      if (closeSteamNotices(g.appid, never)) return;
      try {
        SteamClient.Apps.ContinueGameAction(id, NOTICES);
        (globalThis as any).SteamUIStore?.SetRunningApp?.(g.appid);
      } catch {
        finish(false);
      }
    };
    if (!notices.length) return goOn();
    screen.notice({
      notices,
      accept: (never) => {
        if (finished) return;
        noticesRead(notices, g.appid, never);
        goOn(never);
      },
      refuse: () => abort(),
    });
  };
  const finish = (shown: boolean) => {
    if (finished) return;
    finished = true;
    clearTimeout(giveUp);
    notAsking();
    steps.stop();
    clearInterval(watch);
    timers.forEach(clearTimeout);
    for (const h of handles) {
      try {
        h?.unregister?.();
      } catch {
        /* gone */
      }
    }
    unpatch();
    unpress();
    backToLoading = null;
    muteSteamSounds(false);
    if (!showing) musicRelease();
    // (given up with its question unanswered: nothing else would ever answer it)
    if (otherHeld && action !== undefined) {
      otherHeld = false;
      try {
        SteamClient.Apps.CancelGameAction(action);
      } catch {
        /* past that */
      }
    }
    if (shown && forWindow && isRunning(g)) coverTillGame(g.appid); // (before the page is let go)
    const go = held;
    held = null;
    go?.();
    if (shown && others.length && isRunning(g)) resumeGame(g);
    if (shown) setTimeout(() => screen.done(), RESET_MS);
    else screen.done();
  };

  // Ready once its window is in front of Big Picture (outside Game Mode, where it comes in front by itself); and if Steam
  // got to its game page anyway, back from it.
  let back = 0;
  let unseen = 0; // since when it's had a window that Steam hasn't gone to
  const watch = setInterval(() => {
    if (noticeDue && noticeWaiting()) void showNotices();
    // (an install script's installer, the EA app's say: it waits to be answered behind the XMB, Steam still at its steps
    // and not putting it in front, seen on device 2026-12)
    if (inGamescope() && listed && !showing && !held && !asking && !noticeDue) {
      unseen ||= Date.now();
      if (Date.now() - unseen > UNSEEN_MS) {
        finish(true);
        if (!others.length) resumeGame(g); // (with another running, finish does this itself)
        return;
      }
    } else unseen = 0;
    const app = focusedApp();
    if ((app && app !== STEAM_APPID && !others.includes(app)) || up()) show();
    if (splashOver) {
      if (!isRunning(g)) {
        held = null; // (closed before it was ever in: not to its page)
        finish(false);
      } else tryFinish();
      return;
    }
    const path: string | undefined = history.location?.pathname;
    if (path?.startsWith(APP_PAGE) && Date.now() - back > 3 * WATCH_MS) {
      back = Date.now();
      try {
        history.goBack();
      } catch {
        /* stays */
      }
    }
  }, WATCH_MS);
  const on = (register: () => any) => {
    try {
      const h = register();
      if (h) handles.push(h);
    } catch {
      /* not there */
    }
  };
  // (Steam may be a good while at it, installing what the game needs: it isn't given up on till it's done, or has long said nothing)
  on(() =>
    SteamClient.Apps.RegisterForGameActionStart((id: number, game: string) => {
      if (String(game) !== String(g.gameid)) return;
      action = id;
      starting = true;
      waitForGame(SILENT_MS);
    }),
  );
  on(() =>
    SteamClient.Apps.RegisterForGameActionEnd((id: number) => {
      if (id !== action || finished) return;
      starting = false;
      waitForGame();
    }),
  );
  on(() =>
    SteamClient.Apps.RegisterForGameActionTaskChange((id: number, game: string, _action: string, task: string, details: string) => {
      if (id !== action && String(game) !== String(g.gameid)) return;
      if (starting && !finished) waitForGame(SILENT_MS);
      if (asking && task !== asking.request) notAsking(); // (gone on: it answered that itself)
      if (id === action) holdOtherSession(id, wanted); // (before it asks)
      steps.step(id, task, details ?? "");
    }),
  );
  // (or a while after it's running, if it's never seen to be ready)
  on(() =>
    SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => {
      if (n?.bRunning) timers.push(setTimeout(show, RUNNING_HOLD_MS));
    }),
  );
  on(() =>
    SteamClient.System.UI.RegisterForFocusChangeEvents((e: any) => {
      listed = !!e?.rgFocusable?.some((w: any) => w?.appid && w.appid !== STEAM_APPID && !others.includes(w.appid));
      if (splashOver) tryFinish();
    }),
  );
  // Steam has something to ask or tell (a launch option, a cloud conflict, an error): it has to be seen.
  on(() =>
    SteamClient.Apps.RegisterForGameActionUserRequest((id: number, game: string, _action: string, request: string, details?: string) => {
      if (id !== action && game && String(game) !== String(g.gameid)) return; // (another game's)
      if (request === OTHER_SESSION && id === action && !finished && holdOtherSession(id, wanted)) {
        notAsking();
        otherHeld = true;
        screen.question({
          text: otherSessionText(g.name, details ?? ""),
          accept: () => {
            if (finished || !otherHeld) return;
            otherHeld = false;
            try {
              endOtherSession(id, g.appid);
            } catch {
              finish(false);
            }
          },
          refuse: () => abort(),
        });
        return;
      }
      noticeDue = request === NOTICES;
      if (noticeDue) action = id;
      if (ASKS.has(request) && !finished) {
        notAsking();
        asking = { request, timer: setTimeout(() => finish(false), ASK_MS) };
      }
    }),
  );
  on(() => SteamClient.Apps.RegisterForGameActionShowError(() => finish(false)));
  const abort = () => {
    if ((showing && !splashOver) || finished) return;
    held = null; // (not to the game's page)
    otherHeld = false; // (cancelled below)
    if (splashOver) homeArrives(g.appid); // (on the black screen: it closes into black, and the XMB comes back)
    finish(false);
    abortLaunch(g, action);
  };
  waitForGame();
  if (!runLaunch(g, start)) finish(false);
  return abort;
}

const LATE_START_MS = 1500;
const ABORT_MS = 15000; // a launch given up: its game stopped if it still comes up, for this long
const aborts = new Map<number, () => void>(); // those being watched for, by app id: what stops it

/** Gives up a launch: Steam's own steps before the game, and the game itself, now or if it's already on its way. */
function abortLaunch(g: Game, action?: number) {
  try {
    if (action !== undefined) SteamClient.Apps.CancelGameAction(action);
    else SteamClient.Apps.CancelLaunch(g.gameid);
  } catch {
    /* past that */
  }
  dropSteamNotices();
  aborts.get(g.appid)?.();
  const since = Date.now();
  const until = Date.now() + ABORT_MS;
  let asked = false;
  const look = () => {
    if (isRunning(g) && !asked) {
      asked = true;
      try {
        SteamClient.Apps.TerminateApp(String(g.gameid), false);
      } catch (e) {
        console.warn("[DeckyXMB] launch not stopped", e);
      }
    }
    if (asked || Date.now() > until) stop();
  };
  const id = setInterval(look, WATCH_MS);
  // Started again since, from one of Steam's own pages say: wanted after all. (One given up before Steam told of it: it
  // can still tell of it a moment after.)
  let restarts: { unregister?: () => void } | undefined;
  try {
    restarts = SteamClient.Apps.RegisterForGameActionStart((started: number, game: string) => {
      if (String(game) !== String(g.gameid) || started === action) return;
      if (action === undefined && Date.now() - since < LATE_START_MS) {
        action = started;
        SteamClient.Apps.CancelGameAction(started);
      } else stop();
    });
  } catch {
    /* not told */
  }
  const stop = () => {
    clearInterval(id);
    restarts?.unregister?.();
    if (aborts.get(g.appid) === stop) aborts.delete(g.appid);
  };
  aborts.set(g.appid, stop);
  look();
}

/**
 * Holds Big Picture's page changes: `hold` is asked about each (with what makes it), and returns true to keep it back.
 * Returns what puts them back.
 */
function holdPages(history: any, hold: (path: string, go: () => void) => boolean): () => void {
  const saved = (["push", "replace"] as const).map((m) => ({ m, own: Object.prototype.hasOwnProperty.call(history, m), fn: history[m] }));
  for (const { m, fn } of saved) {
    history[m] = function (to: any, ...rest: unknown[]) {
      const go = () => fn.call(history, to, ...rest);
      const path = typeof to === "string" ? to.split(/[?#]/)[0] : to?.pathname;
      if (typeof path === "string" && hold(path, go)) return;
      return go();
    };
  }
  return () => {
    for (const { m, own, fn } of saved) {
      if (own) history[m] = fn;
      else delete history[m];
    }
  };
}
