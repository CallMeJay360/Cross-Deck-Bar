// Before a game installs: what Steam warns of it (if anything), then which drive it goes on. In Steam's pop-up's place.
import { GamepadButton, Navigation } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { Asked, Hold, holdInstall, Licence } from "../install";
import { bytes, installGame } from "../downloads";
import { playSound } from "../sound";
import { steamText } from "../steamText";
import { consume, FallbackImg } from "./common";
import type { MenuInput } from "./GameMenu";
import { GameTile, INSTALL_ICON } from "./installing";
import { LicenceScreen } from "./LicenceScreen";
import { Page } from "./pages";

const LIST = { left: 600, width: 530, top: 262, row: 70 };
const SHOWN = 3; // drives on screen at once

function Mark({ kind }: { kind: "unknown" | "unsupported" | "playable" }) {
  return (
    <svg width={76} height={76} viewBox="0 0 76 76" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round">
      <circle cx={38} cy={38} r={33} />
      {kind === "unsupported" && <path d="M15 15L61 61" />}
      {kind === "playable" && <path d="M38 35v19M38 22v1" />}
      {kind === "unknown" && <path d="M28 29c0-6 4.500-9 10-9s10 3.500 10 9c0 7-10 7-10 15M38 55v1" />}
    </svg>
  );
}

interface Props {
  input: { current: MenuInput | undefined };
  appid: number;
  title: string;
  art: string[];
  /** It's installing (or Steam's been left to get on with it): on to its download. */
  go: () => void;
  close: () => void;
}

