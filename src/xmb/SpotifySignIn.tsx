// Signing in to Spotify without Desktop Mode: the QR code off its own sign-in screen, shown large to scan with a phone.
// (Only that square of the screen is pictured; nothing typed there is seen.)
import { MutableRefObject, useEffect, useState } from "react";
import { showSignIn, signInCode } from "../spotify";
import { playSound } from "../sound";
import { Icon } from "./icons";
import { Page } from "./pages";
import type { MenuInput } from "./GameMenu";

const EVERY_MS = 3000; // (Spotify's codes don't last: looked at again)
const GIVE_UP_AFTER = 8; // looks with none

export function SpotifySignIn({ input }: { input: MutableRefObject<MenuInput | undefined> }) {
  const [code, setCode] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  useEffect(() => {
    let timer: number | undefined;
    let here = true;
    const look = async () => {
      const found = await signInCode().catch(() => null);
      if (!here) return;
      setCode(found);
      setMisses((n) => (found ? 0 : n + 1));
      timer = window.setTimeout(look, EVERY_MS);
    };
    void look();
    return () => {
      here = false;
      window.clearTimeout(timer);
    };
  }, []);
  input.current = {
    dir: (e: any) => e?.stopPropagation?.(),
    ok: () => {},
    back: () => {
      playSound("back");
      showSignIn(false);
    },
    down: () => {},
  };
  const line = (top: number, text: string, size = 19, opacity = 1) => (
    <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", fontSize: size, opacity }}>
      {text}
    </div>
  );
  return (
    <Page hints={[["face-rt", "Back", 600]]}>
      <div style={{ position: "absolute", left: 607, top: 182 }}>
        <Icon name="spotify" size={66} />
      </div>
      {line(262, "Sign in to Spotify")}
      {line(292, code ? "Scan this code with your phone." : misses < GIVE_UP_AFTER ? "Looking for Spotify's QR code…" : "Spotify isn't showing a QR code.")}
      {code && <img src={code} style={{ position: "absolute", left: 530, top: 340, width: 220, height: 220, objectFit: "contain", borderRadius: 6, background: "#fff", boxSizing: "border-box", padding: 8 }} />}
      {line(580, misses < GIVE_UP_AFTER ? "Or sign in once in Desktop Mode." : "Sign in once in Desktop Mode: open Spotify there and log in.", 16, 0.8)}
    </Page>
  );
}
