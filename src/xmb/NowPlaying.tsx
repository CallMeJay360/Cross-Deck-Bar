// What's playing, in the Music column: the PS3's broken ring, and (✕ on it) its small control panel.
import { GamepadButton } from "@decky/ui";
import { MutableRefObject, useEffect, useState } from "react";
import { getSettings } from "../settings";
import { changeVolume, cycleRepeat, nowPlaying, progress, skip, stopPlayer, togglePause, toggleShuffle, usePlayer } from "../player";
import { playSound } from "../sound";
import { MenuInput } from "./GameMenu";

export function NowPlayingRing({ size, paused }: { size: number; paused: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block" }}>
      {/* (two arcs, broken at the top and bottom) */}
      <path d="M39 8.9A24 24 0 0 1 39 55.1M25 55.1A24 24 0 0 1 25 8.9" fill="none" stroke="#fff" strokeWidth="5" />
      {paused ? <path d="M24 22h6v20h-6zM34 22h6v20h-6z" fill="#fff" /> : <path d="M25 20l20 12-20 12z" fill="#fff" />}
    </svg>
  );
}

// The PS3's glyphs, drawn in a 32 x 24 box.
const glyph = (child: any, size = 30) => (
  <svg viewBox="0 0 32 24" width={size} height={size * 0.75} fill="#fff" style={{ display: "block" }}>
    {child}
  </svg>
);
const path = (d: string) => <path d={d} />;
const PREVIOUS = path("M4 6h3v12H4zM7 12l10-6v12zM17 12l10-6v12z");
const NEXT = path("M25 6h3v12h-3zM25 12L15 18V6zM15 12L5 18V6z");
const PLAY = path("M9 4l17 8-17 8z");
const PAUSE = path("M9 5h5v14H9zM18 5h5v14h-5z");
const STOP = path("M9 5h14v14H9z");
// (a flat loop with an arrowhead at each end of its gap)
const REPEAT = (
  <>
    <path d="M12 7h12a5 5 0 0 1 0 10H12M20 17H8a5 5 0 0 1 0-10" fill="none" stroke="#fff" strokeWidth="2.4" />
    <path d="M15 3.5L8.500 7l6.500 3.500zM17 13.500l6.500 3.500-6.500 3.500z" />
  </>
);
const SHUFFLE = (
  <>
    <rect x="1" y="5.5" width="30" height="13" rx="6.5" />
    <text x="16" y="15.6" textAnchor="middle" fontSize="10.5" fontWeight="bold" fontFamily="Arial, sans-serif" fill="#111">
      SHUF
    </text>
  </>
);
const SPEAKER = (
  <>
    <path d="M5 9h5l7-5v16l-7-5H5z" />
    <path d="M20 8.500a5 5 0 0 1 0 7M23 6a9 9 0 0 1 0 12" fill="none" stroke="#fff" strokeWidth="2" />
  </>
);

