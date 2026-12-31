// Pieces shared by the XMB home and the trophy page.
import { footerClasses } from "@decky/ui";
import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { GlyphButton, glyphSrc } from "../glyphs";
import { useSettings } from "../settings";

/** Stop a gamepad event from reaching Steam's own handlers. */
export function consume(e: any) {
  e?.preventDefault?.();
  e?.stopPropagation?.();
}

type Handler = (e: any) => void;

/**
 * Gamepad handlers as stable functions that always call the latest render's
 * version: Steam's Focusable can keep handlers from an earlier render (seen on
 * device in Spindeck), so the props must never change identity.
 */
export function useGamepadHandlers<K extends string>(handlers: Record<K, Handler>): Record<K, Handler> {
  const latest = useRef(handlers);
  latest.current = handlers;
  return useMemo(() => {
    const out = {} as Record<K, Handler>;
    for (const k of Object.keys(handlers) as K[]) out[k] = (e) => latest.current[k]?.(e);
    return out;
  }, []);
}

// Design stage: the Deck's 1280×800, scaled to fit whatever we're given.
export const STAGE_W = 1280;
export const STAGE_H = 800;

// Pictures fetched and decoded ahead of being shown (a list's, either side of the selection): a row sliding on then has
// its picture ready, rather than drawn (or its missing first choice tried) as it moves, which held its move up on the
// Deck. Which of a picture's candidates loads is kept, so it's gone to straight away; the latest few are kept decoded.
// (kept across restarts for the pictures whose first choice doesn't load: by that choice, so the key stays short)
const PICKED_KEY = "DeckyXMB.pictures";
const PICKED_MAX = 600;
const picked = new Map<string, number>(); // candidates (joined) → the first that loads (its length: none does)
const pickedBefore: Record<string, number> = (() => {
  try {
    return JSON.parse(localStorage.getItem(PICKED_KEY) ?? "{}");
  } catch {
    return {};
  }
})();
let savingPicked: ReturnType<typeof setTimeout> | undefined;
function pick(srcs: string[], i: number) {
  const key = srcs.join("|");
  if (picked.get(key) === i) return;
  picked.set(key, i);
  // (none loading isn't kept past this session: it may be only that it couldn't be fetched)
  if (i >= srcs.length || (pickedBefore[srcs[0]] ?? 0) === i) return;
  if (i) pickedBefore[srcs[0]] = i;
  else delete pickedBefore[srcs[0]];
  clearTimeout(savingPicked);
  savingPicked = setTimeout(() => {
    try {
      const all = Object.entries(pickedBefore);
      localStorage.setItem(PICKED_KEY, JSON.stringify(Object.fromEntries(all.slice(-PICKED_MAX))));
    } catch {
      /* not kept */
    }
  }, 2000);
}
/** Which of a picture's candidates loads, as far as it's known (this session, or before). */
const pickedFor = (srcs: string[]) => {
  const i = picked.get(srcs.join("|")) ?? pickedBefore[srcs[0]];
  return i !== undefined && i <= srcs.length ? i : undefined; // (srcs.length: none loads)
};
const pending = new Set<string>();
const held: HTMLImageElement[] = [];
const HELD = 80;

/** Fetches and decodes the first of a picture's candidates that loads, ahead of its being shown. */
export function preloadImage(srcs: string[] | undefined) {
  if (!srcs?.length) return;
  const key = srcs.join("|");
  if (pickedFor(srcs) !== undefined || pending.has(key)) return;
  pending.add(key);
  const next = (i: number) => {
    if (i >= srcs.length) {
      pending.delete(key);
      pick(srcs, i);
      return;
    }
    const img = new Image();
    img.src = srcs[i];
    img.decode().then(
      () => {
        pending.delete(key);
        pick(srcs, i);
        held.push(img);
        if (held.length > HELD) held.shift();
      },
      () => next(i + 1),
    );
  };
  next(0);
}

/** <img> that walks through candidate URLs until one loads. */
export function FallbackImg({ srcs, style, fallback, onLoad }: { srcs: string[]; style?: CSSProperties; fallback?: any; onLoad?: () => void }) {
  const key = srcs.join("|");
  const [i, setI] = useState(() => pickedFor(srcs) ?? 0);
  useEffect(() => setI(pickedFor(srcs) ?? 0), [key]);
  if (i >= srcs.length) return fallback ?? null;
  return (
    <img
      src={srcs[i]}
      style={style}
      onError={() => setI(i + 1)}
      onLoad={() => {
        pick(srcs, i);
        onLoad?.();
      }}
      draggable={false}
    />
  );
}

