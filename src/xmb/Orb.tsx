// The PS3's spinning orb, on what's playing or running: two thin trails of light, each an arc round the same sphere on
// its own leaning ring, going round once a second. Measured from a 720p capture of a PS3 (30 frames to the second).
import { useEffect, useRef } from "react";

const PX = 20; // the square it's measured in
const SIZE = 16; // shown, in the XMB's pixels
const R = 6.18, CX = 9.66, CY = 10.01, WIDTH = 0.56, BRIGHT = 1, FADE = 0.65;
const TRAILS = [
  // the ring's lean (two angles), where the head starts, how long it is (radians), how much the tail thins
  { th: 1.912, ph: 1.238, at: 0.646, len: 4.32, thin: 0.24 },
  { th: -0.104, ph: 1.476, at: 3.892, len: 3.42, thin: 0.28 },
];
const FRAMES = 30;

/** One frame, `N` screen pixels square: drawn at the very size it's shown, so nothing is shrunk and blurred. */
function draw(doc: Document, t: number, N: number) {
  const scale = N / PX;
  const light = new Float32Array(N * N);
  const one = new Float32Array(N * N);
  for (const { th, ph, at, len, thin } of TRAILS) {
    one.fill(0);
    const n = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    const u = [-Math.sin(ph), Math.cos(ph), 0];
    const q = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2]];
    const head = at + t * 2 * Math.PI;
    const steps = Math.round(len * R * scale * 2.2);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps; // head to tail
      const a = head - f * len;
      const x = (CX + R * (Math.cos(a) * u[0] + Math.sin(a) * q[0])) * scale;
      const y = (CY + R * (Math.cos(a) * u[1] + Math.sin(a) * q[1])) * scale;
      const bright = BRIGHT * Math.pow(1 - f, FADE);
      const w = Math.max(0.25, WIDTH * (1 - thin * f)) * scale;
      const reach = Math.ceil(2.5 * w);
      for (let py = Math.max(0, (y | 0) - reach); py <= Math.min(N - 1, (y | 0) + reach); py++)
        for (let px = Math.max(0, (x | 0) - reach); px <= Math.min(N - 1, (x | 0) + reach); px++) {
          const v = bright * Math.exp(-((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) / (2 * w * w));
          if (v > one[py * N + px]) one[py * N + px] = v;
        }
    }
    for (let k = 0; k < one.length; k++) light[k] += one[k];
  }
  const c = doc.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  for (let k = 0; k < light.length; k++) img.data.set([255, 255, 255, Math.min(1, light[k]) * 255], k * 4);
  g.putImageData(img, 0, 0);
  return c;
}

const sprites = new Map<number, HTMLCanvasElement[]>(); // by size in screen pixels, each frame drawn once

// One timer for all the orbs in a window, only while there are any (and a window out of sight gets no frames).
const windows = new Map<Window, Set<HTMLCanvasElement>>();
function spin(win: Window) {
  let shown = -1;
  let tick = 0;
  const step = (ms: number) => {
    const orbs = windows.get(win);
    if (!orbs?.size) return void windows.delete(win);
    const i = Math.floor((ms / 1000) * FRAMES) % FRAMES;
    if (i !== shown) {
      shown = i;
      const measure = tick++ % FRAMES === 0;
      for (const canvas of orbs) {
        if (measure || !canvas.dataset.px) {
          const px = Math.round(canvas.getBoundingClientRect().width * (win.devicePixelRatio || 1));
          if (px && px !== canvas.width) canvas.width = canvas.height = px;
          if (px) canvas.dataset.px = String(px);
        }
        const N = canvas.width;
        const set = sprites.get(N) ?? [];
        sprites.set(N, set);
        set[i] ??= draw(canvas.ownerDocument, i / FRAMES, N);
        const g = canvas.getContext("2d")!;
        g.clearRect(0, 0, N, N);
        g.drawImage(set[i], 0, 0);
      }
    }
    win.requestAnimationFrame(step);
  };
  win.requestAnimationFrame(step);
}

/** The orb, its centre at (`x`, `y`) in what it's put in. */
export function Orb({ x, y }: { x: number; y: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const win = canvas?.ownerDocument.defaultView;
    if (!canvas || !win) return;
    let orbs = windows.get(win);
    const idle = !orbs;
    if (!orbs) windows.set(win, (orbs = new Set()));
    orbs.add(canvas);
    if (idle) spin(win);
    return () => void orbs!.delete(canvas);
  }, []);
  return (
    <canvas
      ref={ref}
      className="xmb-anim"
      width={SIZE}
      height={SIZE}
      style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, transform: `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px)`, filter: "drop-shadow(0 0 1.5px rgba(255,255,255,.7))", pointerEvents: "none", zIndex: 2 }}
    />
  );
}

/** Where an icon's orb goes, from the icon's middle, as on the PS3: further up and left of a large one. */
export const orbAt = (width: number) => (width >= 80 ? { x: -82, y: -57 } : { x: -(width / 2 + 13), y: -(width / 2 - 6) });
