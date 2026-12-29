// The PS3's little labels under a game's title: the drive it's on, whether it can be streamed, and where it's from.
import { Game, isShortcut } from "../library";
import { useDrive } from "../storage";

const BADGE = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 76,
  height: 17,
  borderRadius: 3,
  background: "linear-gradient(rgba(210,210,220,.34), rgba(160,160,175,.22))",
  border: "1px solid rgba(255,255,255,.18)",
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: ".07em",
  color: "rgba(255,255,255,.85)",
} as const;

export function GameBadges({ game }: { game: Game }) {
  const drive = useDrive(game);
  return (
    <div style={{ display: "flex", gap: 9 }}>
      {drive && <span style={BADGE}>{drive}</span>}
      {game.streamable && (
        <span style={BADGE}>
          <svg width={17} height={12} viewBox="0 0 24 17" fill="currentColor" aria-label="Can be streamed">
            <path d="M6 17a6 6 0 0 1-.9-11.93A7.5 7.5 0 0 1 19.3 7.1 5 5 0 0 1 18.5 17z" />
          </svg>
        </span>
      )}
      <span style={BADGE}>{isShortcut(game) ? "NON-STEAM" : "STEAM"}</span>
    </div>
  );
}