// Logos can be huge (a custom one 3741×1040: 15 MB decoded) yet are never drawn bigger than the selected game's box, and
// drawing them scaled down as rows slid froze a held scroll on the device, as did a drop-shadow filter on every row (an
// offscreen pass each, every frame). So each is made once at the size it's drawn, its shadow drawn in, off the main
// thread: the newest asked for first (the rows just reached), a couple at a time.
const LOGO_W = 640; // (the selected game's box, 214×100, on a 4K screen: 3 pixels to each)
const LOGO_H = 300;
const LOGO_PAD = 12; // (room for its shadow: 0 2px 4px at the selected size)
const logos = new Map<string, string | null>(); // candidates (joined) → the made logo (null: none loads)
const LOGOS_KEPT = 150; // (the last ones wanted: more than are near the selection at once, by far; the rest are made again)
const making = new Map<string, Promise<string | null>>();
const queue: (() => Promise<void>)[] = [];
let working = 0;
function work() {
  while (working < 2 && queue.length) {
    working++;
    queue.pop()!().finally(() => (working--, work()));
  }
}

async function shrinkLogo(src: string): Promise<string> {
  // (a server that won't let it be read, as Steam's CDN for a missing picture: shown as it is, if it loads at all)
  const r = await fetch(src).catch(() => null);
  if (!r) return new Promise((ok, fail) => Object.assign(new Image(), { onload: () => ok(src), onerror: fail, src }));
  if (!r.ok) throw new Error(String(r.status));
  const bmp = await createImageBitmap(await r.blob());
  const k = Math.min((LOGO_W - 2 * LOGO_PAD) / bmp.width, (LOGO_H - 2 * LOGO_PAD) / bmp.height);
  const [w, h] = [Math.round(bmp.width * k), Math.round(bmp.height * k)];
  const c = new OffscreenCanvas(w + 2 * LOGO_PAD, h + 2 * LOGO_PAD);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.shadowColor = "rgba(0,0,0,.4)";
  g.shadowOffsetY = 6;
  g.shadowBlur = 12;
  g.drawImage(bmp, LOGO_PAD, LOGO_PAD, w, h);
  bmp.close();
  return URL.createObjectURL(await c.convertToBlob());
}

/** Keeps a made logo as the last wanted, letting go of the one wanted longest ago (a picture still showing it keeps it). */
function keepLogo(key: string, url: string | null) {
  logos.delete(key);
  logos.set(key, url);
  if (logos.size <= LOGOS_KEPT) return;
  const [oldest, old] = logos.entries().next().value as [string, string | null];
  logos.delete(oldest);
  if (old?.startsWith("blob:")) URL.revokeObjectURL(old);
}

/** A game's logo made small, from the first of its candidates that loads (null: none does). */
export function makeLogo(srcs: string[]): Promise<string | null> {
  const key = srcs.join("|");
  if (logos.has(key)) {
    const url = logos.get(key)!;
    keepLogo(key, url);
    return Promise.resolve(url);
  }
  let made = making.get(key);
  if (!made) {
    made = new Promise((done) =>
      queue.push(async () => {
        let url: string | null = null;
        let i = pickedFor(srcs) ?? 0;
        for (; i < srcs.length && !url; i++) url = await shrinkLogo(srcs[i]).catch(() => null);
        pick(srcs, url ? i - 1 : srcs.length);
        if (url) {
          const img = new Image(); // (kept decoded, as preloadImage's)
          img.src = url;
          await img.decode().catch(() => {});
          held.push(img);
          if (held.length > HELD) held.shift();
        }
        keepLogo(key, url);
        making.delete(key);
        done(url);
      }),
    );
    making.set(key, made);
    work();
  }
  return made;
}

