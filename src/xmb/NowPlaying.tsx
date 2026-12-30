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

const glyph = (d: string) => (
  <svg viewBox="0 0 24 24" width={22} height={22}>
    <path d={d} fill="currentColor" />
  </svg>
);
const PREVIOUS = "M5 5h2.5v14H5zM19 5v14L8.5 12z";
const NEXT = "M16.500 5H19v14h-2.5zM5 5l10.5 7L5 19z";
const PLAY = "M7 5l12 7-12 7z";
const PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";
const STOP = "M6 6h12v12H6z";
const REPEAT = "M7 6h10a4 4 0 0 1 4 4v3h-2.5v-3a1.500 1.500 0 0 0-1.5-1.5H7V11L2.500 7.200 7 3.500zM17 18H7a4 4 0 0 1-4-4v-3h2.500v3A1.500 1.500 0 0 0 7 15.500h10V13l4.500 3.800L17 20.500z";
const SHUFFLE = "M3 6h4l8 10h2v-3l5 4.200-5 4.200v-3h-3L6 8.500H3zM3 16h3l2.500-3 1.600 2L7 18.500H3zM17 3l5 4.200-5 4.200v-3h-2l-2 2.400-1.600-2L14 6h3z";
const SPEAKER = "M4 9h4l6-5v16l-6-5H4zM16.500 8a6 6 0 0 1 0 8z";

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
  const names = {
    previous: "Previous",
    next: "Next",
    pause: now.paused ? "Play" : "Pause",
    stop: "Stop",
    repeat: `Repeat: ${{ off: "Off", all: "All", one: "One" }[s.musicRepeat]}`,
    shuffle: `Shuffle: ${s.musicShuffle ? "On" : "Off"}`,
    volume: `Volume: ${s.musicVolume}  (▲ ▼)`,
  };
  const paths = { previous: PREVIOUS, next: NEXT, pause: now.paused ? PLAY : PAUSE, stop: STOP, repeat: REPEAT, shuffle: SHUFFLE, volume: SPEAKER };
  return (
    <div
      className="xmb-enter xmb-text"
      style={{ position: "absolute", left, top, width: 392, padding: "10px 12px", borderRadius: 6, background: "rgba(0,0,0,.82)", border: "1px solid rgba(255,255,255,.25)" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
        {glyph(now.paused ? PAUSE : PLAY)}
        {s.musicRepeat !== "off" && <span>{s.musicRepeat === "one" ? "REPEAT 1" : "REPEAT ALL"}</span>}
        {s.musicShuffle && <span>SHUFFLE</span>}
        <span style={{ marginLeft: "auto" }}>
          {time(at)} / {time(of)}
        </span>
      </div>
      <div style={{ height: 6, margin: "6px 0 10px", background: "rgba(255,255,255,.22)" }}>
        <div style={{ height: "100%", width: `${of ? Math.min(100, (at / of) * 100) : 0}%`, background: "#c3d94a" }} />
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {BUTTONS.map((b, i) => (
          <div
            key={b}
            className={i === sel ? "xmb-glow" : undefined}
            style={{
              flex: 1,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 4,
              border: i === sel ? "1px solid #fff" : "1px solid rgba(255,255,255,.25)",
              background: i === sel ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.08)",
              opacity: (b === "repeat" && s.musicRepeat !== "off") || (b === "shuffle" && s.musicShuffle) || i === sel ? 1 : 0.8,
            }}
          >
            {glyph(paths[b])}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 15, marginTop: 8, textAlign: "center" }}>{names[button]}</div>
    </div>
  );
}
