// The status bar's battery, past the clock: Steam's own header icon (its outline, level, bolt and tick), drawn in white,
// from Steam's power store as its header reads it.
import { useEffect, useRef, useState } from "react";
import { useSettings } from "../settings";
import { onScreen } from "./common";

const REFRESH_MS = 2000; // (so the bolt comes soon after the charger's plugged in)
const BOLT = "M16 20L21 11V16H26L21 25V20H16Z";
const TICK = "M23.591 13.3334L18.3713 18.8147L16.0198 16.355L14.1665 18.2756L18.3713 22.6667L25.4443 15.254L23.591 13.3334Z";

interface Power {
  level: number; // 0 to 100
  plugged: boolean;
  full: boolean;
}

/** Null without a battery (or if Steam doesn't say). */
function power(): Power | null {
  const s = (globalThis as any).SystemPowerStore?.batteryState;
  if (!s?.bHasBattery || !Number.isFinite(s.flLevel)) return null;
  const full = s.eBatteryState === 3;
  // (short of full it stops at 99%, as Steam's)
  return { level: full ? 100 : Math.max(0, Math.min(99, Math.round(s.flLevel * 100))), plugged: s.eACState > 1, full };
}

export function BatteryStatus() {
  const [{ batteryPercent }] = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(power);
  useEffect(() => {
    const id = setInterval(() => {
      if (!onScreen(ref.current)) return;
      const next = power();
      setP((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, []);
  return (
    <div ref={ref} style={{ display: "flex", alignItems: "center", gap: 4, minWidth: 1, minHeight: 1 }}>
      {p && (
        <>
          <svg viewBox="0 6 42 24" width={28} height={16} style={{ display: "block" }}>
            <path fill="currentColor" fillRule="evenodd" d="M39 6H0V30H39V22H42V14H39V6ZM36 9H3V27H36V9Z" />
            <rect x="6" y="12" width={(27 * p.level) / 100} height="12" fill="currentColor" />
            {p.plugged && !p.full && <path d={BOLT} fill="currentColor" stroke="#222" strokeWidth="3" strokeLinejoin="round" style={{ paintOrder: "stroke" }} />}
            {p.plugged && p.full && <path d={TICK} fill="#222" />}
          </svg>
          {batteryPercent && <span style={{ fontSize: 14 }}>{p.level}%</span>}
        </>
      )}
    </div>
  );
}