/** A game's logo (see makeLogo), its shadow drawn in. */
export function LogoImg({ srcs, style, fallback }: { srcs: string[]; style?: CSSProperties; fallback?: any }) {
  const key = srcs.join("|");
  const [url, setUrl] = useState(() => logos.get(key));
  useEffect(() => {
    let live = true;
    setUrl(logos.get(key));
    if (!logos.has(key)) makeLogo(srcs).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [key]);
  if (url === null) return fallback ?? null;
  return url ? <img src={url} style={{ objectFit: "contain", ...style }} draggable={false} /> : null;
}

export function useStageScale(ref: { current: HTMLDivElement | null }) {
  const [box, setBox] = useState({ w: STAGE_W, h: STAGE_H });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const win: any = el.ownerDocument.defaultView ?? window;
    const measure = () => setBox({ w: el.clientWidth || STAGE_W, h: el.clientHeight || STAGE_H });
    measure();
    const RO = win.ResizeObserver;
    const ro = RO ? new RO(measure) : null;
    ro?.observe(el);
    win.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      win.removeEventListener("resize", measure);
    };
  }, []);
  return { ...box, scale: Math.min(box.w / STAGE_W, box.h / STAGE_H) };
}

/** Whether an element is on show: its page displayed (not behind another of Steam's), and Steam's window not hidden (a game in front). */
export const onScreen = (el: HTMLElement | null | undefined) => !!el && el.offsetParent !== null && !el.ownerDocument.hidden;

/**
 * The time, every so often, while `on` (an element) is on screen: nothing is re-rendered for it while it's hidden (Steam
 * keeps the home mounted behind a game), and it's brought up to date as Steam's window is shown again.
 */
export function useNow(everyMs: number, on: { current: HTMLElement | null }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => onScreen(on.current) && setNow(new Date());
    const id = setInterval(tick, everyMs);
    const doc = on.current?.ownerDocument ?? document;
    doc.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      doc.removeEventListener("visibilitychange", tick);
    };
  }, [everyMs]);
  return now;
}

/**
 * The 1280×800 stage, centred and scaled inside its container. On screens wider
 * than 16:10 there's spare room beside it: --xmb-edge is that width (in stage px),
 * so things anchored to the screen's right edge (clock bar, side panels) can reach it.
 */
export function Stage({ box, children }: { box: { w: number; h: number; scale: number }; children: any }) {
  const edge = Math.max(0, (box.w / box.scale - STAGE_W) / 2);
  return (
    <div
      style={{
        ["--xmb-edge" as any]: `${edge}px`,
        position: "absolute",
        left: (box.w - STAGE_W * box.scale) / 2,
        top: (box.h - STAGE_H * box.scale) / 2,
        width: STAGE_W,
        height: STAGE_H,
        transform: `scale(${box.scale})`,
        transformOrigin: "0 0",
      }}
    >
      {children}
    </div>
  );
}

export const FONT = '"Rodin", "Motiva Sans", "Segoe UI", Arial, sans-serif';

// The dark shadow under all text: tight below it and a wider soft one round it, so it reads over busy, bright themes.
export const TEXT_SHADOW = "0 1px 3px rgba(0,0,0,.85), 0 0 10px rgba(0,0,0,.6)";

/**
 * The same ease-in-out, holding still between `n` points: for animations that never stop. Moving on every screen refresh,
 * one kept Steam redrawing all the time (about half a CPU core on the Deck, over a game too); at 30 a second it's about
 * half that and looks the same.
 */
const stepped = (n: number) => {
  const curve = (s: number, a: number, b: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3; // (a Bézier's x or y)
  const ease = (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) curve((lo + hi) / 2, 0.42, 0.58) < x ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
    return curve(lo, 0, 1);
  };
  const at = (i: number) => `${((i / n) * 100).toFixed(2)}%`;
  return `linear(0, ${Array.from({ length: n }, (_, i) => `${ease((i + 0.5) / n).toFixed(3)} ${at(i)} ${at(i + 1)}`).join(", ")}, 1)`;
};
/** For half of a 1.6s pulse: 24 points, 30 a second. */
export const PULSE_EASE = stepped(24);

// Text cut off at its box's edge, its dark shadow let past that edge: cut at the edge itself, the shadow ends flat where the
// text starts. (overflow "clip" for "hidden": only that takes a margin.)
export const CLIP = { overflow: "clip", overflowClipMargin: 16, minWidth: 0, minHeight: 0 } as const; // (the least sizes: shrunk in a row as "hidden" was)