const time = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(Math.floor(s) % 60).padStart(2, "0")}`;

const BUTTONS = ["previous", "next", "pause", "stop", "repeat", "shuffle", "volume"] as const;

export function NowPlayingPanel({ left, top, input, close }: { left: number; top: number; input: MutableRefObject<MenuInput | undefined>; close: () => void }) {
  usePlayer();
  const [sel, setSel] = useState(2);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(t);
  }, []);
  const now = nowPlaying();
  useEffect(() => void (!now && close()), [now]);

  const button = BUTTONS[sel];
  const move = (way: 1 | -1) => {
    const next = Math.max(0, Math.min(BUTTONS.length - 1, sel + way));
    if (next === sel) return;
    setSel(next);
    playSound("move");
  };
  const back = () => {
    playSound("back");
    close();
  };
  input.current = {
    dir: (e: any) => {
      e?.stopPropagation?.();
      const b = e.detail?.button;
      if (b === GamepadButton.DIR_LEFT) move(-1);
      else if (b === GamepadButton.DIR_RIGHT) move(1);
      else if (button === "volume" && (b === GamepadButton.DIR_UP || b === GamepadButton.DIR_DOWN)) {
        playSound("move");
        changeVolume(b === GamepadButton.DIR_UP ? 1 : -1);
      }
    },
    ok: () => {
      playSound(button === "stop" ? "back" : "move");
      if (button === "previous") skip(-1);
      else if (button === "next") skip(1);
      else if (button === "pause") togglePause();
      else if (button === "stop") {
        stopPlayer();
        close();
      } else if (button === "repeat") cycleRepeat();
      else if (button === "shuffle") toggleShuffle();
    },
    back,
    down: (e: any) => {
      const b = e.detail?.button;
      if (e.detail?.is_repeat || (b !== GamepadButton.BUMPER_LEFT && b !== GamepadButton.BUMPER_RIGHT)) return;
      playSound("move");
      skip(b === GamepadButton.BUMPER_RIGHT ? 1 : -1);
    },
  };

  if (!now) return null;
  const s = getSettings();
  const { at, of } = progress();
  const drawn = { previous: PREVIOUS, next: NEXT, pause: PAUSE, stop: STOP, repeat: REPEAT, shuffle: SHUFFLE, volume: SPEAKER };
  // (measured from the PS3's, at the Deck's size)
  return (
    <div
      className="xmb-enter xmb-text"
      style={{ position: "absolute", left, top, width: 520, height: 110, boxSizing: "border-box", borderRadius: 16, background: "rgba(8,8,8,.82)", border: "1px solid rgba(255,255,255,.16)", boxShadow: "inset 0 0 14px rgba(255,255,255,.1)" }}
    >
      <div style={{ position: "absolute", right: 18, top: 9, fontSize: 15 }}>
        {time(at)} / {time(of)}
      </div>
      <div style={{ position: "absolute", left: 24, top: 29, display: "flex", alignItems: "center", gap: 14 }}>
        {glyph(now.paused ? PAUSE : PLAY, 24)}
        {s.musicRepeat !== "off" && (
          <span style={{ display: "flex", alignItems: "center", gap: 2, fontSize: 13 }}>
            {glyph(REPEAT, 32)}
            {s.musicRepeat === "one" && "1"}
          </span>
        )}
        {s.musicShuffle && glyph(SHUFFLE, 32)}
      </div>
      <div style={{ position: "absolute", left: 172, right: 18, top: 32, height: 9, borderRadius: 5, overflow: "hidden", background: "linear-gradient(#444, #777)", border: "1px solid rgba(255,255,255,.45)" }}>
        <div style={{ height: "100%", width: `${of ? Math.min(100, (at / of) * 100) : 0}%`, background: "linear-gradient(#cbe35a, #8aad12 55%, #6d8c0a)" }} />
      </div>
      <div style={{ position: "absolute", left: 11, right: 11, top: 53, display: "flex", gap: 9 }}>
        {BUTTONS.map((b, i) => (
          <div
            key={b}
            className={i === sel ? "xmb-glow" : undefined}
            style={{
              flex: 1,
              height: 44,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 7,
              border: `2px solid ${i === sel ? "#fff" : "rgba(200,200,200,.5)"}`,
              background:
                i === sel
                  ? "linear-gradient(rgba(255,255,255,.55), rgba(255,255,255,.38) 49%, rgba(255,255,255,.2) 51%, rgba(255,255,255,.32))"
                  : "linear-gradient(rgba(255,255,255,.3), rgba(255,255,255,.16) 49%, rgba(0,0,0,.35) 51%, rgba(255,255,255,.08))",
            }}
          >
            {glyph(drawn[b])}
          </div>
        ))}
      </div>
      {button === "volume" && <div style={{ position: "absolute", right: 0, top: 114, fontSize: 15, whiteSpace: "nowrap" }}>Volume: {s.musicVolume}  (▲ ▼)</div>}
    </div>
  );
}
