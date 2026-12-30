"""Spotify in the Music column: the Deck's own Spotify app, run out of sight and told what to play.

Playing, pausing and the like go through the standard Linux media controls (MPRIS); the library is read from the app's
own pages through Chromium's debugger, which it's started with. You sign in to Spotify itself: nothing here sees your
password or keeps a token. The page scripts (library, tracks, playing one) are adapted from Guided
(https://github.com/Chiko751/Guided, MIT; see NOTICE). Standard library only; every call blocks (use asyncio.to_thread).
"""
import base64
import json
import os
import re
import shlex
import shutil
import socket
import struct
import subprocess
import time
import urllib.parse
import urllib.request

PORT = 9229
APP = "com.spotify.Client"
MPRIS = "org.mpris.MediaPlayer2.spotify"
PLAYER = (MPRIS, "/org/mpris/MediaPlayer2", "org.mpris.MediaPlayer2.Player")
FLATHUB = "https://dl.flathub.org/repo/flathub.flatpakrepo"

_installed = {"at": -60.0, "cmd": None}
_install = None  # the running `flatpak install`
_started = 0.0
CONFIG = ""  # the file the chosen executable is kept in (main.py sets it)


def _env() -> dict:
    env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}  # (Decky's own libraries break the system's)
    uid = os.getuid() if hasattr(os, "getuid") else 0
    env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{uid}")
    env.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path=/run/user/{uid}/bus")
    env.setdefault("DISPLAY", ":0")
    return env


def _run(args: list, timeout: float = 5.0):
    return subprocess.run(args, capture_output=True, text=True, timeout=timeout, env=_env(), stdin=subprocess.DEVNULL)


def _chosen() -> str:
    """The executable or shortcut picked from △, if it's still there."""
    try:
        with open(CONFIG, encoding="utf-8") as f:
            path = json.load(f).get("path", "")
        return path if path and os.path.isfile(path) else ""
    except (OSError, ValueError, AttributeError):
        return ""


def _runs(path: str):
    """The command for a program, a script or a desktop shortcut."""
    if path.endswith(".desktop"):
        with open(path, encoding="utf-8", errors="replace") as f:
            entry = f.read().split("[Desktop Entry]", 1)[-1].split("\n[", 1)[0]
        m = re.search(r"^Exec\s*=\s*(.+)$", entry, re.M)
        # (without the places a file to open would go)
        words = [w for w in shlex.split(m.group(1)) if not (w.startswith("@@") or re.fullmatch(r"%[a-zA-Z]", w) or w == "--file-forwarding")] if m else []
        return words or None
    return [path] if os.access(path, os.X_OK) else ["sh", path]


def choose(path: str) -> bool:
    """Start this instead of the Discover store's ("" goes back to that)."""
    if path and not (os.path.isfile(path) and _runs(path)):
        return False
    with open(CONFIG, "w", encoding="utf-8") as f:
        json.dump({"path": path}, f)
    _installed["at"] = -60.0
    if _running():  # (the other one: closed, so the chosen one is started next)
        quit()
    return True


def _from_discover():
    """"--user" or "--system" for the Discover store's copy, else None."""
    if not shutil.which("flatpak"):
        return None
    return next((where for where in ("--user", "--system") if _run(["flatpak", "info", where, APP]).returncode == 0), None)


def _command():
    """How to start Spotify, or None if it isn't installed."""
    if time.monotonic() - _installed["at"] < 30:
        return _installed["cmd"]
    cmd, where = None, None
    try:
        where = _from_discover()
        path = _chosen()
        if path:
            cmd = _runs(path)
        elif where:
            cmd = ["flatpak", "run", APP]
        elif shutil.which("spotify"):
            cmd = [shutil.which("spotify")]
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    _installed.update(at=time.monotonic(), cmd=cmd, where=where)
    return cmd


def quit() -> bool:
    global _started
    _started = 0.0
    if shutil.which("flatpak"):
        _run(["flatpak", "kill", APP])
    _run(["pkill", "-x", "spotify"])
    return True


def leave() -> bool:
    """Closes the Spotify started from here (it has the debugger; one you opened yourself hasn't, and is left alone)."""
    if not _targets():
        return False
    return quit()


