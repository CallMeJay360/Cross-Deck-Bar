// The XMB's pages for Remote Play: which way to start a game that's here and on a PC, and the PIN that pairs the two.
import { GamepadButton } from "@decky/ui";
import { useState } from "react";
import type { Game } from "../library";
import { closePairing, Pairing, pcName } from "../pairing";
import { playSound } from "../sound";
import { systemHostname } from "../systemSettings";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page, WAIT_RULE_TOP } from "./pages";

const BAND = { left: 375, width: 530, top: 315, row: 70 };

export function StartChoiceScreen({ input, game, pick, close }: { input: { current: MenuInput | undefined }; game: Game; pick: (stream: boolean) => void; close: () => void }) {
  const [sel, setSel] = useState(0);
  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      const next = b === GamepadButton.DIR_DOWN ? 1 : b === GamepadButton.DIR_UP ? 0 : sel;
      if (next !== sel) {
        setSel(next);
        playSound("move");
      }
    },
    ok: (e) => {
      consume(e);
      if (!e?.detail?.is_repeat) pick(sel === 1);
    },
    back: (e) => {
      consume(e);
      playSound("back");
      close();
    },
  };
  return (
    <Page
      hints={[
        ["face-dn", "Enter", 480],
        ["face-rt", "Back", 770],
      ]}
    >
      <div className="xmb-text" style={{ position: "absolute", left: 72, top: WAIT_RULE_TOP - 34, maxWidth: 800, fontSize: 18, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {game.name}
      </div>
      <div className="xmb-text" style={{ position: "absolute", left: 0, width: 1280, top: 250, textAlign: "center", fontSize: 19 }}>
        How do you want to start this game?
      </div>
      {[`Play on ${systemHostname() || "this device"}`, `Stream from ${pcName(game.streamClient)}`].map((label, i) => (
        <div
          key={i}
          className={i === sel ? "xmb-text xmb-pulse" : "xmb-text"}
          style={{
            position: "absolute",
            left: BAND.left,
            width: BAND.width,
            top: BAND.top + i * BAND.row,
            height: BAND.row - 10,
            lineHeight: `${BAND.row - 10}px`,
            textAlign: "center",
            fontSize: 18,
            borderRadius: 4,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            background: i === sel ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.07)",
            boxShadow: i === sel ? "0 0 0 1.5px rgba(255,255,255,.85), 0 0 12px rgba(255,255,255,.45)" : "0 0 0 1px rgba(255,255,255,.25)",
          }}
        >
          {label}
        </div>
      ))}
    </Page>
  );
}

export function PairingScreen({ input, pairing }: { input: { current: MenuInput | undefined }; pairing: Pairing }) {
  input.current = {
    dir: consume,
    ok: (e) => {
      consume(e);
      if (!e?.detail?.is_repeat) closePairing(false);
    },
    back: (e) => {
      consume(e);
      closePairing(true);
    },
  };
  const centred = { position: "absolute", left: 0, width: 1280, textAlign: "center" } as const;
  return (
    <Page
      hints={[
        ["face-dn", "OK", 480],
        ["face-rt", "Cancel", 770],
      ]}
    >
      <div className="xmb-text" style={{ position: "absolute", left: 72, top: WAIT_RULE_TOP - 34, fontSize: 18 }}>
        Remote Play Pairing
      </div>
      <div className="xmb-text" style={{ ...centred, top: 245, fontSize: 19 }}>
        Enter this PIN on {pairing.pc} to pair it with your Deck.
      </div>
      <div className="xmb-text" style={{ ...centred, top: 320, fontSize: 64, letterSpacing: 14 }}>
        {pairing.pin}
      </div>
      <div className="xmb-text" style={{ ...centred, top: 420, fontSize: 18, opacity: 0.75 }}>
        Waiting for your computer...
      </div>
    </Page>
  );
}
