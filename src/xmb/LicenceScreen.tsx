// A game's licence agreement (EULA), asked in place of Steam's pop-up: its language, its text in a box (✕ to read it over
// the whole screen), and Accept. ○ cancels the install.
import { GamepadButton } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { Licence, readLicence } from "../install";
import { playSound } from "../sound";
import { steamText } from "../steamText";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page } from "./pages";

const BOX = { left: 250, width: 780 };
const SCROLL = 120; // a press of ▲ or ▼, reading

/** Where the gamepad is: the language, the text, Accept. */
type On = "language" | "text" | "accept";

interface Props {
  input: { current: MenuInput | undefined };
  licences: Licence[];
  title: string;
  accept: () => void;
  cancel: () => void;
}

export function LicenceScreen({ input, licences, title, accept, cancel }: Props) {
  const [n, setN] = useState(0); // (which of them)
  const [on, setOn] = useState<On>("text");
  const [reading, setReading] = useState(false);
  const [language, setLanguage] = useState(() => (window as any).LocalizationManager?.m_rgLocalesToUse?.[0] ?? "english");
  const [got, setGot] = useState<{ text: string; language: string; languages: string[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let here = true;
    setFailed(false);
    readLicence(licences[n], language).then(
      (d) => {
        if (!here) return;
        setGot(d);
        if (text.current) text.current.scrollTop = 0;
      },
      (e) => {
        console.warn("[DeckyXMB] licence", e);
        if (here) setFailed(true);
      },
    );
    return () => {
      here = false;
    };
  }, [n, language, tries]);

  const languages = got?.languages ?? [];
  const several = languages.length > 1;
  const name = (l: string) => steamText(`#language_selection_${l}`, l[0].toUpperCase() + l.slice(1));
  const change = (by: number) => {
    const at = languages.indexOf(got!.language);
    setLanguage(languages[(at + by + languages.length) % languages.length]);
    playSound("move");
  };
  const order: On[] = several ? ["language", "text", "accept"] : ["text", "accept"];

  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      const step = b === GamepadButton.DIR_DOWN ? 1 : b === GamepadButton.DIR_UP ? -1 : 0;
      if (reading) return void (text.current && step && (text.current.scrollTop += step * SCROLL));
      if (on === "language" && (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT)) return change(b === GamepadButton.DIR_RIGHT ? 1 : -1);
      const next = order[order.indexOf(on) + step];
      if (step && next) {
        setOn(next);
        playSound("move");
      }
    },
    ok: (e) => {
      consume(e);
      if (reading || e?.detail?.is_repeat) return;
      if (failed) return setTries(tries + 1);
      if (!got) return;
      if (on === "language") return change(1);
      playSound("open");
      if (on === "text") return setReading(true);
      if (n + 1 < licences.length) {
        setN(n + 1);
        setGot(null);
        return setOn("text");
      }
      accept();
    },
    back: (e) => {
      consume(e);
      playSound("back");
      if (reading) return setReading(false);
      cancel();
    },
  };

  const lit = (yes: boolean) => (yes ? "0 0 0 1.5px rgba(255,255,255,.85), 0 0 12px rgba(255,255,255,.45)" : "0 0 0 1px rgba(255,255,255,.25)");
  return (
    <Page
      title={{ text: "Downloads", icon: "downloads" }}
      hints={
        reading
          ? [["face-rt", "Back", 690]]
          : [
              ["face-dn", failed ? "Try Again" : on === "accept" ? "Accept" : on === "language" ? "Change" : "Read", 480],
              ["face-rt", "Cancel", 770],
            ]
      }
    >
      {!reading && (
        <div className="xmb-text" style={{ position: "absolute", left: BOX.left, width: BOX.width, top: 164, textAlign: "center", fontSize: 22, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          EULA
          <div style={{ fontSize: 15, opacity: 0.85 }}>
            {title}
            {licences.length > 1 ? `  ·  ${n + 1} of ${licences.length}` : ""}
          </div>
        </div>
      )}
      {!reading && several && (
        <div
          className={on === "language" ? "xmb-text xmb-pulse" : "xmb-text"}
          style={{ position: "absolute", left: BOX.left, width: BOX.width, top: 222, height: 32, lineHeight: "32px", display: "flex", justifyContent: "space-between", boxSizing: "border-box", padding: "0 16px", fontSize: 17, borderRadius: 4, boxShadow: lit(on === "language"), background: "rgba(255,255,255,.07)" }}
        >
          <span>{steamText("#EulaDialog_Language", "Language")}</span>
          <span>
            ◀&nbsp;&nbsp;{name(got!.language)}&nbsp;&nbsp;▶
          </span>
        </div>
      )}
      <div
        ref={text}
        className={!reading && on === "text" ? "xmb-text xmb-pulse" : "xmb-text"}
        style={{
          position: "absolute",
          left: BOX.left,
          width: BOX.width,
          top: reading ? 166 : 266,
          height: reading ? 470 : 272,
          boxSizing: "border-box",
          padding: "12px 20px",
          overflow: "hidden",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          fontSize: 16,
          lineHeight: "24px",
          borderRadius: 4,
          background: "rgba(0,0,0,.28)",
          boxShadow: lit(!reading && on === "text"),
        }}
      >
        {failed ? steamText("#Installer_EulaError", "The agreement couldn't be loaded.") : (got?.text ?? "Please wait...")}
      </div>
      {!reading && (
        <div
          className={on === "accept" ? "xmb-pulse" : undefined}
          style={{
            position: "absolute",
            left: 640,
            top: 556,
            transform: "translateX(-50%)",
            height: 32,
            lineHeight: "31px",
            padding: "0 14px",
            whiteSpace: "nowrap",
            fontSize: 18,
            borderRadius: 4,
            color: "#fff",
            textShadow: "0 1px 2px rgba(0,0,0,.7)",
            background: "linear-gradient(#d5d8da, #a9aeb1 45%, #8f9497 55%, #b4b9bc)",
            boxShadow: on === "accept" ? lit(true) : "0 2px 6px rgba(0,0,0,.4)",
            opacity: on === "accept" ? 1 : 0.8,
          }}
        >
          {steamText("#Installer_EulaAccept", "Accept")}
        </div>
      )}
    </Page>
  );
}