// The selected item's text flashes: a white glow round it swelling to bright and back, about every 1.6s.
export const BASE_CSS = `
@keyframes xmbTvRise { from { opacity: 0; transform: translateY(26px); } }
.xmb-tv-rise { animation: xmbTvRise .8s ease backwards; }
@keyframes xmbTvDown { 0%, 100% { transform: none; opacity: .55; } 50% { transform: translateY(7px); opacity: 1; } }
@keyframes xmbTvUp { 0%, 100% { transform: none; opacity: .55; } 50% { transform: translateY(-7px); opacity: 1; } }
.xmb-tv-more-down { animation: xmbTvDown 1.2s ease-in-out infinite; }
.xmb-tv-more-up { animation: xmbTvUp 1.2s ease-in-out infinite; }
.xmb-text { text-shadow: 0 0 6px rgba(255,255,255,.35), ${TEXT_SHADOW}; }
.xmb-glow { filter: drop-shadow(0 0 6px rgba(255,255,255,.75)); }
@keyframes xmbPulse {
  0%,100% { text-shadow: 0 0 6px rgba(255,255,255,.5), ${TEXT_SHADOW}; }
  50% { text-shadow: 0 0 3px #fff, 0 0 8px #fff, 0 0 14px rgba(255,255,255,.75), ${TEXT_SHADOW}; }
}
.xmb-pulse { animation: xmbPulse 1.6s ${PULSE_EASE} infinite; }
@keyframes xmbFade { from { opacity: 0; } }
.xmb-enter { animation: xmbFade 220ms ease-out; }
.xmb-wait { animation: xmbFade 250ms ease-out 150ms both; }
`;

const MARQUEE_PX_PER_S = 60; // how fast it scrolls
const MARQUEE_MIN_S = 1.2; // (a short way, no quicker than this)
const MARQUEE_START_S = 0.15; // before it first moves
const MARQUEE_HOLD_S = 2; // held at either end
const WRAP_HOLD_S = 1; // a description: held at its start, and at its end
const GLOW_ROOM = 16; // room above and below the text for the selected one's glow (xmbPulse), which the clipping would cut square

/**
 * Text cut off with an ellipsis; while it's selected, if it doesn't fit, it scrolls left to show the rest, holds there,
 * scrolls back and holds, over and over. (Measured once the selection has settled: the text may grow as it's selected.)
 * The holds are a set time whatever the length, so the animation is built for each (on the GPU: a transform).
 * Selected text that fits isn't clipped at all, so its glow spreads round it freely.
 * `wrap` (a description): it goes one way instead, the start going out of sight until the end shows, holds, jumps back
 * to the start, holds and goes again.
 */
export function Marquee({ text, on, wrap, className, style }: { text: string; on: boolean; wrap?: boolean; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const span = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState<number | null>(null); // how far it overflows; null until measured
  useEffect(() => {
    if (!on) return setOver(null);
    let ro: ResizeObserver | undefined;
    const measure = () => {
      const el = ref.current;
      setOver(el ? Math.max(0, el.scrollWidth - el.clientWidth) : 0);
    };
    const t = setTimeout(() => {
      measure();
      // (again if its room changes: docked to another shape of screen, say)
      const RO = (ref.current?.ownerDocument.defaultView as any)?.ResizeObserver;
      if (wrap && RO && ref.current) (ro = new RO(measure) as ResizeObserver).observe(ref.current);
    }, 250);
    return () => {
      clearTimeout(t);
      ro?.disconnect();
    };
  }, [on, text, style?.maxWidth]);
  useEffect(() => {
    if (!over || !span.current?.animate) return;
    if (wrap) {
      const move = Math.max(MARQUEE_MIN_S, over / MARQUEE_PX_PER_S);
      const total = 2 * WRAP_HOLD_S + move;
      const end = `translateX(${-over}px)`;
      const anim = span.current.animate(
        [
          { offset: 0, transform: "translateX(0)" },
          { offset: WRAP_HOLD_S / total, transform: "translateX(0)" },
          { offset: (WRAP_HOLD_S + move) / total, transform: end },
          { offset: 1, transform: end },
        ],
        { duration: total * 1000, iterations: Infinity },
      );
      return () => anim.cancel();
    }
    const move = Math.max(MARQUEE_MIN_S, over / MARQUEE_PX_PER_S);
    const total = MARQUEE_START_S + 2 * (move + MARQUEE_HOLD_S);
    const at = (s: number) => s / total; // (a time in the loop, as the fraction of it the keyframes take)
    const home = "translateX(0)";
    const end = `translateX(${-over}px)`;
    const ease = "ease-in-out";
    const anim = span.current.animate(
      [
        { offset: 0, transform: home },
        { offset: at(MARQUEE_START_S), transform: home, easing: ease },
        { offset: at(MARQUEE_START_S + move), transform: end },
        { offset: at(MARQUEE_START_S + move + MARQUEE_HOLD_S), transform: end, easing: ease },
        { offset: at(MARQUEE_START_S + 2 * move + MARQUEE_HOLD_S), transform: home },
        { offset: 1, transform: home },
      ],
      { duration: total * 1000, iterations: Infinity },
    );
    return () => anim.cancel();
  }, [over]);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        // (scrolling, it's cut at the box as ever: the text mustn't show past it)
        ...(on && over === 0 ? { overflow: "visible" } : over ? { overflow: "hidden" } : CLIP),
        minWidth: 0,
        whiteSpace: wrap ? "pre" : "nowrap",
        textOverflow: over || (wrap && on) ? "clip" : "ellipsis",
        padding: `${GLOW_ROOM}px 0`,
        margin: `-${GLOW_ROOM}px 0`,
      }}
    >
      {over ? (
        <span ref={span} className="xmb-marquee">
          {text}
        </span>
      ) : (
        text
      )}
    </div>
  );
}

