// TV/Video Services' screens (tv.ts): the category boxes that come up beside the TV once it's rested on, a category's
// services, one of them with Install, and the full pages (installing, information, controls, the web app itself).
import { GamepadButton } from "@decky/ui";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { getSettings } from "../settings";
import { playSound } from "../sound";
import { TV_CATEGORIES, TvService, tvAddress, tvArt, tvAskBrowser, tvBrowser, tvBrowsers, tvChooseBrowser, tvDefaultBrowser, tvGetVideo, tvInstall, tvNeedsServer, tvPage, tvSetServer, tvStart, tvService, tvShow, tvView, useTv } from "../tv";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Icon } from "./icons";
import { ProgressBar } from "./installing";
import { Page } from "./pages";
import { RenameField } from "./RenameField";

const COLS = 4; // services to a row
const ROWS = 3; // rows seen at once
const RISE_AFTER_MS = 1000; // the boxes wait this long

const box = (i: number) => ({ left: 455 + (i % 3) * 225, top: i < 3 ? 302 : 485, width: 205, height: 165 });
// (far enough apart, down as across, for the highlighted one's name under it)
const cell = (i: number, scroll: number) => ({ left: 455 + (i % COLS) * 130, top: 302 + (Math.floor(i / COLS) - scroll) * 136, width: 98, height: 98 });
const HELD = { left: 316, top: 449, width: 122, height: 98 }; // the category, once it's opened
const CHOSEN = { left: 455, top: 302, width: 185, height: 185 };

function Tile({ s, at, on, hidden, z }: { s: TvService; at: CSSProperties; on?: boolean; hidden?: boolean; z?: number }) {
  return (
    <Box at={at} on={on} hidden={hidden} z={z} background="transparent">
      <img src={tvArt(s)} draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </Box>
  );
}

function Box({ at, on, hidden, z = 1, delay, background, children }: { at: CSSProperties; on?: boolean; hidden?: boolean; z?: number; delay?: number; background: string; children: any }) {
  return (
    <div
      className={delay !== undefined ? "xmb-tv-rise" : undefined}
      style={{
        position: "absolute",
        ...at,
        zIndex: z,
        opacity: hidden ? 0 : 1,
        transition: "left .32s ease, top .32s ease, width .32s ease, height .32s ease, opacity .32s ease",
        animationDelay: `${delay}ms`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        borderRadius: 6,
        lineHeight: 1.15,
        background,
        outline: on ? "2px solid #fff" : "none",
        boxShadow: on ? "0 0 18px 4px rgba(255,255,255,.75)" : "0 4px 12px rgba(0,0,0,.45)",
      }}
    >
      {children}
    </div>
  );
}

/** A category's face: its name over a faint collage of its services' icons. Laid out once at full size and scaled to
 * the box it's in, so shrinking doesn't wrap its words again. */
function Face({ c, width }: { c: (typeof TV_CATEGORIES)[number]; width: number }) {
  const full = box(0);
  const cols = c.services.length <= 4 ? 2 : c.services.length <= 9 ? 3 : 4;
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: full.width,
        height: full.height,
        transform: `translate(-50%, -50%) scale(${width / full.width})`,
        transition: "transform .32s ease",
        borderRadius: 6,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", inset: 6, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${cols}, 1fr)`, gap: 5, opacity: 0.28 }}>
        {Array.from({ length: cols * cols }, (_, i) => (
          <img key={i} src={tvArt(c.services[i % c.services.length])} draggable={false} style={{ width: "100%", height: "100%", minHeight: 0, objectFit: "contain" }} />
        ))}
      </div>
      <span style={{ position: "relative", fontWeight: 700, fontSize: 21, padding: "0 8px", textShadow: "0 1px 6px rgba(0,0,0,.9)" }}>{c.name}</span>
      <span style={{ position: "relative", fontSize: 14, marginTop: 6, textShadow: "0 1px 4px rgba(0,0,0,.9)" }}>{c.services.length} services</span>
    </div>
  );
}

/** There are more services off the grid, that way: the side menus' little arrow, larger, nudging towards them. */
function More({ up, top }: { up?: boolean; top: number }) {
  const side = "10px solid transparent";
  return (
    <div
      className={up ? "xmb-tv-more-up" : "xmb-tv-more-down"}
      style={{
        position: "absolute",
        left: 988,
        top: top - 7,
        width: 0,
        height: 0,
        borderLeft: side,
        borderRight: side,
        [up ? "borderBottom" : "borderTop"]: "14px solid rgba(255,255,255,.95)",
        filter: "drop-shadow(0 0 4px rgba(255,255,255,.6))",
      }}
    />
  );
}

