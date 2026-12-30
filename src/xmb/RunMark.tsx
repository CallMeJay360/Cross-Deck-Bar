// By a running game's banner: the PS3's orb beside its top left, or a still pause sign on it while Pause Games has it frozen.
import { isPaused, runningIds, usePaused } from "../running";
import { PULSE_EASE } from "./common";
import { Orb } from "./Orb";

const CSS = `
.xmb-run { animation: xmbRun 1.6s ${PULSE_EASE} infinite; }
@keyframes xmbRun { 50% { transform: scale(1.4); opacity: .45; } }
`;

/** `scale`: what the banner is drawn at, undone so the mark is one size on all of them. `height`: how high it's shown. */
export function RunMark({ appid, scale, height }: { appid: number; scale: number; height: number }) {
  usePaused();
  if (!runningIds().includes(appid)) return null;
  const size = 16;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `scale(${1 / scale})`, zIndex: 1 }}>
      {isPaused(appid) ? (
        <div style={{ position: "absolute", left: -size / 2, top: -size / 2, width: size, height: size }}>
          <svg width={size} height={size} viewBox="0 0 16 16">
            <circle cx="8" cy="8" r="8" fill="#fff" />
            <path d="M6 4.500v7M10 4.500v7" stroke="#10233f" strokeWidth="2" />
          </svg>
        </div>
      ) : (
        <Orb x={-16} y={Math.min(9, height / 4)} />
      )}
    </div>
  );
}

/** The same blue mark, for anything else that's going on (Party Chat with a call on). */
export function LiveMark({ scale }: { scale: number }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `scale(${1 / scale})`, zIndex: 1 }}>
      <style>{CSS}</style>
      <div className="xmb-run" style={{ position: "absolute", left: -8, top: -8, width: 16, height: 16, boxSizing: "border-box", borderRadius: "50%", background: "#7fe3ff", border: "2px solid #fff", boxShadow: "0 0 8px #7fe3ff" }} />
    </div>
  );
}