/** A button's symbol in a hint ("○ Back"), from the chosen Controller Symbols (DualShock 2 by default). */
export function Glyph({ b, size = 24 }: { b: GlyphButton; size?: number }) {
  useSettings();
  return <img src={glyphSrc(b)} draggable={false} style={{ width: size, height: size, objectFit: "contain", verticalAlign: "middle", flex: "none" }} />;
}

/** A button hint: its symbol, then what it does. */
export const Hint = ({ b, children }: { b: GlyphButton; children: any }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
    <Glyph b={b} />
    {children}
  </span>
);

let footersHidden = 0;

/**
 * Hide the footer bar of the frame `el` is in (the nearest ancestor with one); returns what puts it back.
 * (The XMB's home and the trophy page.) Steam can add the footer after the page has mounted (at boot) or re-create the frame, so it's looked for again
 * each second until (and while) it's hidden.
 */
export function hideHeader(el: HTMLElement | null) {
  // (the window the screen is in: a game's overlay has its own)
  const view = el?.ownerDocument.defaultView;
  const store = (globalThis as any).SteamUIStore?.WindowStore;
  const header = ([...(store?.SteamUIWindows ?? [])].find((w: any) => w.BrowserWindow === view) ?? store?.GamepadUIMainWindowInstance)?.HeaderStore;
  if (!header?.IncrementHideHeader) return;
  header.IncrementHideHeader();
  return () => void header.DecrementHideHeader?.();
}

export function hideFooter(el: HTMLElement | null) {
  const footer = footerClasses?.BasicFooter;
  if (!el || !footer) return;
  const doc = el.ownerDocument;
  const mark = `data-xmb-nofooter-${++footersHidden}`;
  const style = doc.createElement("style");
  style.textContent = `[${mark}] > .${footer} { display: none !important; }`;
  doc.head.appendChild(style);
  let frame: HTMLElement | null = null;
  const find = () => {
    if (frame?.isConnected && frame.hasAttribute(mark) && frame.contains(el)) return;
    frame?.removeAttribute(mark);
    frame = el.parentElement;
    while (frame && ![...frame.children].some((c) => c.classList.contains(footer))) frame = frame.parentElement;
    frame?.setAttribute(mark, "");
  };
  find();
  const timer = setInterval(find, 1000);
  // (over a game Steam's bar can come after the XMB: found as it's added, before it's drawn)
  const Observer = doc.defaultView?.MutationObserver;
  const added = Observer && new Observer(find);
  added?.observe(doc.body, { childList: true, subtree: true });
  return () => {
    clearInterval(timer);
    added?.disconnect();
    frame?.removeAttribute(mark);
    style.remove();
  };
}

export const IN_GAME_DIM = "rgba(8,8,9,.8)"; // over the game, behind the XMB