export function InstallSetup({ input, appid, title, art, go, close }: Props) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const [warned, setWarned] = useState(false); // (its warning's been read: on to the drives)
  const [sel, setSel] = useState(0); // (a drive; past the last, Manage Storage)
  const [licences, setLicences] = useState<Licence[] | null>(null); // to be agreed to
  const [agreed, setAgreed] = useState(false);
  const licenceInput = useRef<MenuInput>();
  const hold = useRef<Hold | null>(null);
  const done = useRef(false);
  useEffect(() => {
    hold.current = holdInstall(appid, {
      asked: (a) => {
        setSel(Math.max(0, a.drives.findIndex((d) => d.index === a.chosen)));
        setAsked(a);
      },
      licences: (l) => {
        setAgreed(false);
        setLicences(l);
      },
      done: () => ((done.current = true), go()),
    });
    if (!hold.current) {
      // (Steam's manager not found: its own pop-up, as before)
      done.current = true;
      installGame(appid);
      go();
    }
    return () => {
      if (!done.current) hold.current?.cancel();
    };
  }, []);

  const warning = warned ? null : asked?.warning;
  const drives = asked?.drives ?? [];
  const managing = !!asked && sel === drives.length;
  const cancel = () => {
    done.current = true;
    hold.current?.cancel();
    close();
  };
  // (between a drive chosen, or a licence accepted, and what Steam does next)
  const [going, setGoing] = useState(false);
  const waiting = agreed || (going && !licences);
  input.current = {
    dir: (e) => {
      if (licences && !agreed) return licenceInput.current?.dir(e);
      consume(e);
      if (!asked || warning || waiting) return;
      const b = e.detail?.button;
      const next = sel + (b === GamepadButton.DIR_DOWN ? 1 : b === GamepadButton.DIR_UP ? -1 : 0);
      if (next !== sel && next >= 0 && next <= drives.length) {
        setSel(next);
        playSound("move");
      }
    },
    ok: (e) => {
      if (licences && !agreed) return licenceInput.current?.ok(e);
      consume(e);
      if (!asked || waiting || e?.detail?.is_repeat) return;
      if (warning) {
        playSound("open");
        return setWarned(true);
      }
      if (managing) {
        playSound("open");
        cancel();
        return Navigation.Navigate("/settings/storage");
      }
      if (!drives[sel].fits) return playSound("error");
      playSound("open");
      setGoing(true);
      hold.current?.confirm(drives[sel].index);
    },
    back: (e) => {
      if (licences && !agreed) return licenceInput.current?.back(e);
      consume(e);
      playSound("back");
      cancel();
    },
  };

  const first = Math.max(0, Math.min(Math.min(sel, drives.length - 1) - SHOWN + 1, drives.length - SHOWN));
  const shown = drives.slice(first, first + SHOWN);
  const size = asked?.size ? bytes(asked.size) : "";
  const line = { position: "absolute", left: INSTALL_ICON.left - 60, width: INSTALL_ICON.width + 120, textAlign: "center", fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;
  if (licences && !agreed)
    return (
      <LicenceScreen
        input={licenceInput}
        licences={licences}
        title={title}
        accept={() => {
          setAgreed(true);
          hold.current?.accept();
        }}
        cancel={cancel}
      />
    );
  return (
    <Page
      title={{ text: "Downloads", icon: "downloads" }}
      hints={
        asked && !waiting
          ? [
              ["face-dn", managing ? "Enter" : "Install", 480],
              ["face-rt", "Cancel", 770],
            ]
          : [["face-rt", "Cancel", 690]]
      }
    >
      {(!asked || waiting) && (
        <div className="xmb-text" style={{ position: "absolute", left: 0, width: 1280, top: 385, textAlign: "center", fontSize: 18 }}>
          Please wait...
        </div>
      )}
      {warning && !waiting && (
        <div className="xmb-text" style={{ position: "absolute", left: 220, width: 840, top: 170, bottom: 80, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 20, textAlign: "center", fontSize: 19, lineHeight: "28px", overflow: "hidden" }}>
          <div style={{ fontSize: 26 }}>{warning.title}</div>
          <Mark kind={warning.kind} />
          <div>{warning.summary}</div>
          {warning.notes.slice(0, 5).map((n, i) => (
            <div key={i} style={{ fontSize: 17, lineHeight: "24px" }}>
              {n}
            </div>
          ))}
        </div>
      )}
      {asked && !warning && !waiting && (
        <>
          <div style={{ position: "absolute", ...INSTALL_ICON, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FallbackImg srcs={art} style={{ width: 214, height: 100, objectFit: "cover", borderRadius: 3, boxShadow: "0 2px 10px rgba(0,0,0,.4)" }} fallback={<GameTile name={title} />} />
          </div>
          <div className="xmb-text" style={{ ...line, top: INSTALL_ICON.top + INSTALL_ICON.height + 10 }}>
            {title}
          </div>
          <div className="xmb-text" style={{ ...line, top: INSTALL_ICON.top + INSTALL_ICON.height + 44 }}>
            {size}
          </div>
          <div className="xmb-text" style={{ position: "absolute", left: LIST.left, top: LIST.top - 40, fontSize: 20 }}>
            {steamText("#Installer_ChooseDestinationFolder", "Install to")}
          </div>
          {shown.map((d, i) => {
            const on = first + i === sel;
            return (
              <div
                key={d.index}
                className={on ? "xmb-text xmb-pulse" : "xmb-text"}
                style={{
                  position: "absolute",
                  left: LIST.left,
                  width: LIST.width,
                  top: LIST.top + i * LIST.row,
                  height: LIST.row - 10,
                  boxSizing: "border-box",
                  padding: "0 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 18,
                  borderRadius: 4,
                  opacity: d.fits ? 1 : 0.45,
                  background: on ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.07)",
                  boxShadow: on ? "0 0 0 1.5px rgba(255,255,255,.85), 0 0 12px rgba(255,255,255,.45)" : "0 0 0 1px rgba(255,255,255,.25)",
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {d.name}
                  {d.star ? "  ★" : ""}
                </span>
                <span style={{ flex: "none", marginLeft: 16, fontSize: 16 }}>{d.fits ? `${bytes(d.free)} free` : `Not enough space  ·  ${bytes(d.free)} free`}</span>
              </div>
            );
          })}
          {/* (apart, under them, as Reply is under a message) */}
          <div
            className={managing ? "xmb-pulse" : undefined}
            style={{
              position: "absolute",
              left: LIST.left + LIST.width / 2,
              top: 556,
              transform: "translateX(-50%)",
              padding: "0 14px",
              whiteSpace: "nowrap",
              height: 32,
              lineHeight: "31px",
              textAlign: "center",
              fontSize: 18,
              borderRadius: 4,
              color: "#fff",
              textShadow: "0 1px 2px rgba(0,0,0,.7)",
              background: "linear-gradient(#d5d8da, #a9aeb1 45%, #8f9497 55%, #b4b9bc)",
              boxShadow: managing ? "0 0 0 1.5px rgba(255,255,255,.85), 0 0 12px rgba(255,255,255,.45)" : "0 2px 6px rgba(0,0,0,.4)",
              opacity: managing ? 1 : 0.8,
            }}
          >
            {steamText("#Installer_ManageStorage", "Manage Storage")}
          </div>
        </>
      )}
    </Page>
  );
}
