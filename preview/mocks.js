// Stand-ins for the globals Steam and Decky provide on the Deck, so the XMB can
// run in a normal browser. Keyboard: arrows = D-pad, Enter = ✕, Esc = ○,
// Y = △, X = □, Q / E = L1 / R1.
(function () {
  const R = window.React;
  window.SP_REACT = R;
  window.__tvServices = true; // TV/Video Services, still being built: on in the preview only
  // ?steamcord: as with the Steamcord plugin installed.
  if (new URLSearchParams(location.search).has("steamcord")) { window.STEAMCORD = { dispatchNotification() {} }; localStorage.setItem("DeckyXMB.discordDms", JSON.stringify([{ account: 0xde000001, name: "Sample sender", text: "Are you on later?", icon: "", time: Math.floor(Date.now() / 1000) }, { account: [..."Ash"].reduce((h, c) => (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0, 5381) % 0x100000 + 0xde000000, name: "Ash", text: "You there?", icon: "", time: Math.floor(Date.now() / 1000), count: 3 }])); }

  function toast(msg) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.style.cssText =
        "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(0,0,0,.8);color:#fff;padding:10px 18px;border-radius:6px;font:14px sans-serif;z-index:99;transition:opacity .3s";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = 1;
    clearTimeout(el._t);
    el._t = setTimeout(() => (el.style.opacity = 0), 1800);
  }

  const GamepadButton = {
    INVALID: 0,
    OK: 1,
    CANCEL: 2,
    SECONDARY: 3,
    OPTIONS: 4,
    BUMPER_LEFT: 5,
    BUMPER_RIGHT: 6,
    TRIGGER_LEFT: 7,
    TRIGGER_RIGHT: 8,
    DIR_UP: 9,
    DIR_DOWN: 10,
    DIR_LEFT: 11,
    DIR_RIGHT: 12,
    SELECT: 13,
    START: 14,
  };
  const KEYS = {
    ArrowUp: "DIR_UP",
    ArrowDown: "DIR_DOWN",
    ArrowLeft: "DIR_LEFT",
    ArrowRight: "DIR_RIGHT",
    Enter: "OK",
    Escape: "CANCEL",
    Backspace: "CANCEL",
    y: "OPTIONS",
    x: "SECONDARY",
    q: "BUMPER_LEFT",
    e: "BUMPER_RIGHT",
    m: "START",
  };

  function Focusable(props) {
    const ref = R.useRef(null);
    const p = R.useRef(props);
    p.current = props;
    R.useEffect(() => {
      const onKey = (k) => {
        const name = KEYS[k.key] ?? KEYS[k.key.toLowerCase?.()];
        if (!name) return;
        k.preventDefault();
        const ev = { detail: { button: GamepadButton[name], is_repeat: k.repeat }, preventDefault() {}, stopPropagation() {}, currentTarget: ref.current };
        const q = p.current;
        q.onButtonDown?.(ev);
        if (name.startsWith("DIR_")) q.onGamepadDirection?.(ev);
        else if (name === "OK") q.onOKButton?.(ev);
        else if (name === "CANCEL") q.onCancelButton?.(ev);
        else if (name === "OPTIONS") q.onOptionsButton?.(ev);
        else if (name === "SECONDARY") q.onSecondaryButton?.(ev);
        else if (name === "START") q.onMenuButton?.(ev);
      };
      // (a key let go: the button up, for △ held)
      const onUp = (k) => {
        const name = KEYS[k.key] ?? KEYS[k.key.toLowerCase?.()];
        if (name) p.current.onButtonUp?.({ detail: { button: GamepadButton[name] }, preventDefault() {}, stopPropagation() {}, currentTarget: ref.current });
      };
      window.addEventListener("keydown", onKey);
      window.addEventListener("keyup", onUp);
      return () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("keyup", onUp);
      };
    }, []);
    return R.createElement("div", { ref, style: props.style, className: props.className }, props.children);
  }

  const Panel = (p) => R.createElement("div", null, p.children);
  window.DFL = {
    Focusable,
    GamepadButton,
    Navigation: {
      Navigate: (r) => toast("Navigate → " + r),
      NavigateBack: () => toast("Back"),
      OpenQuickAccessMenu: () => toast("Open Quick Access"),
      OpenMainMenu: () => toast("Open Steam menu"),
      OpenPowerMenu: () => toast("Open power menu"),
      NavigateToSteamWeb: (u) => toast("Steam web → " + u),
      NavigateToExternalWeb: (u) => toast("Browser → " + u),
      NavigateToChat: () => toast("Friends & chat"),
    },
    useParams: () => ({ appid: new URLSearchParams(location.search).get("trophies") }),
    showContextMenu: () => toast("Steam game menu (Play, Properties…)"),
    PanelSection: Panel,
    PanelSectionRow: Panel,
    ToggleField: Panel,
    ButtonItem: Panel,
    DropdownItem: Panel,
    SliderField: Panel,
    staticClasses: {},
    footerClasses: { BasicFooter: "mock-footer" },
    // A dialog with a text box, OK and Cancel (enough to type a name or the startup text in).
    ConfirmModal: (p) =>
      window.React.createElement(
        "div",
        { style: { background: "#222", color: "#fff", padding: 20, borderRadius: 6, width: 360, font: "14px sans-serif" } },
        window.React.createElement("b", null, p.strTitle),
        window.React.createElement("p", null, p.strDescription),
        p.children,
        window.React.createElement("button", { disabled: p.bOKDisabled, onClick: () => (p.onOK?.(), p.closeModal?.()) }, p.strOKButtonText || "OK"),
        " ",
        window.React.createElement("button", { onClick: () => p.closeModal?.() }, "Cancel"),
      ),
    TextField: (p) =>
      window.React.createElement("input", {
        value: p.value,
        autoFocus: true,
        onChange: p.onChange,
        onKeyDown: (e) => e.stopPropagation(), // (typing isn't the controller)
        style: { display: "block", width: "100%", marginBottom: 12 },
      }),
    showModal: (el) => {
      const box = document.body.appendChild(document.createElement("div"));
      box.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:100";
      const root = window.ReactDOM.createRoot(box);
      const Close = () => setTimeout(() => (root.unmount(), box.remove()));
      root.render(window.React.cloneElement(el, { closeModal: Close }));
      return { Close };
    },
  };

  // Cross-Deck-Bar Update: GitHub and the download made up (?update=available, ?update=error, ?update=offline; else up to date).
  let downloaded = 0;
  async function mockUpdate(m) {
    const how = new URLSearchParams(location.search).get("update");
    const current = window.__xmbInstalled ?? "1.0.1";
    if (m === "update_progress") return downloaded;
    await new Promise((done) => setTimeout(done, 1200));
    if (how === "error") return { current, error: "GitHub couldn't be reached" };
    if (how === "offline") return { current, error: "you're offline" };
    if (m === "check_update")
      return {
        current,
        version: how === "available" ? "1.0.2" : current,
        notes: "## What's new\n\n- **Cross-Deck-Bar Update** (these are made-up notes)\n- Another change\n- And a fix",
      };
    for (downloaded = 0; downloaded < 100; downloaded += 5) await new Promise((done) => setTimeout(done, 100));
    return { version: "1.0.2", path: "/tmp/Cross-Deck-Bar-1.0.2.zip", sha256: "mock" };
  }

  const store = {};
  window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit = {
    connect: () => ({
      routerHook: { addPatch: () => 0, removePatch() {} },
      toaster: {
        toast(t) {
          console.log("[toast]", t.title, "-", t.body);
        },
      },
      // No file browser in the preview: window.__xmbPick (a path) stands in for choosing a file.
      // (but a sound is chosen with the browser's own, so your own startup sound can be tried here)
      openFilePicker: async (_type, _start, _files, _hidden, _filter, extensions) =>
        !window.__xmbPick && extensions?.includes("mp3")
          ? new Promise((resolve, reject) => {
              const input = Object.assign(document.createElement("input"), { type: "file", accept: extensions.map((e) => "." + e).join() });
              input.oncancel = () => reject("User canceled");
              input.onchange = () => {
                const file = input.files[0];
                const reader = new FileReader();
                reader.onload = () => {
                  sessionStorage.setItem("xmbStartupSound", reader.result.split(",")[1]);
                  resolve({ path: "/home/deck/" + file.name, realpath: "/home/deck/" + file.name });
                };
                reader.readAsDataURL(file);
              };
              input.click();
            })
          : window.__xmbPick
            ? { path: window.__xmbPick, realpath: window.__xmbPick }
            : Promise.reject("User canceled"),
      // Of the pages read by way of Decky, just the patch notes (window.__xmbNews: others).
      fetchNoCors: async () =>
        new Response(
          JSON.stringify(
            window.__xmbNews ?? {
              appnews: { newsitems: [{ title: "SteamOS 3.7.13", date: 1755000000, tags: ["patchnotes", "stablechannel"], contents: "[p]General[/p][list][*][p]Fixed one thing[/p][/*][*][p]Improved another[/p][/*][/list]" }] },
            },
          ),
        ),
      // Settings are kept in memory; other backend methods can be faked with window.__xmbBackend.
      call: async (m, ...args) =>
        ["check_update", "download_update", "update_progress"].includes(m)
          ? mockUpdate(m)
          : m === "list_chat_images"
          ? Object.keys((window.__saved ||= {})).map((name) => ({ name, saved: window.__saved[name].at }))
          : m === "get_chat_image"
          ? window.__saved?.[args[0]]?.url
          : m === "delete_chat_image"
          ? delete (window.__saved ||= {})[args[0]]
          : m === "save_chat_image"
          ? (((window.__saved ||= {})[args[0]] = { at: Math.floor(Date.now() / 1000), url: "data:image/jpeg;base64," + args[1] }), true)
          : m === "get_settings"
          ? (store.s ?? JSON.parse(sessionStorage.getItem("xmbSettings") ?? "null")) // (kept over a reload: the trophy page is one)
          : m === "set_startup_sound"
            ? {}
            : m === "get_startup_sound"
              ? sessionStorage.getItem("xmbStartupSound")
              : m === "set_settings"
            ? ((store.s = args[0]), sessionStorage.setItem("xmbSettings", JSON.stringify(args[0])), true)
            : ((window.__xmbBackend?.[m] ?? mockBackend[m])?.(...args) ?? null),
    }),
  };

  // A small fake library (real app ids so Steam's CDN art loads).
  const now = Date.now() / 1000;
  const day = 86400;
  const games = [
    [1145360, "Hades", 0.2, 3100, true],
    [1245620, "ELDEN RING", 1, 9200, true],
    [367520, "Hollow Knight", 3, 2500, true],
    [413150, "Stardew Valley", 6, 14000, true],
    [504230, "Celeste", 12, 900, true],
    [620, "Portal 2", 40, 1300, true],
    [292030, "The Witcher 3: Wild Hunt", 90, 6000, true],
    [105600, "Terraria", 200, 4100, true],
    [1091500, "Cyberpunk 2077", 300, 3000, false],
    [570, "Dota 2", 0, 0, false],
    [1086940, "Baldur's Gate 3", 20, 5200, true],
    [588650, "Dead Cells", 60, 700, true],
    [2620629162, "Jak II: Renegade", 8, 400, true], // (a non-Steam game: its achievements from RetroAchievements)
  ].map(([appid, name, ago, mins, installed]) => ({
    appid,
    display_name: name,
    app_type: appid === 2620629162 ? 1073741824 : 1,
    rt_last_time_played: ago ? now - ago * day : 0,
    minutes_playtime_forever: mins,
    installed,
  }));
  // Two on the PC only, to be streamed from it: Steam still calls them installed.
  for (const g of games.filter((g) => [620, 292030].includes(g.appid)))
    Object.assign(g, { installed: true, local_per_client_data: undefined, most_available_per_client_data: { clientid: "1", installed: true, client_name: "DESKTOP" } });
  // Hades is on the PC as well as here; Stardew Valley is on the SD card.
  games[0].per_client_data = [{ clientid: "0", installed: true }, { clientid: "1", installed: true }];
  games[0].local_per_client_data = { clientid: "0", installed: true };
  const pick = (...ids) => games.filter((g) => ids.includes(g.appid));
  // Demos (a free trial is one too): not among Steam's games here, so they're found in everything.
  const demos = [
    [312060, "FINAL FANTASY XIV Online Free Trial", 2, 300, true],
    [1190000, "Car Mechanic Simulator 2021 Demo", 30, 20, false],
  ].map(([appid, display_name, ago, mins, installed]) => ({ appid, display_name, app_type: 8, rt_last_time_played: now - ago * day, minutes_playtime_forever: mins, installed }));
  // Software and tools, for Search's □.
  const others = [
    [431960, "Wallpaper Engine", 2, true],
    [365670, "Blender", 2, false],
    [1493710, "Proton Experimental", 4, true],
    [228980, "Steamworks Common Redistributables", 4, true],
  ].map(([appid, display_name, app_type, installed]) => ({ appid, display_name, app_type, rt_last_time_played: 0, minutes_playtime_forever: 0, installed }));
  // Soundtracks: one downloaded (its tracks play a short tone), one not.
  const music = [
    [9000001, "Hades Original Soundtrack", ["No Escape", "Out of Tartarus", "The Painful Way", "Mouth of Styx"], true],
    [9000002, "Celeste Original Soundtrack", ["Prologue", "First Steps", "Resurrections", "Awake"], false],
  ];
  const musicApps = music.map(([appid, name]) => ({ appid, display_name: name, app_type: 8192 }));
  // Real PS3 themes, unpacked into preview/themes/<id>/ as the plugin installs them (theme.json, scene.json, script.vsmx,
  // tex<n>.z, icons/) and listed (their ids) in preview/themes/index.json. Kept out of git: they're the themes' own.
  let local;
  const localThemes = () =>
    (local ??= fetch("themes/index.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((ids) => Promise.all(ids.map((id) => fetch(`themes/${id}/theme.json`).then((r) => r.json()))))
      .then((ts) => ts.map((t) => ({ ...t, path: `/home/deck/homebrew/settings/DeckyXMB/themes/${t.id}` })))
      .catch(() => []));
  // A file as base64, as the backend sends it.
  const fileB64 = async (url) => {
    const r = await fetch(url);
    if (!r.ok) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    let s = "";
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  };

  // The backend's saved data (trophy lists, DLC groups...), kept in sessionStorage so a reload finds it.
  const cacheOf = (kind) => JSON.parse(sessionStorage.getItem("xmbCache." + kind) ?? "{}");
  const mockBackend = {
    cache_get: (kind, key) => cacheOf(kind)[key] ?? null,
    cache_put: (kind, key, value) => {
      const c = cacheOf(kind);
      c[key] = value;
      sessionStorage.setItem("xmbCache." + kind, JSON.stringify(c));
      return true;
    },
    // RetroAchievements (Emuchievements' account): one game played on it.
    retro_games: () => ({ games: [{ id: 2845, title: "Jak II", console: "PlayStation 2", total: 40, earned: 13 }], error: "" }),
    retro_achievements: () =>
      ["Ruffian", "Mar's Heir", "Fast Fingers", "Krew's Kingdom", "Precursor Path"].map((name, i) => ({
        id: String(i + 1),
        name,
        description: `Do the ${name.toLowerCase()} thing.`,
        image: "",
        achieved: i < 2,
        unlocked: i < 2 ? Math.floor(Date.now() / 1000) - i * 86400 : 0,
        hidden: false,
        rarity: [62, 30, 12, 5, 2][i],
      })),
    // Steam Hunters' groups: two DLC packs for every other game (the last six of its trophies), none for the rest.
    trophy_groups: (appid) =>
      appid % 2
        ? []
        : [
            { name: "Extra Content Pack", appid: null, ids: ["ACH_12", "ACH_13", "ACH_14"] },
            { name: "Season Pass Episode", appid: null, ids: ["ACH_15", "ACH_16", "ACH_17"] },
          ],
    get_soundtrack: (appid) => {
      const [, , titles, downloaded] = music.find((m) => m[0] === appid) ?? [0, "", [], false];
      return {
        downloaded,
        tracks: titles.map((title, i) => ({ title, disc: 1, number: i + 1, seconds: 120 + 37 * i, path: downloaded ? `/music/${appid}/${i}.wav` : null })),
      };
    },
    load_soundtrack_audio: (path) => ({ data: toneWav(330 + 55 * Number(path.split("/").pop()[0])), mime: "audio/wav" }),
    // One installed PS3 theme (no art), slow to load so the "Please wait..." screen shows.
    // Songs' tags: a made-up artist for the soundtracks' tracks.
    // Spotify: ?spotify=none (not installed), signin, or signed in with a made-up library.
    // Apple Music: ?apple=signin is installed, and takes any email and password, then any code.
    apple_music: async (what, args) => {
      const on = new URLSearchParams(location.search).get("apple") === "signin";
      const at = (window.__apple ??= { field: "email", signedIn: false });
      if (what === "state") return { installed: on, installing: false, failed: false, removable: on, chosen: "", running: on, starting: false, signedIn: at.signedIn, ...(at.song ? { status: at.status, uri: `apple:track:t${at.n}`, title: at.song, artist: "The Examples", album: "City Lights", length: 190, position: 0, volume: 100, repeat: "off" } : {}) };
      if (what === "signin") return ((at.field = "email"), "open");
      if (what === "enter") return ((at.field = { email: "password", password: "code", code: "" }[args[0]]), (at.signedIn = args[0] === "code"), true);
      if (what === "library") return [{ uri: "apple:playlist:p.a", name: "Late Night Drive", sub: "Playlist", img: "" }, { uri: "apple:album:l.b", name: "City Lights", sub: "Album  ·  The Examples", img: "" }];
      if (what === "tracks") return ["Night Runner", "Paper Moon", "Low Tide"].map((name, i) => ({ uri: `apple:track:t${i}`, name, artist: "The Examples", album: "City Lights", ms: 190000, img: "", playable: i !== 1 }));
      if (what === "play") return ((at.song = ["Night Runner", "Paper Moon", "Low Tide"][args[1]]), (at.n = args[1]), (at.status = "Playing"), true);
      if (what === "control") return ((at.status = args[0] === "pause" || (args[0] === "toggle" && at.status === "Playing") ? "Paused" : "Playing"), true);
      if (what === "screen") return { field: at.field, error: "", signedIn: at.signedIn };
      return true;
    },
    spotify: async (what, args) => {
      const mode = new URLSearchParams(location.search).get("spotify");
      const sp = (window.__sp ??= { installed: mode !== "none", login: mode === "signin", playing: null, paused: false });
      if (what === "state") return { installing: sp.installing, installed: sp.installed, removable: sp.installed, running: sp.running, ready: sp.running && !sp.login, login: sp.running && sp.login, ...(sp.playing ? { status: sp.paused ? "Paused" : "Playing", uri: sp.playing.uri, title: sp.playing.name, artist: sp.playing.artist, album: sp.playing.album, length: 190, position: 5, volume: 100, shuffle: false, repeat: "off" } : {}) };
      const songs = ["Night Runner", "Paper Moon", "Low Tide"].map((name, i) => ({ uri: `spotify:track:t${i}`, uid: "", name, artist: "The Examples", album: "City Lights", ms: 190000, img: "" }));
      if (what === "install") return (sp.installing = true), setTimeout(() => ((sp.installed = true), (sp.installing = false), (sp.login = true)), 6000), true;
      if (what === "uninstall") return !(sp.installed = sp.running = false);
      if (what === "start") return (sp.running = true);
      if (what === "close") return (sp.playing = null), (sp.running = false), true;
      if (what === "library") return [["liked", "Liked Songs", "Playlist"], ["spotify:playlist:a", "Late Night Drive", "Playlist  ·  Sample"], ["spotify:album:b", "City Lights", "Album  ·  The Examples"]].map(([uri, name, sub]) => ({ uri, name, sub, img: "" }));
      if (what === "tracks") return songs;
      if (what === "play") return !!(sp.playing = songs.find((t) => t.uri === args[1]));
      if (what === "control") return (sp.paused = args[0] === "toggle" ? !sp.paused : args[0] === "pause" || args[0] === "stop"), true;
      return null;
    },
    delete_songs: async (p) => p.length,
    write_music_tags: async () => true,
    delete_music_folder: async () => true,
    rename_music_folder: async (p, n) => p.replace(/[^/]*$/, n),
    music_cover: async (path) => (path.includes("SR4") ? `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#4a2a80"/><circle cx="100" cy="100" r="60" fill="#e8c040"/></svg>')}` : null),
    list_music: async () =>
      [["Loose Song", ""], ["Another One", ""], ["Track One", "SR4"], ["Track Two", "SR4"]].map(([name, dir]) => ({ path: `/home/deck/Music/${dir ? dir + "/" : ""}${name}/0.wav`, name, dir: `/home/deck/Music${dir ? "/" + dir : ""}`, top: !dir })),
    music_tags: async (paths) => Object.fromEntries(paths.map((p) => [p, { title: '', artist: p.includes('SR4') ? '' : 'Darren Korb', album: '', genre: p.includes('Loose') ? 'Rock' : '', number: 0, disc: 0, seconds: 236, released: '', codec: 'mp3', rate: 44100, bitrate: 192000, size: 17825792 }])),
    // Video files: two in Videos, and one in each folder added.
    list_videos: async (folders) =>
      ['/home/deck/Videos', '/home/deck/Videos', ...folders].map((dir, i) => ({ path: `${dir}/clip-${i + 1}.mp4`, name: `My video ${i + 1}`, size: (i + 1) * 48e6, album: dir.split('/').pop(), mtime: Math.floor(Date.now() / 1000) - (i + 2) * 86400 })),
    video_thumb: async () => null,
    delete_video: async () => true,
    trim_video: async () => "clip-1 (cut).mp4",
    // (made up: the Deck reads its own. ?browsers=1 for a single one, ?browsers=0 for none)
    list_browsers: async () => {
      const n = Number(window.__browsers ?? new URLSearchParams(location.search).get("browsers") ?? 2); // (__browsers: one "uninstalled" mid-test)
      return { browsers: [{ id: "org.mozilla.firefox.desktop", name: "Firefox", exe: "/usr/bin/flatpak", args: ["run", "org.mozilla.firefox"] }, { id: "com.google.Chrome.desktop", name: "Google Chrome", exe: "/usr/bin/flatpak", args: ["run", "com.google.Chrome"] }].slice(0, n), default: "" };
    },
    list_wallpapers: async () => [
      { id: "1", title: "OG Xbox Dashboard Background", type: "web", url: "wallpaper-mock.html" },
      { id: "2", title: "Colorful Matrix", type: "web", url: "wallpaper-mock.html?b" },
    ],
    list_themes: async () => [
      ...(await localThemes()),
      {
        id: "mock-theme",
        name: "Mock Theme",
        author: "Someone",
        comment: "A theme for trying the theme screens.",
        path: "/home/deck/homebrew/settings/DeckyXMB/themes/mock-theme",
      },
      { id: "mock-dynamic", name: "Mock Dynamic Theme", author: "Someone Else", dynamic: true },
    ],
    get_theme_preview: async (id) =>
      (await localThemes()).some((t) => t.id === id)
        ? `themes/${id}/screenshot.png`
        : "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_hero.jpg",
    get_theme_scene: async (id) => ({ scene: await (await fetch(`themes/${id}/scene.json`)).text(), script: await fileB64(`themes/${id}/script.vsmx`) }),
    get_theme_texture: (id, i) => fileB64(`themes/${id}/tex${i}.z`),
    get_theme: async (id) => {
      const local = (await localThemes()).find((t) => t.id === id);
      if (local) {
        const at = (f) => `themes/${id}/${f}`;
        return {
          iconData: Object.fromEntries(local.icons.map((n) => [n, at(`icons/${n}.png`)])),
          backgroundData: local.background ? at(local.background) : null,
          scene: local.scene,
        };
      }
      return new Promise((r) =>
        setTimeout(
          () =>
            r(
              id === "mock-theme"
                ? {
                    iconData: {},
                    backgroundData:
                      "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2210%22%3E%3Crect width=%2216%22 height=%2210%22 fill=%22%23234%22/%3E%3C/svg%3E",
                  }
                : null,
            ),
          1200,
        ),
      );
    },
  };
  window.collectionStore = {
    allAppsCollection: { allApps: [...games, ...demos, ...others] },
    GetCollection: (id) =>
      id === "type-games"
        ? { allApps: games }
        : id === "type-music"
          ? { allApps: musicApps }
          : id === "favorite"
            ? { displayName: "Favorites", allApps: pick(1145360, 367520, 504230) }
            : null,
    userCollections: [
      { id: "favorite", displayName: "Favorites", allApps: [] },
      { id: "rpg", displayName: "RPGs", allApps: pick(1245620, 292030, 1086940, 1091500) },
      { id: "indie", displayName: "Indies", allApps: pick(1145360, 367520, 413150, 504230, 588650) },
      { id: "emu", displayName: "Emulation", allApps: [] },
    ],
  };
  // (the user's collections can be renamed and deleted)
  for (const c of window.collectionStore.userCollections.slice(1)) {
    Object.assign(c, { bIsEditable: true, bIsDeletable: true, Save: async () => {} });
    c.Delete = async () => void window.collectionStore.userCollections.splice(window.collectionStore.userCollections.indexOf(c), 1);
  }
  window.collectionStore.NewUnsavedCollection = (name) => {
    const c = { id: "new-" + name, displayName: name, allApps: [], bIsEditable: true, bIsDeletable: true, bAllowsDragAndDrop: true };
    c.Save = async () => void (window.collectionStore.userCollections.includes(c) || window.collectionStore.userCollections.push(c));
    c.Delete = async () => void window.collectionStore.userCollections.splice(window.collectionStore.userCollections.indexOf(c), 1);
    return c;
  };
  const made = window.collectionStore.GetCollection;
  const favorite = { ...made("favorite"), bAllowsDragAndDrop: true };
  for (const c of window.collectionStore.userCollections.slice(1)) c.bAllowsDragAndDrop = true;
  window.collectionStore.AddOrRemoveApp = (ids, on, id) => {
    const c = window.collectionStore.GetCollection(id);
    const all = window.collectionStore.allAppsCollection.allApps;
    c.allApps = c.allApps.filter((a) => !ids.includes(a.appid)).concat(on ? all.filter((a) => ids.includes(a.appid)) : []);
  };
  const named = (id) => (id === "favorite" ? favorite : made(id));
  window.collectionStore.GetCollection = (id) => window.collectionStore.userCollections.slice(1).find((c) => c.id === id) ?? named(id);
  // ThemeDeck's backend, reached through Decky (a short tone stands in for a track).
  function toneWav(freq) {
    const rate = 8000,
      n = rate * 2,
      buf = new DataView(new ArrayBuffer(44 + n));
    const str = (o, s) => [...s].forEach((c, i) => buf.setUint8(o + i, c.charCodeAt(0)));
    str(0, "RIFF");
    buf.setUint32(4, 36 + n, true);
    str(8, "WAVEfmt ");
    buf.setUint32(16, 16, true);
    buf.setUint16(20, 1, true);
    buf.setUint16(22, 1, true);
    buf.setUint32(24, rate, true);
    buf.setUint32(28, rate, true);
    buf.setUint16(32, 1, true);
    buf.setUint16(34, 8, true);
    str(36, "data");
    buf.setUint32(40, n, true);
    for (let i = 0; i < n; i++) buf.setUint8(44 + i, 128 + 40 * Math.sin((2 * Math.PI * freq * i) / rate));
    let bin = "";
    new Uint8Array(buf.buffer).forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }
  window.__music = [];
  window.DeckyBackend = {
    call: async (route, plugin, method, ...args) => {
      // Decky's install, stood in for: the "new copy" says it's started a moment later.
      if (route === "utilities/install_plugin") {
        setTimeout(() => {
          setTimeout(() => {
            window.__xmbInstalled = args[0];
            if (window.__crossDeckBarUpdate) window.__crossDeckBarUpdate.done = true;
          }, 1500);
        }, 300);
        return;
      }
      if (route !== "loader/call_plugin_method" || plugin !== "ThemeDeck") throw new Error("Python Exception");
      if (method === "get_tracks")
        return { 1145360: { path: "/music/hades.wav", volume: 1, loop: true }, 1245620: { path: "/music/elden.wav", volume: 0.5, loop: true } };
      if (method === "load_track_audio") {
        window.__music.push("load " + args[0]);
        return { data: toneWav(args[0].includes("hades") ? 330 : 220), mime: "audio/wav" };
      }
      throw new Error("Python Exception");
    },
  };
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    window.__music.push("play");
    this.muted = true; // keep the preview quiet
    return origPlay.call(this);
  };
  const origPause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause = function () {
    window.__music.push("pause");
    return origPause.call(this);
  };

  // Steam's friends store (same getter names as on the device), with made-up friends.
  const avatarSvg = (hue, face) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='hsl(${hue},45%,38%)'/><circle cx='32' cy='26' r='13' fill='hsl(${hue},60%,75%)'/><rect x='14' y='42' width='36' height='22' rx='11' fill='hsl(${hue},60%,75%)'/><text x='32' y='31' font-size='12' text-anchor='middle' fill='hsl(${hue},45%,25%)' font-family='sans-serif'>${face}</text></svg>`,
    );
  const friend = (name, hue, state, game = "", appid = 0, rp = "", status = "") => ({
    is_friend: true,
    steamid64: "7656119" + Math.floor(Math.random() * 1e10),
    display_name: name,
    current_game_name: game,
    current_game_rich_presence: rp,
    localized_online_status: status || (state === "offline" ? "Last online 3 days ago" : state === "away" ? "Away" : "Online"),
    GetCommunityProfileURL: () => "https://steamcommunity.com/id/" + name.toLowerCase(),
    persona: {
      is_online: state !== "offline",
      is_ingame: state === "ingame",
      is_awayOrSnooze: state === "away",
      avatar_url_medium: avatarSvg(hue, name[0]),
      avatar_url_full: avatarSvg(hue, name[0]),
      m_unGamePlayedAppID: appid,
    },
    // (a mini-profile: a level, and for some an animated background, as a real one's)
    miniProfileData: {
      player_level: 10 + (hue % 90),
      m_communityData: {
        profile_background:
          hue % 3 === 1
            ? {
                "video/webm": "https://shared.akamai.steamstatic.com/community_assets/images/items/1768020/185fad255ac235c64fe76101e26ce15097781c78.webm",
                "video/mp4": "https://shared.akamai.steamstatic.com/community_assets/images/items/1768020/a3e542dc27470ba85a55c22071015a2f1d494ad6.mp4",
              }
            : {},
      },
      EnsureCommunityDataLoaded() {},
    },
  });
  window.friendStore = {
    allFriends: [
      friend("Nova", 280, "ingame", "ELDEN RING", 1245620, "Exploring Limgrave"),
      friend("Riley", 200, "ingame", "Hades", 1145360, "Escaping Tartarus"),
      friend("Sam", 20, "online"),
      friend("Jordan", 120, "away"),
      friend("Alex", 330, "online"),
      friend("Kai", 40, "offline", "", 0, "", "Last online 17 hours ago"),
      friend("Morgan", 160, "offline"),
      friend("Quinn", 0, "ingame", "Stardew Valley", 413150, ""),
    ],
    // You (the friends UI's store): your status as set (1 Online, 3 Away, 7 Invisible), and your level.
    m_FriendsUIFriendStore: {
      m_eUserPersonaState: 1,
      self: friend("Cal", 45, "online"),
      SetUserPersonaState(state) {
        this.m_eUserPersonaState = state;
      },
    },
  };

  // The accounts saved on the device (Steam's login store): yours and a second one, each with its picture.
  const account = (accountName, personaName, hue) => ({ accountName, personaName, avatarUrl: avatarSvg(hue, personaName[0]), rememberPassword: true, hasPin: false });
  window.loginStore = { m_strAccountName: "cal", m_vecLoginUsers: [account("cal", "Cal", 45), account("second", "Player Two", 280)] };

  // (Alex and Jordan as the accounts with an invite and a message waiting)
  for (const [at, account] of [[4, 1], [3, 3], [5, 3000]]) window.friendStore.allFriends[at].steamid64 = String(76561197960265728n + BigInt(account));
  // (profile cards: your and Alex's level progress and trophies by grade, as if just read)
  window.friendStore.m_FriendsUIFriendStore.self.steamid64 = String(76561197960265728n + 5000n);
  const cardStats = (level, percent, platinum, gold, silver, bronze) => ({ level, percent, tiers: { platinum, gold, silver, bronze }, levelAt: Date.now(), tiersAt: Date.now() });
  localStorage.setItem("DeckyXMB.cardStats", JSON.stringify({ [String(76561197960265728n + 5000n)]: cardStats(55, 12, 8, 173, 239, 216), [String(76561197960265728n + 1n)]: cardStats(70, 73, 0, 5, 39, 130) }));
  // (Riley's Hades is in a lobby, so Join Game is offered on them)
  Object.assign(window.friendStore.allFriends[1].persona, { is_in_joinable_game: true, is_in_valid_lobby: true, m_game_lobby_id: "109775240000000000" });
  // (Notifications: an invite, a friend request and a message waiting; accepting or declining takes one away)
  const people = { 1: friend("Alex", 330, "ingame", "Portal 2", 620), 2: friend("Robin", 90, "online"), 3: friend("Jordan", 120, "away") };
  const ui = window.friendStore.m_FriendsUIFriendStore;
  const incoming = new Set([2]);
  const invite = (id) => ({
    unAccountIDInviter: id,
    appID: 620,
    rtTimestamp: Math.floor(Date.now() / 1000) - 300,
    AcceptGameInvite() {
      pending.length = 0;
      toast("Invite accepted");
      window.__gameReady?.();
    },
    DismissInvite() {
      pending.length = 0;
    },
  });
  const pending = [invite(1)];
  ui.m_setIncomingInviteAccountIDs = incoming;
  // (Add Friend: any code is a stranger, but those ending in 0, which are nobody's)
  ui.self.accountid = 123456789;
  ui.GetPlayer = (id) => people[id] ?? (id % 10 ? stranger() : { persona: {} });
  ui.SendFriendInvite = async () => ({ eResult: 1 });
  function stranger() {
    const s = friend("SamplePlayer", 210, "online");
    s.persona.m_strPlayerName = "SamplePlayer";
    return s;
  }
  ui.SendFriendInviteBySteamID = () => (incoming.clear(), toast("Friend request accepted"));
  ui.RemoveFriendBySteamID = () => incoming.clear();
  window.g_FriendsUIApp = {
    ChatStore: {
      GameInviteStore: { GetPendingInvites: () => pending },
      FriendChatStore: {
        GetUnreadFriendMessageCount: () => 1,
        m_rgFriendChats: [
          { m_unAccountIDFriend: 3, unread_message_count: 1, time_last_message: Math.floor(Date.now() / 1000) - 90000, m_strLastMessage: "you on tonight?" },
          { m_unAccountIDFriend: 1, unread_message_count: 0, time_last_message: Math.floor(Date.now() / 1000) - 600000, m_strLastMessage: "gg, same time next week" },
        ],
      },
    },
    UIStore: { ShowFriendChatDialog() {} },
  };

  const chatStore = window.g_FriendsUIApp.ChatStore.FriendChatStore;
  const t = Math.floor(Date.now() / 1000);
  const said = (from, at, text) => ({ unAccountID: from, rtTimestamp: at, strMessageInternal: text });
  for (const chat of chatStore.m_rgFriendChats) {
    const who = chat.m_unAccountIDFriend;
    Object.assign(chat, {
      m_rgChatMessages: [
        said(who, t - 90400, "You on tonight?"),
        said(0, t - 90300, "Yeah, give me ten minutes"),
        said(0, t - 90280, "Just finishing this level"),
        said(who, t - 90100, "Cool [emoticon]steamhappy[/emoticon]"),
        said(who, t - 90050, '[sticker type="Black Cat" limit="0"][/sticker]'),
        said(who, t - 90000, chat.m_strLastMessage),
      ],
      m_bReceivedChatLogs: true,
      LoadChatLogs() {},
      IsMoreHistoryAvailable: () => false,
      OnActivate() {
        this.unread_message_count = 0;
      },
      async SendChatMessage(text) {
        this.m_rgChatMessages.push(said(0, Math.floor(Date.now() / 1000), text));
      },
    });
  }
  const jordan = chatStore.m_rgFriendChats.find((c) => c.m_unAccountIDFriend === 3);
  jordan.m_rgChatMessages.splice(
    -1,
    0,
    said(3, t - 90040, "[img src=https://cdn.cloudflare.steamstatic.com/steam/apps/620/header.jpg][/img]"),
    said(3, t - 90010, '[video src=https://cdn.cloudflare.steamstatic.com/steam/apps/81613/movie480.mp4 type=video/mp4][url=x]x[/url][/video]'),
    said(3, t - 90020, '[lobbyinvite appid="620" lobbyid="1"][/lobbyinvite]'),
  );
  const live = { appID: 620, AcceptGameInvite: () => (toast("Invite accepted"), window.__gameReady?.()), DismissInvite() {} };
  Object.assign(window.g_FriendsUIApp.ChatStore.GameInviteStore, {
    m_mapGameInvites: new Map([[3, new Map([[t - 90020, live]])]]),
    m_mapLatestInvite: new Map([[3, live]]),
  });
  people[3].persona.m_unGamePlayedAppID = 620;
  chatStore.GetFriendChat = (id) => chatStore.m_rgFriendChats.find((c) => c.m_unAccountIDFriend === id);

  // Party Chat's Discord call: Steamcord's backend (with ?steamcord).
  window.DeckyBackend ??= { call: async () => {} };
  const otherCall = window.DeckyBackend.call.bind(window.DeckyBackend);
  window.DeckyBackend.call = async (route, plugin, method, ...args) => {
    if (plugin !== "Steamcord") return otherCall(route, plugin, method, ...args);
    if (method === "get_discord_runtime") return { enabled: window.__discordOn !== false };
    if (method === "set_discord_runtime") {
      if (args[0]) window.__discordReadyAt = Date.now() + 4000;
      return { ok: true, enabled: (window.__discordOn = args[0]) };
    }
    if (method === "get_state") {
      const up = Date.now() >= (window.__discordReadyAt ?? 0);
      return { loaded: up, logged_in: up, vc: window.__discordVc ?? null };
    }
    if (method === "disconnect_vc") return (window.__discordVc = null);
    if (method === "dm_call") return (window.__discordVc = { channel_id: args[0] });
    if (method === "get_dm_channels") return ["Harper", "Casey", "Ash", "Ellis"].map((n, i) => ({ id: ["8", "3", "1", "5"][i], type: 1, last_message_id: String(900 - i), recipients: [{ id: ["8", "3", "1", "5"][i], username: n, global_name: n, avatar: null, relationship: 1, status: n === "Harper" ? "offline" : "online" }] }));
    if (method === "open_dm") return { id: args[0] };
    if (method === "get_friends") return { friends: ["Ash", "Blair", "Casey", "Devon", "Ellis", "Finley", "Gray", "Harper"].map((n, i) => ({ id: String(i + 1), username: n, global_name: n, avatar: null, status: i < 4 ? "online" : i < 6 ? "idle" : "offline" })) };
    return true;
  };

  // Party Chat's Steam call: rings, then they're on the line a moment later.
  const voice = {
    account: 0, joined: false, muted: false, input: 1, output: 1,
    GetActiveOneOnOneVoiceChatAccountID() { return this.account; },
    BIsAccountFullyConnectedToActiveVoiceChat() { return this.joined; },
    InitiateFriendChat(a) { this.account = a; this.joined = false; setTimeout(() => (this.joined = !!this.account), 2500); },
    OnUserEndVoiceChat() { this.account = 0; this.joined = false; },
    m_VoiceCallState: { m_bInitiatedOneOnOneCall: true },
    silent: false, theyMuted: true,
    GetUserMutedRemotely() { return this.joined && this.theyMuted; },
    GetPerUserMuting() { return this.silent; },
    SetPerUserMuting(a, on) { this.silent = on; },
    IsMicMuted() { return this.muted; },
    ToggleMicMuting() { this.muted = !this.muted; },
    GetVoiceInputGain() { return this.input; },
    GetVoiceOutputGain() { return this.output; },
    SetVoiceInputGain(g) { this.input = g; },
    SetVoiceOutputGain(g) { this.output = g; },
    ConvertSliderToGainValue: (v, max) => (v <= 50 ? v / 50 : 1 + (max - 1) * ((v - 50) / 50)),
    ConvertGainValueToSliderValue: (g, max) => (g <= 1 ? 50 * g : 50 + ((g - 1) / (max - 1)) * 50),
  };
  window.g_FriendsUIApp.ChatStore.VoiceChat = voice;

  // Starting a game: here it's "ready" a moment later, so the launch and its startup splash are seen through.
  const history = { location: { pathname: "/library/home" }, push() {}, replace() {}, goBack() {} };
  window.SteamUIStore = { WindowStore: { GamepadUIMainWindowInstance: { m_history: history } } };
  window.__gameReady = () => setTimeout(() => history.push("/apprunning"), 1200);

  // ?ingame=<appid>: that game running, for the XMB over it (its page and buttons are Steam's: preview.tsx opens it).
  const inGame = Number(new URLSearchParams(location.search).get("ingame"));
  if (inGame) {
    const app = () => games.find((g) => g.appid === inGame);
    window.SteamUIStore = {
      RunningApps: [{ appid: inGame, app_type: 1 }],
      WindowStore: {
        GamepadUIMainWindowInstance: {
          MainRunningAppID: inGame,
          get MainRunningApp() {
            return app();
          },
        },
      },
    };
  }

  // ?running=<appid>,<appid>...: games running (&paused=<appid>,...: those of them Pause Games has frozen).
  const listOf = (key) => (new URLSearchParams(location.search).get(key) ?? "").split(",").filter(Boolean).map(Number);
  if (listOf("running").length) {
    window.SteamUIStore.RunningApps = listOf("running").map((appid) => ({ appid, app_type: 1, display_name: games.find((g) => g.appid === appid)?.display_name, gameid: String(appid) }));
  }
  mockBackend.paused_games = (ids) => ids.filter((id) => listOf("paused").includes(id));
  mockBackend.resume_game = () => null;
  // Compare Trophies with Alex: the games you both own (as if just read), and what they've unlocked in each.
  const shared = games.filter((g) => g.appid < 0x80000000).slice(0, 12).map((g, i) => ({ appid: g.appid, name: g.display_name, mine: { got: i === 1 ? 18 : (i * 5) % 17, total: 18 }, theirs: { got: i === 2 ? 18 : (i * 7) % 13, total: 18 }, played: 1000 - i }));
  localStorage.setItem("DeckyXMB.compare", JSON.stringify({ [String(76561197960265728n + 1n)]: { at: Date.now(), data: shared } }));
  localStorage.removeItem("DeckyXMB.compareUnlocks");
  window.__friendsWhoPlay = () => [1, 3, 4, 5].map((i) => window.friendStore.allFriends[i].steamid64 ?? window.friendStore.allFriends[i].persona.m_steamid.ConvertTo64BitString());
  mockBackend.get_friend_trophies = () => ({ unlocked: Object.fromEntries([0, 1, 2, 4, 6, 9, 12].map((n) => ["ACH_" + n, 1750000000 + n * 86400])) });

  // Each game's details: here only the room it takes (Delete's question says how much).
  window.appDetailsStore ??= { RequestAppDetails: async (id) => ({ lDiskUsageBytes: (2 + (id % 40)) * 2 ** 30 }) };
  window.appStore = {
    GetAppOverviewByAppID: (id) => {
      const g = [...games, ...demos, ...others].find((g) => g.appid === id);
      const c = window.__compat?.(id) ?? 3;
      return g && Object.assign(g, { steam_deck_compat_category: c, steam_os_compat_category: c === 3 ? 2 : c === 1 ? 1 : 0 });
    },
    // Album covers: a game's portrait art stands in for the first soundtrack's; the second has none.
    GetAlbumCoverURLForApp: (a) => (a.appid === 9000001 ? "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_600x900.jpg" : ""),
  };
  window.App = { m_CurrentUser: { strPersonaName: "Cal" } };
  // Theme Shuffle: __closeGame() as a game closing, __wake() as the system waking (and a reload is Steam starting).
  const lifetimes = new Set();
  window.__closeGame = () => lifetimes.forEach((cb) => cb({ unAppID: 620, bRunning: false }));
  const wakes = new Set();
  window.__wake = () => wakes.forEach((cb) => cb());
  const sleepService = {
    NotifyResumeFromSuspendHandler: { name: "SleepManager.NotifyResumeFromSuspend#1" },
    RegisterForNotifyResumeFromSuspend: (cb) => (wakes.add(cb), { unregister: () => wakes.delete(cb) }),
  };

  // Steam's list of launches under way, with its object for the one the preview makes (?elsewhere).
  const actionWatchers = { start: new Set(), ask: new Set(), task: new Set() };
  window.__gameActions = { m_mapGameActions: new Map(), ShowGameLaunchingDialog() {} };

  window.SteamClient = {
    GameSessions: { RegisterForAppLifetimeNotifications: (cb) => (lifetimes.add(cb), { unregister: () => lifetimes.delete(cb) }) },
    User: { RestartAsUser: (name) => toast("RestartAsUser(" + name + ")"), RestartToLoginScreen: () => toast("RestartToLoginScreen()") },
    Downloads: new Proxy({}, { get: (_, k) => window.__downloads?.[k] ?? (() => {}) }),
    Installs: new Proxy(
      {},
      {
        get: (_, k) =>
          window.__installs?.[k] ??
          // Deleting: here the game stops being installed a moment later, nothing really removed.
          (k === "OpenUninstallWizard" ? (ids) => setTimeout(() => games.filter((g) => ids.includes(g.appid)).forEach((g) => (g.installed = false)), 2500) : () => {}),
      },
    ),
    Apps: {
      // ?elsewhere: the account's already playing on another computer, so Steam asks before going on.
      RunGame: (id) => {
        toast("RunGame(" + id + ")");
        if (!new URLSearchParams(location.search).has("elsewhere")) return window.__gameReady();
        // (in a Deck's order: the XMB hears of each thing first, Steam's object for the launch made after its start)
        const map = window.__gameActions.m_mapGameActions;
        map.clear();
        actionWatchers.start.forEach((cb) => cb(1, String(id), "LaunchApp"));
        const action = { OnGameActionUserRequest: () => toast("Steam's own box") };
        map.set(1, action);
        setTimeout(() => actionWatchers.task.forEach((cb) => cb(1, String(id), "LaunchApp", "KickingOtherSession", "")), 200);
        setTimeout(() => {
          const asked = [String(id), "LaunchApp", "KickingOtherSession", "Wallpaper Engine"];
          actionWatchers.ask.forEach((cb) => cb(1, ...asked));
          action.OnGameActionUserRequest(...asked);
        }, 300);
      },
      RegisterForGameActionStart: (cb) => (actionWatchers.start.add(cb), { unregister: () => actionWatchers.start.delete(cb) }),
      RegisterForGameActionUserRequest: (cb) => (actionWatchers.ask.add(cb), { unregister: () => actionWatchers.ask.delete(cb) }),
      RegisterForGameActionTaskChange: (cb) => (actionWatchers.task.add(cb), { unregister: () => actionWatchers.task.delete(cb) }),
      ContinueGameAction: (a, what) => (toast("ContinueGameAction(" + what + ")"), window.__gameReady()),
      CancelGameAction: () => toast("CancelGameAction()"),
      LoadEula: async () => [{ id: "eula_0", url: "http://preview.invalid/eula/0", version: 1 }],
      MarkEulaAccepted: (a, id, v) => toast("MarkEulaAccepted(" + a + ")"),
      GetFriendsWhoPlay: async () => window.__friendsWhoPlay(),
      GetMyAchievementsForApp: async (appid) => {
        await new Promise((r) => setTimeout(r, 250));
        if (appid >= 0x80000000) return { result: 1, data: { rgAchievements: [] } }; // (Steam has none for non-Steam games)
        const names = [
          "First Steps",
          "Getting Warmer",
          "Collector",
          "Untouchable",
          "Speed Demon",
          "Night Owl",
          "Completionist",
          "Explorer",
          "Big Spender",
          "Perfectionist",
          "Lucky Break",
          "Veteran",
          "Social Butterfly",
          "Marathon",
          "Master of All",
          "Secret Ending",
          "Hoarder",
          "No Hit Run",
        ];
        const rgAchievements = names.map((n, i) => {
          const hue = (i * 47) % 360;
          const img =
            "data:image/svg+xml," +
            encodeURIComponent(
              `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='hsl(${hue},55%,35%)'/><circle cx='32' cy='30' r='16' fill='hsl(${hue},70%,65%)'/><text x='32' y='37' font-size='20' text-anchor='middle' fill='white' font-family='sans-serif'>${i + 1}</text></svg>`,
            );
          // (how many are earned differs by game: all of some, none of others)
          const achieved = i < [18, 0, 9, 13, 4, 18][appid % 6] && (appid % 6 === 0 || i % 3 !== 2);
          return {
            strID: "ACH_" + i,
            strName: n,
            strDescription: `Do the thing number ${i + 1} in this game.`,
            bAchieved: achieved,
            rtUnlocked: achieved ? now - (20 - i) * day * 3 : 0,
            strImage: img,
            bHidden: i === 15,
            flMaxProgress: i === 9 ? 50 : 0,
            flCurrentProgress: i === 9 ? 31 : 0,
            flAchieved: [72, 55, 40, 4.2, 18, 33, 2.1, 61, 25, 7.5, 49, 12, 38, 8.8, 1.4, 6, 29, 0.9][i],
          };
        });
        return { result: 1, data: { rgAchievements } };
      },
      StreamGame: (appid, client) => toast("Stream " + appid + " from " + client),
      RegisterForAppDetails: (appid, cb) => {
        const t = setTimeout(() => cb({ achievements: appid === 570 ? { nTotal: 0 } : { nAchieved: appid % 37, nTotal: 40 + (appid % 23) } }), 300);
        return { unregister: () => clearTimeout(t) };
      },
    },
    // Screenshots: ten of Hades (a grid of rows), one of Steam itself (files served from steamloopback.host, so not shown here).
    Screenshots: {
      GetAllLocalScreenshots: async () =>
        [...Array.from({ length: 10 }, (_, i) => [1145360, i + 1, 3 + i * 3]), [7, 11, 1]].map(([app, h, daysAgo]) => ({
          nAppID: app,
          hHandle: h,
          publishedFileID: [2, 5, 8].includes(h) ? String(9000 + h) : "0", // (three uploaded)
          nWidth: 1280,
          nHeight: 800,
          nCreated: now - daysAgo * day,
          strCaption: h === 2 ? "Final boss" : "",
          strUrl: `screenshots/${app}/screenshots/2026090${h}120000_1.jpg`,
        })),
    },
    Settings: {
      GetAvailableLanguages: async () => ["english", "french", "german", "japanese", "spanish", "schinese"].map((s, i) => ({ language: i, strShortName: s })),
      GetCurrentLanguage: async () => lang,
      SetCurrentLanguage: (l) => ((lang = l), toast("Language → " + l)),
      SetHostname: (h) => toast("Hostname → " + h),
      SetSetting: () => {},
    },
    InstallFolder: {
      GetInstallFolders: async () => [
        { nFolderIndex: 0, bIsDefaultFolder: true, strDriveName: "nvme0n1p8", strFolderPath: "/home/deck/.local/share/Steam", bIsMounted: true, bIsFixed: true, nCapacity: 476e9, nFreeSpace: 121e9 },
        { nFolderIndex: 1, strDriveName: "mmcblk0p1", strFolderPath: "/run/media/mmcblk0p1", bIsMounted: true, bIsFixed: false, nCapacity: 512e9, nFreeSpace: 88e9, vecApps: [{ nAppID: 413150 }] },
      ],
    },
    System: {
      Network: Object.fromEntries(
        ["RegisterForDeviceChanges", "RegisterForConnectivityTestChanges"].map((k) => [
          k,
          (cb) => (window.__netListeners.add(cb), { unregister: () => window.__netListeners.delete(cb) }),
        ]),
      ),
      GetSystemInfo: async () => ({ sHostname: "steamdeck", sOSName: "SteamOS", sOSVersionId: "3.7.13" }),
      SuspendPC: () => toast("Suspend"),
      RestartPC: () => toast("Restart"),
      ShutdownPC: () => toast("Shut down"),
      SwitchToDesktop: () => toast("Desktop mode"),
      Audio: (() => {
        const devs = [
          { id: 340, sName: "Corsair HS65 SURROUND", bHasOutput: true, bHasInput: true, flOutputVolume: 0.7, flInputVolume: 0.4 },
          { id: 341, sName: "HDMI / DisplayPort", bHasOutput: true, bHasInput: false, flOutputVolume: 1, flInputVolume: 0 },
        ];
        const pick = { 0: -1, 1: -1 };
        return {
          GetDevices: async () => ({
            activeOutputDeviceId: pick[1] < 0 ? 340 : pick[1],
            activeInputDeviceId: pick[0] < 0 ? 340 : pick[0],
            overrideOutputDeviceId: pick[1],
            overrideInputDeviceId: pick[0],
            vecDevices: devs,
          }),
          SetDeviceVolume: (id, dir, v) => {
            const d = devs.find((d) => d.id === id);
            d[dir ? "flOutputVolume" : "flInputVolume"] = v;
            toast(`Volume ${dir ? "out" : "in"} ${d.sName} ${v}`);
          },
          SetDefaultDeviceOverride: (id, dir) => {
            pick[dir] = id;
            toast(`Device ${dir} → ${id}`);
          },
          ClearDefaultDeviceOverride: (dir) => {
            pick[dir] = -1;
            toast(`Device ${dir} → default`);
          },
          // (the preview can call window.mockVolume(id, channel, volume) as the volume buttons would)
          RegisterForDeviceVolumeChanged: (cb) => {
            window.mockVolume = (id, ch, v) => {
              const d = devs.find((d) => d.id === id);
              d[ch ? "flOutputVolume" : "flInputVolume"] = v;
              cb(id, ch, v);
            };
            return { unregister: () => delete window.mockVolume };
          },
        };
      })(),
    },
    URL: { ExecuteSteamURL: (u) => (toast(u), /joinlobby|rungame/.test(u) && window.__gameReady?.()) },
  };
  let lang = "english";
  window.LocalizationManager = {
    LocalizeString: (t) =>
      ({
        "#Language_english": "English",
        "#Language_french": "French",
        "#Language_german": "German",
        "#Language_japanese": "Japanese",
        "#Language_spanish": "Spanish - Spain",
        "#Language_schinese": "Chinese - Simplified",
      })[t] ?? t,
  };
  // Steam's network store: a wired connection and Wi-Fi networks (one saved), as its Internet page uses it.
  {
    const ip = (a, b, c, d) => ((a << 24) | (b << 16) | (c << 8) | d) >> 0;
    const listeners = new Set();
    const changed = () => setTimeout(() => listeners.forEach((cb) => cb()), 50);
    const wired = {
      id: 1,
      etype: 1,
      estate: 5,
      mac: "00:11:22:33:44:55",
      ip4: {
        addresses: [{ ip: ip(192, 168, 0, 20), netmask: -256 }],
        dns_ip: [ip(8, 8, 8, 8), ip(192, 168, 0, 1)],
        gateway_ip: ip(192, 168, 0, 1),
        is_dhcp_enabled: true,
        is_default_route: true,
      },
      ip6: { addresses: [{ ip: "fe80::e209:91e5:75c4:26cf" }] },
      wired: { is_cable_present: true, speed_mbit: 1000, friendly_name: "Wired connection 1" },
    };
    const aps = [
      { id: 11, ssid: "HomeNetwork 5G", strength_raw: 82, esecurity: 16, is_saved: true, is_autoconnect: true, password: "x", is_active: false },
      { id: 12, ssid: "Coffee Shop Free WiFi", strength_raw: 44, esecurity: 0, is_saved: false, is_active: false },
      { id: 13, ssid: "vodafone063143", strength_raw: 27, esecurity: 64, is_saved: false, is_active: false },
    ];
    const wifi = { id: 2, etype: 2, estate: 2, mac: "B8:D0:8F:01:AC:57", ip4: { addresses: [], dns_ip: [] }, ip6: { addresses: [] }, wireless: { aps } };
    const ap = (dev, w) => ({
      get key() {
        return dev.id + ":" + (w?.id ?? "");
      },
      get type() {
        return dev.etype;
      },
      get wirelessAPInfo() {
        return w ?? null;
      },
      get displayName() {
        return w ? w.ssid : dev.wired.friendly_name;
      },
      get state() {
        return w && !w.is_active ? 2 : dev.estate;
      },
      get isConnected() {
        return this.state === 5;
      },
      isLoopback: false,
      get isDefaultRoute() {
        return this.isConnected && !!dev.ip4.is_default_route;
      },
      get isSaved() {
        return !!w?.is_saved;
      },
      get isAutoconnectEnabled() {
        return !!w?.is_autoconnect;
      },
      get isConnectable() {
        return this.state === 2 || this.state === 1;
      },
      get isDisconnectable() {
        return this.state === 5;
      },
      get isForgettable() {
        return !!w?.is_saved;
      },
      get macAddress() {
        return dev.mac;
      },
      get m_DeviceInfo() {
        return dev;
      },
      deviceId: dev.id,
      deviceWapId: w?.id,
      bandFilter: undefined,
      Disconnect: async () => {
        toast("Disconnect " + (w?.ssid ?? "wired"));
        if (w) w.is_active = false;
        else dev.estate = 2;
        changed();
        return true;
      },
      Forget: async () => {
        toast("Forget " + w.ssid);
        w.is_saved = false;
        w.is_active = false;
        changed();
        return true;
      },
      SetAutoconnectEnabled: async (on) => {
        toast("Autoconnect " + w.ssid + " " + on);
        w.is_autoconnect = on;
        changed();
        return true;
      },
    });
    const points = [ap(wired), ...aps.map((w) => ap(wifi, w))];
    let wifiOn = true;
    const test = { eConnectivityTestResult: 1, eFakeState: 0, bChecking: false };
    window.SystemNetworkStore = {
      networkManagementAvailable: true,
      hasWirelessDevice: true,
      get isWifiEnabled() {
        return wifiOn;
      },
      get accessPoints() {
        return points;
      },
      get userVisibleAccessPoints() {
        return wifiOn ? points : points.slice(0, 1);
      },
      get connectivityTestState() {
        return test;
      },
      get hasInternetConnection() {
        return true;
      },
      get hasSteamConnection() {
        return true;
      },
      proxyInfo: { proxy_mode: 1, address: "", port: 0 },
      m_WirelessDevice: wifi,
      m_mapNetworkAccessPoints: new Map(points.map((p) => [p.key, p])),
      SetWifiEnabled: (on) => {
        toast("Wi-Fi " + on);
        wifiOn = on;
        changed();
      },
      StartScanningForNetworks: () => toast("Scanning for networks"),
      StopScanningForNetworks: () => toast("Stopped scanning"),
      RecheckConnectivity: () => {
        test.bChecking = true;
        setTimeout(() => ((test.bChecking = false), changed()), 2000);
      },
      Connect: async (p) => {
        toast("Connect " + JSON.stringify(p));
        const w = aps.find((a) => a.id === p.deviceWapId);
        aps.forEach((a) => (a.is_active = false));
        if (w) w.is_active = true;
        wifi.estate = 4;
        changed();
        setTimeout(() => ((wifi.estate = 5), changed()), 1500);
        return true;
      },
    };
    window.__netListeners = listeners;
    window.__netDialog = (props) => toast("Steam's network dialog: " + (props.accessPoint?.displayName ?? "Other Network"));
  }
  // Steam display settings: its display store (brightness, night mode) and display manager (the display and its resolutions).
  {
    const msg = {
      is_display_brightness_available: true,
      is_adaptive_brightness_available: true,
      display_adaptive_brightness_enabled: true,
      display_nightmode_enabled: false,
      display_nightmode_tintstrength: 0.5,
      display_nightmode_schedule_enabled: false,
      display_nightmode_schedule_starttime: 21,
      display_nightmode_schedule_endtime: 6,
    };
    const set = (k) => (v) => {
      msg[k] = v;
      toast(`${k} = ${v}`);
    };
    let bright = 0.86;
    window.SystemStoragStore = {
      msgSettings: msg,
      DisplayBrightness: {
        get Value() {
          return bright;
        },
      },
      SetDisplayBrightness: (v) => {
        bright = v;
        toast(`brightness = ${v}`);
      },
      SetDisplayAdaptiveBrightnessEnabled: set("display_adaptive_brightness_enabled"),
      SetNightModeEnabled: set("display_nightmode_enabled"),
      SetNightModeScheduleEnabled: set("display_nightmode_schedule_enabled"),
      SetNightModeScheduleStartTime: set("display_nightmode_schedule_starttime"),
      SetNightModeScheduleEndTime: set("display_nightmode_schedule_endtime"),
      SetNightModeTintStrength: set("display_nightmode_tintstrength"),
    };
    window.SystemDisplayManagerStore = {
      GetState: async () => ({
        displays: [{ is_primary: true, is_enabled: true, is_internal: false, is_hdr_capable: true }],
        game_resolution_override_native: { width: 3840, height: 2160 },
        game_resolution_override_default: { width: 1920, height: 1080 },
      }),
    };
  }

  // Steam's Bluetooth service, found in its webpack bundle by what it holds (as the plugin looks for it): two paired devices.
  {
    const devices = [
      {
        id: 1,
        name: "DualSense Edge Wireless Controller",
        is_paired: true,
        is_connected: true,
        battery_percent: 80,
        wake_allowed_supported: true,
        wake_allowed: true,
        is_trusted: true,
      },
      { id: 2, name: "WH-1000XM4", is_paired: true, is_connected: false, wake_allowed_supported: false, is_trusted: false },
      { id: 3, name: "", mac: "AA:BB:CC:DD:EE:FF", is_paired: false, is_connected: false, strength_raw: -80 },
    ];
    // (searching finds these, a moment after it starts: one with only an address, which isn't listed)
    const nearby = [
      { id: 4, name: "Xbox Wireless Controller", is_paired: false, is_connected: false, strength_raw: -45 },
      { id: 5, name: "", mac: "11:22:33:44:55:66", is_paired: false, is_connected: false, strength_raw: -30 },
      { id: 6, name: "JBL Flip 5", is_paired: false, is_connected: false, strength_raw: -70 },
    ];
    let searches = 0;
    const reply = (body) => Promise.resolve({ BSuccess: () => true, Body: () => ({ toObject: () => body }) });
    let changed = () => {};
    const update = (id, patch, what) => {
      Object.assign(
        devices.find((d) => d.id === id),
        patch,
      );
      toast(what);
      setTimeout(() => changed(), 200);
      return reply({});
    };
    const service = {
      GetState: () =>
        reply({
          is_service_available: true,
          is_enabled: true,
          devices: devices.map(({ id, is_paired, is_connected, strength_raw }) => ({ id, is_paired, is_connected, strength_raw })),
        }),
      GetDeviceDetails: ({ id }) => reply({ device: devices.find((d) => d.id === id) }),
      Connect: ({ device }) => update(device, { is_connected: true }, "Bluetooth connect " + device),
      Disconnect: ({ device }) => update(device, { is_connected: false }, "Bluetooth disconnect " + device),
      Forget: ({ device }) => update(device, { is_paired: false, is_connected: false }, "Bluetooth forget " + device),
      SetWakeAllowed: ({ device, allowed }) => update(device, { wake_allowed: allowed }, "Bluetooth wake " + allowed),
      SetTrusted: ({ device, trusted }) => update(device, { is_trusted: trusted }, "Bluetooth trusted " + trusted),
      Pair: ({ device }) => {
        toast("Bluetooth pair " + device);
        return new Promise((done) =>
          setTimeout(() => {
            Object.assign(
              devices.find((d) => d.id === device),
              { is_paired: true, is_connected: true, is_trusted: true },
            );
            changed();
            done({ BSuccess: () => true, Body: () => ({ toObject: () => ({}) }) });
          }, 1200),
        );
      },
      SetDiscovering: ({ enabled }) => (toast("Bluetooth searching " + enabled), reply({})),
      RegisterForNotifyStateChanged: (cb) => ((changed = cb), { unregister: () => (changed = () => {}) }),
    };
    // Steam's Bluetooth store: searching shared through it, each asker getting a stop.
    const store = {
      RequestDiscovery: () => {
        if (!searches++) {
          toast("Bluetooth searching");
          setTimeout(() => {
            for (const d of nearby) if (searches && !devices.some((x) => x.id === d.id)) devices.push({ ...d });
            changed();
          }, 800);
        }
        return () => !--searches && toast("Bluetooth search stopped");
      },
    };
    // Steam's install manager, as far as the XMB's holding of it goes: what the wizard asks, and going ahead.
    // (The two tests answer as on a Deck: a warning for some games, and where to install always.)
    const installer = {
      m_unAppIDExpectedInstall: 0,
      BShowDeckCompatForInstall: (id) => (window.__compat(id) ?? 3) !== 3,
      BShowDiskSettingsForInstall: () => true,
      StartRequestedInstall: async () => window.__installs.ContinueInstall(),
      m_InstallManager: null,
      GetInstallManager() {
        return this.m_InstallManager;
      },
      ResetInstallState() {
        this.m_unAppIDExpectedInstall = 0;
      },
    };
    window.__installer = installer;
    const modules = { actions: () => "m_mapGameActions", install: () => "BShowDiskSettingsForInstall", bt: () => "BluetoothManager.GetState#1", btstore: () => "RequestDiscovery", netdlg: () => "band_filter", sleep: () => "SleepManager.NotifyResumeFromSuspend#1" };
    // (Steam's network Connect dialog, as it's shown: a function of its props and window.)
    const netDialog = new Function("return function M(e={},t){window.__netDialog(e,window,t)}")();
    const req = (id) => (id === "actions" ? { I: window.__gameActions } : id === "install" ? { I: installer } : id === "bt" ? { RF: service } : id === "btstore" ? { Y4: store } : id === "netdlg" ? { V: netDialog } : id === "sleep" ? { $P: sleepService } : undefined);
    req.m = modules;
    window.webpackChunksteamui = { push: ([, , run]) => run(req) };
  }

  // Steam's downloads: one going (its percent creeping up), one queued after it, one scheduled for later.
  const transfer = (appid, queue_index, done, total, deferred_time = 0) => ({
    appid,
    completed: false,
    buildid: installing.has(appid) ? 0 : 5,
    paused: false,
    queue_index,
    deferred_time,
    update_type_info: [
      { progress: [0, 0, 0].map((_, i) => (i === 2 ? { bytes_in_progress: done, bytes_total: total } : { bytes_in_progress: 0, bytes_total: 0 })) },
    ],
  });
  const overview = {
    update_appid: 1245620,
    update_state: "Downloading",
    overall_percent_complete: 67,
    paused: false,
    progress: [0, 0, { bytes_in_progress: 3.6e9, bytes_total: 37.6e9 }],
  };
  setInterval(() => (overview.overall_percent_complete = Math.min(100, overview.overall_percent_complete + 1)), 2000);
  // (△ on one: Pause takes it out of the queue, Resume puts it back, Cancel takes it off the list)
  const unqueued = new Set(),
    removed = new Set(),
    installing = new Set();
  // (Install on a game: it becomes the one going, from nothing, at 15 MB/s)
  // Its licence: made-up words, in the two languages asked for.
  const realFetch = window.fetch.bind(window);
  window.fetch = (u, o) => {
    if (!String(u).includes("/eula/")) return realFetch(u, o);
    const lang = new URL(u).searchParams.get("eulaLang");
    const content = "[b]END USER LICENCE AGREEMENT[/b]\n\n" + Array.from({ length: 40 }, (_, i) => i + 1 + ". " + (lang === "french" ? "Ceci est un exemple de clause du contrat de licence." : "This is a sample clause of the licence agreement, for the preview only.")).join("\n\n");
    return Promise.resolve({ json: async () => ({ content, eulaLang: lang, rgLanguages: ["english", "french"] }) });
  };
  let wizard;
  // (Baldur's Gate is verified, Cyberpunk unsupported, Dota 2 not yet rated)
  window.__compat = (id) => ({ 1091500: 1, 570: 0, 1190000: 2 })[id];
  window.__installs = {
    OpenInstallWizard: ([a], client) => {
      // (the Deck's Steam turns the call down without the client: so does this)
      if (client === undefined) return console.error("Installs.OpenInstallWizard requires 2 arguments; only 1 given");
      toast("OpenInstallWizard(" + a + ")");
      wizard = { rgApps: [{ nAppID: a }], iInstallFolder: 0, nDiskSpaceRequired: 6.5 * 2 ** 30, bCanChangeInstallFolder: true };
      setTimeout(() => {
        const m = window.__installer;
        // (os=1 in the address: a SteamOS handheld's warnings, rather than a Deck's)
        const display = new URLSearchParams(location.search).has("os") ? 2 : 1;
        const warned = m.BShowDeckCompatForInstall(a, display);
        if (!m.BShowDiskSettingsForInstall(wizard) && !warned) m.StartRequestedInstall();
      }, 400);
    },
    SetInstallFolder: async (i) => (toast("SetInstallFolder(" + i + ")"), (wizard.iInstallFolder = i), wizard),
    CancelInstall: () => toast("CancelInstall()"),
    ContinueInstall: () => {
      const a = wizard.rgApps[0].nAppID;
      toast("ContinueInstall()");
      // (Cyberpunk has a licence to agree to first)
      const licensed = a === 1091500 && !wizard.agreed;
      setTimeout(() => (window.__installer.m_InstallManager = { eInstallState: licensed ? 8 : 14, currentAppID: a }), 600); // (slow to move on, as Steam can be)
      if (licensed) return void (wizard.agreed = true);
      setTimeout(() => {
        installing.add(a);
        Object.assign(overview, {
          update_appid: a,
          overall_percent_complete: 0,
          update_network_bytes_per_second: 15 * 2 ** 20,
          overall_estimated_time_remaining_sec: 400,
        });
        overview.progress = [0, 0, { bytes_in_progress: 0, bytes_total: 6.5 * 2 ** 30 }];
      }, 1500);
    },
  };
  setInterval(() => {
    if (!installing.has(overview.update_appid)) return;
    const p = overview.progress[2];
    p.bytes_in_progress = Math.min(p.bytes_total, p.bytes_in_progress + 15 * 2 ** 20);
    overview.overall_percent_complete = Math.floor((p.bytes_in_progress * 100) / p.bytes_total);
    overview.overall_estimated_time_remaining_sec = Math.round((p.bytes_total - p.bytes_in_progress) / (15 * 2 ** 20));
  }, 1000);
  window.downloadsStore = {
    LocalDownloadOverview: overview,
    CurrentViewingRemoteClientID: "0",
    get AllTransfers() {
      return [
        transfer(1245620, 0, 0, 0),
        transfer(367520, 1, 2e8, 8e8),
        transfer(504230, -1, 0, 5e7, 1900000000),
        ...[...installing].map((a) => transfer(a, 0, 0, 0)),
      ]
        .filter((t) => !removed.has(t.appid))
        .map((t) => (unqueued.has(t.appid) ? { ...t, queue_index: -1, deferred_time: 0 } : t));
    },
    GetDownloadItem: (appid) => window.downloadsStore.AllTransfers.find((t) => t.appid === appid),
  };
  window.__downloads = {
    PauseAppUpdate: (a) => (unqueued.add(a), a === overview.update_appid && (overview.update_appid = 0), toast("PauseAppUpdate(" + a + ")")),
    ResumeAppUpdate: (a) => (unqueued.delete(a), toast("ResumeAppUpdate(" + a + ")")),
    EnableAllDownloads: (on) => toast("EnableAllDownloads(" + on + ")"),
    RemoveFromDownloadList: (a) => (removed.add(a), toast("RemoveFromDownloadList(" + a + ")")),
  };

  // Steam's power store: ?battery=35 sets the level, &charging plugs it in (at 100, full).
  {
    const q = new URLSearchParams(location.search);
    const level = Number(q.get("battery") ?? 76) / 100;
    const plugged = q.has("charging");
    window.SystemPowerStore = { batteryState: { bHasBattery: true, flLevel: level, eACState: plugged ? 2 : 1, eBatteryState: !plugged ? 1 : level >= 1 ? 3 : 2 } };
  }

  window.settingsStore = {
    m_ClientSettings: {
      developer_mode_enabled: false,
      enable_ui_sounds: true,
      gamescope_hdr_enabled: true,
      steamos_magnifier_scale: 150,
      gamescope_game_resolution_global: "Native",
      system_bluetooth_enabled: true,
    },
  };
  // Steam's updater (UpdateStore): a check finds a SteamOS update; installing it counts up, then wants a restart.
  const unix = () => Math.floor(Date.now() / 1000);
  const updater = {
    m_updateState: { state: 2, update_check_results: [{ type: 1, eresult: 1, rtime_checked: unix() - 3600, available: false }] },
    GetProgressPercent() {
      const p = this.m_updateState.progress?.stage_progress;
      return p ? Math.floor(100 * p) : null;
    },
    GetLastCheckTime() {
      return this.m_updateState.update_check_results?.[0]?.rtime_checked ?? null;
    },
    GetAvailableTypes() {
      return (this.m_updateState.update_check_results ?? []).filter((r) => r.available).map((r) => r.type);
    },
    GetRecheckUpdateTypes: () => [1],
    async CheckForUpdates() {
      this.m_updateState = { state: 3 };
      await new Promise((r) => setTimeout(r, 1500));
      this.m_updateState = {
        state: 4,
        update_check_results: [
          { type: 1, eresult: 1, rtime_checked: unix(), available: false },
          { type: 2, eresult: 1, rtime_checked: unix(), available: true, version: "3.7.13 " },
        ],
      };
    },
    async ApplyUpdate() {
      for (let p = 0; p <= 1; p += 0.1) {
        this.m_updateState = { state: 5, progress: { stage_progress: p } };
        await new Promise((r) => setTimeout(r, 400));
      }
      this.m_updateState = { state: 7 };
    },
  };
  window.UpdateStore = { m_updater: updater };
})();

// Game Settings (△ on a game): made-up details for any game, changed as its settings are.
(() => {
  const made = new Map();
  const told = new Map();
  const when = 1797000000;
  const details = (appid) => {
    if (!made.has(appid))
      made.set(appid, {
        unAppID: appid,
        strDisplayName: window.appStore.GetAppOverviewByAppID(appid)?.display_name ?? "",
        achievements: appid === 570 ? { nTotal: 0 } : { nAchieved: appid % 37, nTotal: 40 + (appid % 23) },
        bOverlayEnabled: true,
        vecLanguages: ["english", "french", "german", "japanese", "spanish"].map((s) => ({ strShortName: s })),
        selectedLanguage: { strShortName: "english" },
        strResolutionOverride: "Default",
        bOverrideInternalResolution: false,
        bCloudAvailable: true,
        bCloudEnabledForApp: true,
        bCloudEnabledForAccount: true,
        strLaunchOptions: "",
        bIsExcludedFromSharing: true,
        eAppOwnershipFlags: 1,
        eAutoUpdateValue: 0,
        eBackgroundDownloads: 0,
        nBuildID: 17312050,
        rtLastUpdated: when,
        bHasAnyLocalContent: true,
        lDiskUsageBytes: 86.4 * 2 ** 30,
        iInstallFolder: 0,
        bCanMoveInstallFolder: true,
        strSelectedBeta: "public",
        vecBetas: [
          { strName: "public", strDescription: "", rtLastUpdated: when },
          { strName: "beta", strDescription: "Public Level Editor Beta", rtLastUpdated: when - 9e6 },
          { strName: "previous", strDescription: "The version before the last update", rtLastUpdated: when - 2e7 },
        ],
        bHasLockedPrivateBetas: true,
        eEnableThirdPartyControllerConfiguration: 1,
        eSteamInputControllerMask: 3,
        vecDLC: [
          { unAppID: 1, strName: "Deluxe Pack", bEnabled: true, lDiskUsageBytes: 0, rtPurchaseDate: when - 8e6 },
          { unAppID: 2, strName: "Expansion Pass", bEnabled: true, lDiskUsageBytes: 24.6 * 2 ** 30, rtPurchaseDate: when - 1e6 },
          { unAppID: 3, strName: "Soundtrack Bonus", bEnabled: false, lDiskUsageBytes: 0, rtPurchaseDate: when - 5e6 },
        ],
        strShortcutExe: '"/usr/bin/flatpak"',
        strShortcutStartDir: "/usr/bin/",
        strShortcutLaunchOptions: "run com.brave.Browser",
      });
    return made.get(appid);
  };
  const change = (appid, more) => {
    Object.assign(details(appid), more);
    told.get(appid)?.forEach((cb) => cb({ ...details(appid) }));
  };
  const apps = window.SteamClient.Apps;
  apps.RegisterForAppDetails = (appid, cb) => {
    if (!told.has(appid)) told.set(appid, new Set());
    told.get(appid).add(cb);
    const t = setTimeout(() => cb({ ...details(appid) }), 300);
    return { unregister: () => (clearTimeout(t), told.get(appid).delete(cb)) };
  };
  Object.assign(apps, {
    ToggleEnableSteamOverlayForApp: (a) => change(a, { bOverlayEnabled: !details(a).bOverlayEnabled }),
    SetAppCurrentLanguage: (a, l) => change(a, { selectedLanguage: { strShortName: l } }),
    SetAppResolutionOverride: (a, v) => change(a, { strResolutionOverride: v }),
    ToggleOverrideResolutionForInternalDisplay: (a) => change(a, { bOverrideInternalResolution: !details(a).bOverrideInternalResolution }),
    ToggleAppSteamCloudEnabled: (a) => change(a, { bCloudEnabledForApp: !details(a).bCloudEnabledForApp }),
    SetAppLaunchOptions: (a, v) => change(a, { strLaunchOptions: v }),
    SetAppAutoUpdateBehavior: (a, v) => change(a, { eAutoUpdateValue: v }),
    SetAppBackgroundDownloadsBehavior: (a, v) => change(a, { eBackgroundDownloads: v }),
    SetThirdPartyControllerConfiguration: (a, v) => change(a, { eEnableThirdPartyControllerConfiguration: v }),
    SetDLCEnabled: (a, id, on) => change(a, { vecDLC: details(a).vecDLC.map((d) => (d.unAppID === id ? { ...d, bEnabled: on } : d)) }),
    JoinAppContentBeta: (a, v) => change(a, { strSelectedBeta: v || "public" }),
    JoinAppContentBetaByPassword: async (a, code) => {
      if (code !== "open") throw 0;
      return { strName: "secret" };
    },
    VerifyApp: () => {},
  });
  window.SteamClient.InstallFolder.RegisterForMoveContentProgress = (cb) => ((window.__moved = cb), { unregister: () => {} });
  window.SteamClient.InstallFolder.MoveInstallFolderForApp = async (appid, to) => {
    let share = 0;
    const t = setInterval(() => {
      share += 20;
      if (share < 100) return window.__moved({ appid, eError: 20, flProgress: share });
      clearInterval(t);
      change(appid, { iInstallFolder: to });
      window.__moved({ appid, eError: 0 });
    }, 700);
  };
  const tools = ["GE-Proton11-17", "Proton Experimental", "Proton 11.0-3", "Proton 10.0-4", "Proton 9.0-4", "Proton 6.3-8", "Proton 5.13-6", "Steam Linux Runtime 4.0"].map((n) => ({
    name: n,
    display_name: n,
    is_active: n === "Proton 11.0-3",
    is_legacy: /6\.3|5\.13/.test(n),
    is_incompatible: false,
  }));
  let chosen = "proton-stable";
  const own = new Map();
  // (given as one more of Steam's modules)
  const services = {
        compat: {
          GetCompatTools: async () => ({
            BSuccess: () => true,
            Body: () => ({
              toObject: () => ({ tools, aliases: [{ alias: "proton-stable", display_name: "Proton Stable" }], selected_tool_identifier: chosen, default_tool_identifier: "Steam Linux Runtime 4.0" }),
            }),
          }),
          SpecifyCompatTool: ({ tool_name }) => (chosen = tool_name),
        },
        recording: {
          GetPerGameSettings: async () => ({ GetEResult: () => 1, Body: () => ({ toObject: () => ({ settings: [...own.values()] }) }) }),
          SetPerGameSettings: async ({ game_settings }) => own.set(game_settings.gameid, game_settings),
          DeletePerGameSettings: async ({ gameid }) => own.delete(gameid),
        },
  };
  let req;
  window.webpackChunksteamui.push([[0], {}, (r) => (req = r)]);
  const wrapped = (id) => (id === "gamesettings" ? services : req(id));
  wrapped.m = { ...req.m, gamesettings: () => "GetCompatTools GetPerGameSettings ToggleAppPrivacy" };
  window.webpackChunksteamui = { push: ([, , run]) => run(wrapped) };
  const hidden = new Set();
  window.collectionStore.BIsHidden = (a) => hidden.has(a);
  window.collectionStore.SetAppsAsHidden = async (ids, on) => ids.forEach((a) => (on ? hidden.add(a) : hidden.delete(a)));
  window.appStore.BIsAppPrivate = () => false;
  window.appStore.SetCustomSortAs = (a, name) => {
    const o = window.appStore.GetAppOverviewByAppID(a);
    if (o) o.custom_sort_as_display = name;
  };
  window.settingsStore.clientSettings = Object.assign(window.settingsStore.m_ClientSettings, {
    enable_overlay: true,
    default_app_update_behavior: 3,
    download_while_app_running: false,
    gamerecording_background_mode: Number(new URLSearchParams(location.search).get("recording") ?? 0),
    gamerecording_background_max_keep: "120min",
  });
  // Steam Network > What's New: made-up news, what's trending, and a sale banner.
  (function () {
    const art = (w, h, hue, text) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="hsl(${hue},55%,35%)"/><text x="${w / 2}" y="${h / 2 + 8}" font-size="26" font-family="sans-serif" fill="#fff" text-anchor="middle">${text}</text></svg>`)}`;
    const post = "[h2]What's in this update[/h2][p]A sample post for the preview, with a [b]bold[/b] word and a [url=https://example.com]link[/url].[/p][list][*]A new level[*]Two new outfits[/list]" + "[p]More of the story goes here, long enough to be scrolled through with up and down.[/p]".repeat(14);
    const now = Math.floor(Date.now() / 1000);
    const events = ["New Year bundle is here!", "Bonus reward added", "Looking back on the year", "Item names in English", "A new free level", "What we are working on"].map((title, i) => ({
      GID: "news" + i,
      appid: [1145360, 1245620, 413150, 367520, 620, 292030][i],
      startTime: now - [2, 30, 200, 340, 520, 560][i] * 3600,
      GetNameWithFallback: () => title,
      GetDescriptionWithFallback: () => post,
      GetCategoryAsString: () => (i % 2 ? "Regular Update" : "News"),
      GetImageURL: () => art(400, 225, i * 55, "News " + (i + 1)),
    }));
    window.libraryEventStore = { GetWhatsNewEvents: () => ({ eventsToShow: events }) };
    const names = ["Banishers", "ELDEN RING", "Deep Rock", "Terraria", "Hades II"];
    window.trendingStore = { TrendingApps: names.map((_, i) => ({ appid: 9000 + i, rgAccountIDs: [1], totalFriends: 1 + i })), RequestStoreItems: async () => {} };
    window.StoreItemCache = { GetApp: (id) => ({ GetName: () => names[id - 9000], GetAssets: () => ({ GetHeaderURL: () => art(460, 215, 200 + (id - 9000) * 40, names[id - 9000]) }) }) };
    window.friendStore.GetFriendState = (s) => ({ display_name: ["Nova", "Riley", "Sam"][s.accountid - 1] });
    const real = window.fetch.bind(window);
    window.fetch = (u, o) => (String(u).includes("/api/seasonalsale") ? Promise.resolve({ json: async () => ({ deckImage: art(940, 308, 210, "WINTER SALE"), alt: "Winter Sale" }) }) : real(u, o));
  })();
})();
