// Cross-Deck-Bar Update, laid out as System Update's page: it looks for a newer release, shows what's in it (✕ to update,
// ○ to leave it), downloads it with a bar, has Decky install it (✕ here is the yes: Decky's own box isn't shown), and then
// says it's done as the home screen restarts, which leaves you on the XMB.
import { GamepadButton } from "@decky/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { checkSelfUpdate, expectUpdate, forgetUpdate, installSelfUpdate, justUpdated, OFFLINE, selfUpdate, updateAvailable, useSelfUpdate } from "../selfUpdate";
import { playSound } from "../sound";
import { reloadHome } from "../system";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { ProgressBar } from "./installing";
import { Page } from "./pages";

const TEXT = { left: 218, top: 262, width: 880, height: 260 }; // ten lines
const LINE = 26;
const BAR = { left: 308.5, width: 663, top: 398 };
const INSTALL_MS = 90000; // Decky has this long to start the new copy
const DONE_MS = 2500; // "Update complete", if the new copy's redraw hasn't taken the screen away by then

/** A release's notes (GitHub's Markdown) as plain lines. */
const plain = (notes: string) =>
  notes
    .replace(/\r/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|`/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export function PluginUpdateScreen({ input, close }: { input: { current: MenuInput | undefined }; close: () => void }) {
  useSelfUpdate();
  const u = selfUpdate();
  const [going, setGoing] = useState<"" | "download" | "install" | "done">("");
  const [percent, setPercent] = useState(0);
  const [failed, setFailed] = useState("");
  const [boxed, setBoxed] = useState(false); // (Decky's box is up after all: it couldn't be answered here)
  const [looked, setLooked] = useState(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    void checkSelfUpdate().then(() => here.current && setLooked(true));
    return () => void (here.current = false);
  }, []);
  // (the new copy says when it's started; this may still be the old one, which is left on screen)
  useEffect(() => {
    if (going !== "install") return;
    const t = setInterval(() => justUpdated() && setGoing("done"), 500);
    const late =
      !boxed &&
      setTimeout(() => {
        forgetUpdate();
        setGoing("");
        setFailed("Decky didn't finish installing it");
      }, INSTALL_MS);
    return () => {
      clearInterval(t);
      if (late) clearTimeout(late);
    };
  }, [going, boxed]);

  // Nothing to press once it's in: back to the XMB of its own accord.
  useEffect(() => {
    if (going !== "done") return;
    const t = setTimeout(() => {
      forgetUpdate();
      close();
      reloadHome();
    }, DONE_MS);
    return () => clearTimeout(t);
  }, [going]);

  const step = going || (failed ? "failed" : !looked ? "checking" : u.error ? "failed" : updateAvailable() ? "notes" : "none");

  const textRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ top: 0, most: 0 });
  useLayoutEffect(() => setScroll({ top: 0, most: Math.max(0, (textRef.current?.offsetHeight ?? 0) - TEXT.height) }), [step]);

  const start = async () => {
    playSound("open");
    setFailed("");
    setPercent(0);
    setGoing("download");
    try {
      // (noted before Decky's asked: once it's confirmed there's no telling how soon the new copy starts)
      expectUpdate(u.latest);
      const answered = await installSelfUpdate((p) => here.current && setPercent(p), true);
      if (!here.current) return;
      setBoxed(!answered);
      setGoing("install");
    } catch (e) {
      forgetUpdate();
      if (!here.current) return;
      setGoing("");
      setFailed(e instanceof Error ? e.message : String(e));
    }
  };

  input.current = {
    dir: (e) => {
      consume(e);
      if (step !== "notes") return;
      const b = e.detail?.button;
      const by = b === GamepadButton.DIR_UP ? -3 : b === GamepadButton.DIR_DOWN ? 3 : 0;
      const top = Math.max(0, Math.min(scroll.most, scroll.top + by * LINE));
      if (top === scroll.top) return;
      setScroll({ ...scroll, top });
      playSound("move");
    },
    ok: (e) => {
      consume(e);
      if (step === "notes") void start();
      else if (step === "none") {
        playSound("back");
        close();
      } else if (step === "failed") {
        playSound("open");
        setFailed("");
        setLooked(false);
        void checkSelfUpdate().then(() => here.current && setLooked(true));
      }
    },
    back: (e) => {
      consume(e);
      if (step === "done" || step === "download" || (step === "install" && !boxed)) return; // (agreed to: seen through)
      playSound("back");
      if (step === "install") forgetUpdate(); // (turned down in Decky's box, say)
      close();
    },
  };

  const message = (text: string, top = 330) => (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
      <div className="xmb-text" style={{ maxWidth: 800, fontSize: 18, lineHeight: `${LINE}px`, whiteSpace: "pre-line" }}>
        {text}
      </div>
    </div>
  );
  const ok = step === "notes" ? "Update" : step === "none" ? "OK" : step === "failed" ? "Try Again" : "";
  const back = step === "download" || step === "done" || (step === "install" && !boxed) ? "" : step === "none" || step === "install" ? "Back" : "Cancel";
  const thumb = Math.max(16, (TEXT.height * TEXT.height) / (TEXT.height + scroll.most));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Page
        open
        title={{ text: "Cross-Deck-Bar Update", icon: "update" }}
        hints={[...(ok ? [["face-dn", ok, 480] as ["face-dn", string, number]] : []), ...(back ? [["face-rt", back, 770] as ["face-rt", string, number]] : [])]}
      >
        {step === "checking" && message("Checking for updates.\nPlease wait...")}
        {step === "none" && message(`The latest version of Cross-Deck-Bar (${u.current}) is already installed.\nThere is no need to update.`)}
        {step === "failed" &&
          message(
            (failed || u.error) === OFFLINE
              ? `You're offline.\nConnect to the internet to ${failed ? "update" : "check for updates"}.`
              : `${failed ? "The update couldn't be completed" : "The update couldn't be checked for"}.\n${failed || u.error}.`,
          )}
        {step === "download" && (
          <>
            {message("Downloading update data...\nDo not turn off the system.", 281)}
            <ProgressBar at={BAR} pct={percent} gap={14} />
          </>
        )}
        {step === "install" && (
          <>
            {message(boxed ? "Choose to update in Decky's box, and it will be installed.\nDo not turn off the system." : "Installing the update...\nDo not turn off the system.", 281)}
            <ProgressBar at={BAR} pct={100} gap={14} />
          </>
        )}
        {step === "done" && message(`Update complete. Cross-Deck-Bar ${justUpdated() ?? u.latest} is installed.\nThe home screen will restart.`)}
        {step === "notes" && (
          <>
            <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top: 197, textAlign: "center", fontSize: 18 }}>
              Release Notes: {u.current} → {u.latest}
            </div>
            {/* (room at the sides, inside the box, for the text's shadow) */}
            <div style={{ position: "absolute", ...TEXT, left: TEXT.left - 16, padding: "0 16px", boxSizing: "content-box", overflow: "hidden" }}>
              <div ref={textRef} className="xmb-text" style={{ fontSize: 18, lineHeight: `${LINE}px`, whiteSpace: "pre-line", overflowWrap: "anywhere", transform: `translateY(${-scroll.top}px)`, transition: "transform 140ms ease-out" }}>
                {plain(u.notes) || "There are no release notes for this version."}
              </div>
            </div>
            {scroll.most > 0 && (
              <div style={{ position: "absolute", left: 196, top: TEXT.top, width: 7, height: TEXT.height, background: "rgba(255,255,255,.22)", boxShadow: "inset 0 0 2px rgba(0,0,0,.5)" }}>
                <div style={{ width: 7, height: thumb, background: "#f2f2f2", transform: `translateY(${((TEXT.height - thumb) * scroll.top) / scroll.most}px)`, transition: "transform 140ms ease-out" }} />
              </div>
            )}
          </>
        )}
      </Page>
    </div>
  );
}