def _session() -> tuple:
    """Whether Game Mode is up (its compositor), and which run of Steam this is."""
    game, steam = False, ""
    for pid in os.listdir("/proc"):
        if not pid.isdigit():
            continue
        try:
            with open(f"/proc/{pid}/comm", encoding="utf-8", errors="replace") as f:
                name = f.read().strip()
        except OSError:
            continue
        if name in ("gamescope", "gamescope-wl"):
            game = True
        elif name == "steam":
            steam = pid
    return game, steam


def watch(stop, *also) -> None:
    """Till `stop` is set: Game Mode left for the desktop, or Steam restarted (another account), closes Spotify."""
    was = None
    while not stop.wait(3):
        try:
            now = _session()
            if was and ((was[0] and not now[0]) or (was[1] and now[1] != was[1])):
                leave()
                for other in also:  # (Apple Music's app, the same way)
                    other()
            # (Steam gone for a moment, restarting: still the old one to compare with)
            was = (now[0], now[1] or (was[1] if was else ""))
        except (OSError, subprocess.SubprocessError):
            pass


def uninstall() -> bool:
    """Removes the Discover store's copy and its saved sign-in (a program you chose yourself is left alone)."""
    where = _from_discover()
    if not where:
        return False
    quit()
    ok = _run(["flatpak", "uninstall", where, "--delete-data", "-y", "--noninteractive", APP], 120).returncode == 0
    _installed["at"] = -60.0
    return ok


def install() -> bool:
    """Installs Spotify from Flathub (where Discover gets it) for this user, so no password is needed."""
    global _install
    if _install and _install.poll() is None:
        return True
    if not shutil.which("flatpak"):
        return False
    script = f"flatpak remote-add --user --if-not-exists flathub {FLATHUB} && flatpak install --user -y --noninteractive flathub {APP}"
    _install = subprocess.Popen(["sh", "-c", script], env=_env(), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    return True


# --- the app's debugger ----------------------------------------------------------------------------------------------
class _Socket:
    def __init__(self, path: str, timeout: float, port: int = PORT):
        self.s = socket.create_connection(("127.0.0.1", port), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                        f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        head = b""
        while b"\r\n\r\n" not in head:
            chunk = self.s.recv(1)
            if not chunk:
                raise ConnectionError("debugger closed")
            head += chunk
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise ConnectionError("debugger refused")

    def send(self, obj) -> None:
        data = json.dumps(obj).encode()
        n = len(data)
        if n < 126:
            head = bytes([0x81, 0x80 | n])
        elif n < 65536:
            head = bytes([0x81, 0xFE]) + struct.pack(">H", n)
        else:
            head = bytes([0x81, 0xFF]) + struct.pack(">Q", n)
        mask = os.urandom(4)
        self.s.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def _read(self, n: int) -> bytes:
        out = bytearray()
        while len(out) < n:
            chunk = self.s.recv(n - len(out))
            if not chunk:
                raise ConnectionError("debugger closed")
            out += chunk
        return bytes(out)

    def recv(self):
        message = b""
        while True:
            b0, b1 = self._read(2)
            n = b1 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            payload = self._read(n)
            if b0 & 0x0F == 8:
                raise ConnectionError("debugger closed")
            if b0 & 0x0F in (9, 10):
                continue
            message += payload
            if b0 & 0x80:
                return json.loads(message)


def _targets(port: int = PORT) -> list:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=2) as r:
            return [t for t in json.load(r) if t.get("webSocketDebuggerUrl")]
    except (OSError, ValueError):
        return []


def _command_page(target: dict, method: str, params: dict, timeout: float = 20.0) -> dict:
    url = target["webSocketDebuggerUrl"]  # (its port: Spotify's here, or Apple Music's)
    ws = _Socket("/devtools/" + url.split("/devtools/", 1)[1], timeout, urllib.parse.urlsplit(url).port or PORT)
    try:
        ws.send({"id": 1, "method": method, "params": params})
        while True:
            message = ws.recv()
            if message.get("id") == 1:
                return message.get("result", {})
    finally:
        ws.s.close()


def _evaluate(target: dict, expression: str, timeout: float = 20.0):
    result = _command_page(target, "Runtime.evaluate", {"expression": expression, "awaitPromise": True, "returnByValue": True}, timeout)
    if "exceptionDetails" in result:
        raise RuntimeError(str(result["exceptionDetails"].get("exception", {}).get("description", "error"))[:300])
    return result.get("result", {}).get("value")


def _app_page():
    return next((t for t in _targets() if t.get("type") == "page" and "xpui" in t.get("url", "")), None)


# --- state and controls ----------------------------------------------------------------------------------------------
def _busctl(*args: str) -> str:
    r = _run(["busctl", "--user", *args], 4)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[:200])
    return r.stdout