/** `resting`: the TV is what's selected in its column. */
export function TvServices({ resting, input }: { resting: boolean; input: { current: MenuInput | undefined } }) {
  useTv();
  const view = tvView();
  useEffect(tvAskBrowser, [!!view]);
  const [risen, setRisen] = useState(false);
  const [pct, setPct] = useState(0);
  const going = useRef<number>();
  const [picked, setPicked] = useState<number>(); // (the browser, asked on the Install page when there are several)
  const [asking, setAsking] = useState(false); // (your server's address, being typed before installing)
  const browsers = tvBrowsers();
  const choice = Math.min(picked ?? tvDefaultBrowser(), Math.max(0, browsers.length - 1));
  useEffect(() => {
    setRisen(false);
    if (!resting) return;
    const t = setTimeout(() => setRisen(true), RISE_AFTER_MS);
    return () => clearTimeout(t);
  }, [resting]);
  // (left, the plugin's page gone: nothing stays up behind it)
  useEffect(
    () => () => {
      clearInterval(going.current);
      tvShow(null);
    },
    [],
  );

  const installed = (key: string) => getSettings().tvApps.includes(key);
  const move = (next: Parameters<typeof tvShow>[0]) => {
    playSound("move");
    tvShow(next);
  };
  const open = (next: Parameters<typeof tvShow>[0]) => {
    playSound("open");
    tvShow(next);
  };
  const install = (key: string) => {
    if (pct) return;
    playSound("open");
    let n = 1;
    setPct(n);
    going.current = window.setInterval(() => {
      n = Math.min(100, n + 3);
      setPct(n);
      if (n < 100) return;
      clearInterval(going.current);
      tvInstall(key, browsers[choice]?.id);
    }, 80);
  };

  input.current = view
    ? {
        dir: (e) => {
          consume(e);
          const b = e.detail?.button;
          if (((view.at === "install" && !pct) || view.at === "gone") && browsers.length > 1) {
            const to = Math.max(0, Math.min(browsers.length - 1, choice + (b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0)));
            if (to !== choice) {
              playSound("move");
              setPicked(to);
            }
            return;
          }
          // ◀ with nothing further that way: a step out, as ○ (not by a held ◀ running into the end)
          const edge = view.at === "boxes" ? view.box % 3 === 0 : view.at === "list" ? view.svc % COLS === 0 : view.at === "detail";
          if (b === GamepadButton.DIR_LEFT && edge) {
            if (e.detail?.is_repeat) return;
            playSound("back");
            if (view.at === "boxes") tvShow(null);
            else if (view.at === "list") tvShow({ ...view, at: "boxes" });
            else if (view.at === "detail") tvShow({ ...view, at: "list" });
            return;
          }
          if (view.at !== "boxes" && view.at !== "list") return;
          const dx = b === GamepadButton.DIR_LEFT ? -1 : b === GamepadButton.DIR_RIGHT ? 1 : 0;
          const dy = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
          if (view.at === "boxes") {
            const to = Math.max(0, Math.min(TV_CATEGORIES.length - 1, view.box + dx + dy * 3));
            if (to !== view.box) move({ ...view, box: to });
          } else {
            const to = Math.max(0, Math.min(TV_CATEGORIES[view.box].services.length - 1, view.svc + dx + dy * COLS));
            if (to !== view.svc) move({ ...view, svc: to });
          }
        },
        ok: (e) => {
          consume(e);
          if (view.at === "boxes") open({ ...view, at: "list", svc: 0 });
          else if (view.at === "list") open({ ...view, at: "detail" });
          else if (view.at === "detail") {
            const s = TV_CATEGORIES[view.box].services[view.svc];
            if (installed(s.key)) return;
            setPct(0);
            setPicked(undefined);
            setAsking(false);
            open({ at: "install", app: s.key, from: { box: view.box, svc: view.svc } });
          } else if (view.at === "install") {
            if (!pct && tvNeedsServer(tvService(view.app)!)) {
              playSound("open");
              setAsking(true);
            } else install(view.app);
          }
          else if (view.at === "video") {
            playSound("open");
            void tvGetVideo(view.app);
          }
          else if (view.at === "gone" && browsers.length) {
            playSound("open");
            setPicked(undefined);
            tvChooseBrowser(view.app, browsers[choice].id);
          }
        },
        back: (e) => {
          consume(e);
          if (view.at === "install" && pct && pct < 100) return; // (seen through)
          playSound("back");
          if (view.at === "boxes") tvShow(null);
          else if (view.at === "list") tvShow({ ...view, at: "boxes" });
          else if (view.at === "detail") tvShow({ ...view, at: "list" });
          else if (view.at === "install" && !pct && view.from) tvShow({ at: "detail", ...view.from });
          else tvShow(null); // (installed: back to the column, where it's now listed)
        },
      }
    : undefined;

  if (view && tvPage() && "app" in view) {
    const s = tvService(view.app)!;
    if (view.at === "open")
      return (
        <div style={{ position: "absolute", inset: 0, background: s.bg, color: s.fg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <div style={{ fontSize: 72, fontWeight: 700 }}>{s.name}</div>
          <div style={{ fontSize: 20 }}>{tvAddress(s)} would open in {tvBrowser(s.key)}</div>
          <div style={{ fontSize: 18, marginTop: 24 }}>○ Close</div>
        </div>
      );
    const art = (at: CSSProperties) => <Tile s={s} at={at} />;
    const choices = (top: number) =>
      browsers.map((b, i) => (
        <div key={b.id} className={i === choice ? "xmb-list-name xmb-pulse" : "xmb-list-name"} style={{ position: "absolute", left: 0, right: 0, top: top + i * 30, textAlign: "center", fontSize: 20, opacity: i === choice ? 1 : 0.6 }}>
          {b.name}
        </div>
      ));
    const line = (text: string, top: number) => (
      <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", fontSize: 18, lineHeight: "28px", whiteSpace: "pre-line" }}>
        {text}
      </div>
    );
    const field = (accept: (typed: string) => void, close: () => void) => (
      <div style={{ position: "absolute", inset: "80px 0 -80px 0" }}>
        <RenameField title={`Your ${s.name} server's address (like 192.168.1.20:8096)`} enterLabel="OK" name="" input={input} accept={accept} close={close} />
      </div>
    );
    if (view.at === "server")
      return (
        <Page title={{ text: s.name, icon: "tv" }} hints={[]}>
          {art({ left: 585, top: 370, width: 110, height: 110 })}
          {field(
            (typed) => tvSetServer(s.key, typed) && tvStart(s.key),
            () => tvShow(null),
          )}
        </Page>
      );
    if (view.at === "video")
      return (
        <Page title={{ text: s.name, icon: "tv" }} hints={[["face-dn", "Open", 480], ["face-rt", "Back", 770]]}>
          {art({ left: 585, top: 170, width: 110, height: 110 })}
          {line(`Warning\n${s.name} may not play video yet: ${tvBrowser(s.key).replace(/^your default browser \((.*)\)$/, "$1")} hasn't downloaded what it needs for that (Widevine DRM).\n\nOpening turns DRM on and downloads it. Give it a minute, then reload the page.`, 320)}
        </Page>
      );
    if (view.at === "gone") {
      const had = getSettings().tvAppBrowser[s.key];
      return (
        <Page title={{ text: s.name, icon: "tv" }} hints={[...(browsers.length ? [["face-dn", "Select", 480] as ["face-dn", string, number]] : []), ["face-rt", "Back", 770]]}>
          {art({ left: 585, top: 170, width: 110, height: 110 })}
          {line(
            browsers.length
              ? `Warning\n${had ? `The browser ${s.name} was set to open in is no longer installed.` : `${s.name} has no browser chosen yet.`}\n\nSelect another browser to open it with.`
              : `Warning\n${s.name} needs a web browser, and none is installed.\n\nInstall one, then open ${s.name} again.`,
            300,
          )}
          {choices(462)}
        </Page>
      );
    }
    if (view.at === "install")
      return (
        <Page
          title={{ text: s.name, icon: "tv" }}
          hints={asking ? [] : [...(!pct ? [["face-dn", "Install", 480] as ["face-dn", string, number]] : []), ...(!pct || pct === 100 ? [["face-rt", "Back", 770] as ["face-rt", string, number]] : [])]}
        >
          {asking ? (
            // (the box alone, with the icon below it: the install text comes back if it's put away)
            <>
              {art({ left: 585, top: 370, width: 110, height: 110 })}
              {field(
                (typed) => tvSetServer(s.key, typed) && install(s.key),
                () => setAsking(false),
              )}
            </>
          ) : !pct ? (
            <>
              {art({ left: 585, top: browsers.length > 1 ? 170 : 230, width: 110, height: 110 })}
              {line(`${s.name} is a web app. It opens in ${browsers.length > 1 ? "a web browser" : tvBrowser(s.key)}.\n${tvNeedsServer(s) ? "Your server's address is asked for next." : `Website: ${s.url}`}\nIt is listed under TV/Video Services, not under Game.\nYou may need an account or subscription with the service.\n\n${browsers.length > 1 ? "Which browser do you want to open it with?" : "Do you want to install it?"}`, browsers.length > 1 ? 292 : 370)}
              {browsers.length > 1 && choices(476)}
            </>
          ) : (
            <>
              {art({ left: 340, top: 330, width: 132, height: 132 })}
              <div className="xmb-text" style={{ position: "absolute", left: 586, top: 370, fontSize: 20 }}>
                {pct < 100 ? "Installing..." : "Installed."}
              </div>
              <ProgressBar at={{ left: 586, width: 534, top: 418 }} pct={pct} gap={26} />
            </>
          )}
        </Page>
      );
    const rows: [string, string][] =
      view.at === "info"
        ? [["Name", s.name], ["Category", TV_CATEGORIES[s.cat].name], [tvNeedsServer(s) ? "Server" : "Website", tvAddress(s)], ["Opens in", tvBrowser(s.key).replace("your", "Your")], ["Type", "Web app (non-Steam game)"], ["Default controls", "Web Browser layout"]]
        : [["Layout", "Web Browser"], ["Right stick", "Mouse pointer"], ["Triggers", "Left and right click"], ["Left stick", "Scroll"]];
    return (
      <Page title={{ text: view.at === "info" ? "Information" : "Controller Settings", icon: "tv" }} hints={[["face-rt", "Back", 610]]}>
        {rows.map(([name, value], i) => (
          <div key={name} className="xmb-text" style={{ position: "absolute", top: 230 + i * 46, left: 0, right: 0, fontSize: 19 }}>
            <span style={{ position: "absolute", right: 660 }}>{name}</span>
            <span style={{ position: "absolute", left: 650, whiteSpace: "nowrap" }}>{value}</span>
          </div>
        ))}
        {view.at === "pad" && line("Steam's own layout screen would open here.", 450)}
      </Page>
    );
  }

  const at = view && "box" in view ? view : null;
  if (!at && !(resting && risen)) return null;
  const inside = at && at.at !== "boxes";
  const alone = inside || (!!at && getSettings().tvShows === "press"); // (the column gone: the TV is drawn here)
  const cat = at ? TV_CATEGORIES[at.box] : null;
  const chosen = cat && at!.at === "detail" ? cat.services[at!.svc] : null;
  const scroll = at ? Math.max(0, Math.min(Math.ceil(cat!.services.length / COLS) - ROWS, Math.floor(at.svc / COLS) - 1)) : 0;
  const text = (s: string, top: number, size: number, dim?: boolean) => (
    <div className="xmb-text" style={{ position: "absolute", left: 720, top, fontSize: size, opacity: dim ? 0.8 : 1, whiteSpace: "nowrap" }}>
      {s}
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* (the column gives way to these: the TV alone stays, dimmed) */}
      {alone && (
        <div style={{ position: "absolute", left: 377 - 42, top: 377 - 42, opacity: 0.55 }}>
          <Icon name="tvSet" size={84} />
        </div>
      )}
      {TV_CATEGORIES.map((c, i) => (
        <Box
          key={c.name}
          at={inside && i === at!.box ? HELD : box(i)}
          on={at?.at === "boxes" && i === at.box}
          hidden={!!inside && (i !== at!.box || !!chosen)}
          delay={i * 70}
          background={`linear-gradient(160deg, ${c.colours[0]}, ${c.colours[1]})`}
        >
          <Face c={c} width={inside && i === at!.box ? HELD.width : box(i).width} />
        </Box>
      ))}
      {inside &&
        cat!.services.map((s, i) => {
          const row = Math.floor(i / COLS) - scroll;
          const picked = i === at!.svc;
          if (chosen) return <Tile key={s.key} s={s} at={picked ? CHOSEN : { ...CHOSEN, left: CHOSEN.left + 10, top: CHOSEN.top + 18, width: 150, height: 150 }} on={picked} hidden={!picked} z={picked ? 3 : 1} />;
          return <Tile key={s.key} s={s} at={cell(i, scroll)} on={picked} hidden={row < 0 || row >= ROWS} />;
        })}
      {at?.at === "list" && scroll > 0 && <More up top={cell(0, 0).top + 49} />}
      {at?.at === "list" && scroll < Math.ceil(cat!.services.length / COLS) - ROWS && <More top={cell((ROWS - 1) * COLS, 0).top + 49} />}
      {at?.at === "list" && (
        <div className="xmb-text" style={{ position: "absolute", left: cell(at.svc, scroll).left - 41, top: cell(at.svc, scroll).top + 106, width: 180, textAlign: "center", fontSize: 16, whiteSpace: "nowrap" }}>
          {cat!.services[at.svc].name}
        </div>
      )}
      {chosen && (
        <div className="xmb-tv-rise">
          {text(chosen.name, 300, 34)}
          {text(cat!.name, 352, 17, true)}
          {text(tvNeedsServer(chosen) ? "Website: your own Jellyfin server" : `Website: ${chosen.url}`, 392, 16)}
          {text(`Opens in: ${tvBrowser(chosen.key)}`, 420, 16)}
          {text("Default controls: Web Browser layout", 448, 16)}
          <Box at={{ left: 455, top: 505, width: 240, height: 46 }} on={!installed(chosen.key)} background="rgba(255,255,255,.2)">
            <span style={{ fontSize: 21 }}>{installed(chosen.key) ? "Installed" : "Install"}</span>
          </Box>
        </div>
      )}
    </div>
  );
}