def _running() -> bool:
    try:
        _busctl("status", MPRIS)
        return True
    except (OSError, RuntimeError, subprocess.SubprocessError):
        return False


def _user():
    """Who's signed in, from the app's own preferences (None: nobody)."""
    for path in ("~/.var/app/com.spotify.Client/config/spotify/prefs", "~/.config/spotify/prefs"):
        try:
            with open(os.path.expanduser(path), encoding="utf-8") as f:
                m = re.search(r'autologin\.canonical_username="([^"]+)"', f.read())
                if m:
                    return m.group(1)
        except OSError:
            continue
    return None


def state() -> dict:
    global _install
    # (just finished: looked for again at once, not after the cache's half minute)
    if _install and _install.poll() == 0:
        _install = None
        _installed["at"] = -60.0
    out = {
        "installed": bool(_command()),
        "installing": bool(_install and _install.poll() is None),
        "failed": bool(_install and _install.poll() not in (None, 0)),
        "running": False, "ready": False, "login": False,
        "removable": bool(_installed.get("where")), "chosen": _chosen(),
    }
    targets = _targets() if out["installed"] else []
    # (the sign-in screen may not be on the media controls yet: its debugger says it's there)
    if not out["installed"] or not (targets or _running()):
        # (just started: not on the bus yet)
        out["starting"] = out["installed"] and time.monotonic() - _started < 30
        return out
    out["running"] = True
    urls = [t.get("url", "") for t in targets]
    out["login"] = bool(urls) and (any("login" in u or "accounts.spotify" in u for u in urls) or not _user())
    out["ready"] = not out["login"] and any("xpui" in u for u in urls)
    try:
        lines = _busctl("--json=short", "get-property", *PLAYER, "PlaybackStatus", "Metadata", "Position", "Volume", "Shuffle", "LoopStatus")
        status, data, position, volume, shuffle, loop = [json.loads(x)["data"] for x in lines.splitlines() if x.strip()]
        get = lambda k: (data.get(k) or {}).get("data")
        artists = get("xesam:artist") or []
        track = re.search(r"(track|episode)[/:]([A-Za-z0-9]+)$", str(get("xesam:url") or get("mpris:trackid") or ""))
        out.update(
            status=status,
            uri=f"spotify:{track.group(1)}:{track.group(2)}" if track else "",
            title=get("xesam:title") or "",
            artist=", ".join(artists) if isinstance(artists, list) else str(artists),
            album=get("xesam:album") or "",
            length=int(get("mpris:length") or 0) / 1e6,
            position=int(position or 0) / 1e6,
            volume=round(float(volume or 0) * 100),
            shuffle=bool(shuffle),
            repeat={"Playlist": "all", "Track": "one"}.get(str(loop), "off"),
        )
    except (OSError, ValueError, KeyError, RuntimeError, subprocess.SubprocessError):
        pass
    return out


def start() -> bool:
    """Starts Spotify out of sight (Game Mode keeps Steam in front), with its debugger."""
    global _started
    cmd = _command()
    if not cmd:
        return False
    if _targets() or time.monotonic() - _started < 30:
        return True
    if _running():  # (opened without the debugger: again, with it)
        quit()
        for _ in range(30):
            if not _running():
                break
            time.sleep(0.3)
    _started = time.monotonic()
    subprocess.Popen(cmd + [f"--remote-debugging-port={PORT}"], env=_env(), stdin=subprocess.DEVNULL,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    return True


def control(action: str, value: int = 0) -> bool:
    if action in ("toggle", "play", "pause", "next", "prev"):
        _busctl("call", *PLAYER, {"toggle": "PlayPause", "play": "Play", "pause": "Pause", "next": "Next", "prev": "Previous"}[action])
    elif action == "stop":  # (Spotify's own Stop does nothing: paused, back at its start)
        _busctl("call", *PLAYER, "Pause")
        _busctl("call", *PLAYER, "Seek", "x", "--", "-100000000000")
    elif action == "volume":
        _busctl("set-property", *PLAYER, "Volume", "d", str(max(0, min(100, int(value))) / 100))
    elif action == "shuffle":
        _busctl("set-property", *PLAYER, "Shuffle", "b", "true" if value else "false")
    elif action == "repeat":
        _busctl("set-property", *PLAYER, "LoopStatus", "s", ("None", "Playlist", "Track")[max(0, min(2, int(value)))])
    else:
        return False
    return True


# --- the library -----------------------------------------------------------------------------------------------------
# Spotify's own platform API (the object its React tree hands around), found by walking the tree once.
_PLATFORM = r"""const cdSp = (() => {
  let p = window.__cdPlat;
  if (!p?.getRegistry) {
    p = null;
    const el = [...document.querySelectorAll('body *')].find(e => Object.keys(e).some(k => k.startsWith('__reactFiber$')));
    let f = el && el[Object.keys(el).find(k => k.startsWith('__reactFiber$'))];
    while (f?.return) f = f.return;
    const stack = f ? [f] : [];
    while (stack.length && !p) { const x = stack.pop(); const v = x.memoizedProps?.value;
      if (v && typeof v === 'object' && typeof v.getCollectionPlatformAPI === 'function' && typeof v.getRegistry === 'function') p = v;
      if (x.child) stack.push(x.child); if (x.sibling) stack.push(x.sibling); }
    window.__cdPlat = p;
  }
  if (!p) return null;
  const reg = p.getRegistry(), api = (n) => reg.resolve([...reg._map.keys()].find(k => k.description === n));
  return { p, api };
})();
const cdImg = (u) => { const m = /^spotify:(?:image|mosaic):([0-9a-f]{20,})/.exec(u || ''); return m ? 'https://i.scdn.co/image/' + m[1] : (u || ''); };
"""

_LIBRARY = r"""(async () => {
  if (!cdSp) return null;
  const lib = cdSp.api('LibraryAPI');
  const out = [{ uri: 'liked', name: 'Liked Songs', sub: 'Playlist', img: 'https://misc.scdn.co/liked-songs/liked-songs-300.png' }];
  const add = async (folderUri) => {
    const r = await lib.getContents({ limit: 400, offset: 0, ...(folderUri ? { folderUri } : {}) });
    for (const i of r.items || []) {
      if (i.type === 'folder') { await add(i.uri); continue; }
      if (i.type !== 'playlist' && i.type !== 'album') continue;
      const by = i.type === 'album' ? (i.artists || []).map(a => a.name).join(', ') : (i.owner?.name || i.madeForName || '');
      out.push({ uri: i.uri, name: i.name || '', sub: [i.type === 'album' ? 'Album' : 'Playlist', by].filter(Boolean).join('  ·  '), img: cdImg(i.images?.[0]?.url) });
    }
  };
  await add(null);
  return JSON.stringify(out);
})()"""

_TRACKS = r"""(async (uri) => {
  if (!cdSp) return null;
  const row = (t, uid) => ({ uri: t.uri, uid: uid || t.uid || '', name: t.name || '', artist: (t.artists || []).map(a => a.name || a.profile?.name).filter(Boolean).join(', '),
    album: t.album?.name || '', ms: t.duration?.milliseconds ?? t.duration?.totalMilliseconds ?? 0, img: cdImg(t.album?.images?.[0]?.url) });
  const pages = async (get) => {
    const all = [];
    for (let off = 0; off < 1000; off += 200) {
      const r = await get(off);
      const items = r?.items || [];
      all.push(...items);
      if (items.length < 200 || (r.totalLength && all.length >= r.totalLength)) break;
    }
    return all;
  };
  if (uri === 'liked') return JSON.stringify((await pages(off => cdSp.api('LibraryAPI').getTracks({ limit: 200, offset: off }))).map(t => row(t)));
  if (uri.startsWith('spotify:playlist:')) {
    const items = await pages(off => cdSp.api('PlaylistAPI').getContents(uri, { limit: 200, offset: off }));
    return JSON.stringify(items.filter(t => t.type === 'track' || t.type === 'episode').map(t => row(t)));
  }
  let hash = window.__cdAlbumHash;
  if (!hash) for (const id in window.__webpack_modules__ || {}) { const m = String(window.__webpack_modules__[id]).match(/"queryAlbumTracks","query","([0-9a-f]{64})"/); if (m) { hash = window.__cdAlbumHash = m[1]; break; } }
  if (!hash) return null;
  const r = await cdSp.p.getGraphQLLoader()({ name: 'queryAlbumTracks', operation: 'query', sha256Hash: hash, value: null }, { uri, offset: 0, limit: 300, locale: '' });
  return JSON.stringify((r?.data?.albumUnion?.tracksV2?.items || []).map(x => ({ ...row({ ...x.track, artists: x.track.artists?.items }), uid: x.uid || '' })));
})"""

_PLAY = r"""(async (ctx, uri, uid) => {
  if (!cdSp) return false;
  await cdSp.api('PlayerAPI').play({ uri: ctx }, {}, { skipTo: uid ? { uri, uid } : { uri } });
  return true;
})"""


def _in_app(expression: str, timeout: float = 30.0):
    page = _app_page()
    if not page:
        return None
    return _evaluate(page, "{\n" + _PLATFORM + expression + "\n}", timeout)


def library():
    raw = _in_app(_LIBRARY)
    return None if raw is None else json.loads(raw)


def tracks(uri: str):
    if uri != "liked" and not re.fullmatch(r"spotify:(playlist|album):[A-Za-z0-9]+", uri or ""):
        return None
    raw = _in_app(_TRACKS + f"({json.dumps(uri)})")
    return None if raw is None else json.loads(raw)


def play(context: str, uri: str, uid: str = "") -> bool:
    """Plays a track within its playlist or album, so the rest follow."""
    if context == "liked":
        user = _user()
        context = f"spotify:user:{user}:collection" if user else "spotify:collection:tracks"
    if not (re.fullmatch(r"spotify:[A-Za-z0-9:._-]+", context) and re.fullmatch(r"spotify:(track|episode):[A-Za-z0-9]+", uri) and re.fullmatch(r"[A-Za-z0-9]*", uid)):
        return False
    return bool(_in_app(_PLAY + f"({json.dumps(context)}, {json.dumps(uri)}, {json.dumps(uid)})"))


# --- signing in ------------------------------------------------------------------------------------------------------
# The QR code on the sign-in page ("Scan code to log in"): its drawing carries no name saying so, so it's the biggest
# square of a fair size there, a drawing or the white card one sits on. Taken a little inside its edges: the card's
# corners are rounded, and the dark page showed in them.
_FIND_QR = r"""(() => {
  if (!/scan/i.test(document.body.innerText)) return null;
  const white = (e) => getComputedStyle(e).backgroundColor === 'rgb(255, 255, 255)';
  const found = [...document.querySelectorAll('body *')]
    .filter(e => ['svg', 'canvas', 'img'].includes(e.tagName.toLowerCase()) || white(e))
    .map(e => e.getBoundingClientRect())
    .filter(r => r.width >= 90 && r.width <= 500 && Math.abs(r.width - r.height) < 6)
    .sort((a, b) => b.width - a.width)[0];
  return found ? { x: found.x + 4, y: found.y + 4, width: found.width - 8, height: found.height - 8 } : null;
})()"""


def qr(log=None):
    """A picture of the sign-in page's QR code, or None. `log` is told what pages there were when there's none."""
    pages = [t for t in _targets() if t.get("type") in ("page", "iframe", "webview")]
    for page in pages:
        try:
            box = _evaluate(page, _FIND_QR, 5)
            if box:
                shot = _command_page(page, "Page.captureScreenshot", {"format": "png", "clip": {**box, "scale": 2}, "captureBeyondViewport": True}, 8)
                if shot.get("data"):
                    return "data:image/png;base64," + shot["data"]
        except (OSError, ValueError, RuntimeError):
            continue
    if log:
        log(f"spotify: no QR code on {[(t.get('type'), t.get('url', '')[:80]) for t in pages]}")
    return None
