"""Apple Music in the Music column: Sidra (github.com/wimpysworld/sidra), a free app round music.apple.com, from its
author's own Flatpak source (it isn't on Flathub), or a program chosen instead.

Sidra is run out of sight, with Chromium's debugger, as Spotify is (spotify.py, whose debugger code this uses). You
sign in from the XMB: what you type is put into Apple's own sign-in page inside Sidra, and is never kept or logged
here. Standard library only; every call blocks (use asyncio.to_thread)."""
import json
import os
import re
import shutil
import subprocess
import time

import spotify  # (how programs are run, and a chosen one's command)

APP = "world.wimpys.sidra"
SOURCE = f"https://flatpak.wimpys.world/{APP}.flatpakref"  # (signed: it brings its key; its runtime is Flathub's)

CONFIG = ""  # the file the chosen executable is kept in (main.py sets it)
_install = None
PORT = 9230  # (Spotify has 9229)
_started = 0.0


def _chosen() -> str:
    try:
        with open(CONFIG, encoding="utf-8") as f:
            return json.load(f).get("path", "")
    except (OSError, ValueError, AttributeError):
        return ""


def _installed():
    """"--user" or "--system" for Sidra's Flatpak, else None."""
    if not shutil.which("flatpak"):
        return None
    return next((w for w in ("--user", "--system") if spotify._run(["flatpak", "info", w, APP]).returncode == 0), None)


def state_command():
    """How to start it, or None if it isn't installed."""
    path = _chosen()
    try:
        if path and spotify._runs(path):
            return spotify._runs(path)
    except (OSError, ValueError):
        pass
    return [shutil.which("flatpak"), "run", APP] if _installed() else None


def state() -> dict:
    where = _installed()
    path = _chosen()
    cmd = state_command()
    installing = bool(_install and _install.poll() is None)
    running = bool(cmd and _targets())
    # (None till its page has loaded; then whether you're in and what it's playing)
    playing = (_on_page(_STATE) if running else None) or {}
    return {**playing, "running": running, "starting": bool(cmd) and not running and time.monotonic() - _started < 30,
            "installed": bool(cmd), "installing": installing, "removable": bool(where), "chosen": path if cmd else "",
            "failed": bool(_install and not installing and _install.returncode and not where)}


def install() -> bool:
    """For this user, so no password is needed."""
    global _install
    if _install and _install.poll() is None:
        return True
    if not shutil.which("flatpak"):
        return False
    script = f"flatpak remote-add --user --if-not-exists flathub {spotify.FLATHUB} && flatpak install --user -y --noninteractive --from {SOURCE}"
    _install = subprocess.Popen(["sh", "-c", script], env=spotify._env(), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    return True


def choose(path: str) -> bool:
    """Start this instead of Sidra ("" goes back to Sidra)."""
    if path and not spotify._runs(path):
        return False
    with open(CONFIG, "w", encoding="utf-8") as f:
        json.dump({"path": path}, f)
    return True


def start() -> bool:
    """Starts it out of sight (Game Mode keeps Steam in front), with its debugger."""
    global _started
    cmd = state_command()
    if not cmd:
        return False
    if _targets() or time.monotonic() - _started < 30:
        return True
    quit()  # (opened without the debugger: again, with it)
    _started = time.monotonic()
    # (never on screen, so Chromium mustn't slow it down or hold back its sound)
    flags = [f"--remote-debugging-port={PORT}", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling",
             "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"]
    subprocess.Popen(cmd + flags, env=spotify._env(), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                     stderr=subprocess.DEVNULL, start_new_session=True)
    return True


def quit() -> bool:
    global _started
    _started = 0.0
    if shutil.which("flatpak"):
        spotify._run(["flatpak", "kill", APP])
        time.sleep(0.3)
    return True


def leave() -> bool:
    """Closes the one started from here (it has the debugger)."""
    if not _targets():
        return False
    return quit()


def uninstall() -> bool:
    """Removes Sidra and its saved sign-in (a program you chose yourself is left alone)."""
    where = _installed()
    if not where:
        return False
    quit()
    return spotify._run(["flatpak", "uninstall", where, "--delete-data", "-y", "--noninteractive", APP], 120).returncode == 0


# --- Apple's pages ---------------------------------------------------------------------------------------------------
# Apple's sign-in is a frame from another address inside music.apple.com. Both are apple.com, so it usually has no
# debugger target of its own: each frame of each page is reached through a world of its own made in it.
def _targets() -> list:
    return [t for t in spotify._targets(PORT) if t.get("type") in ("page", "iframe", "webview")]


# Apple keeps a frame ready behind the one it shows: its fields look usable from inside, so the frame itself is checked.
_ON_SCREEN = r"""function () { const r = this.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return false;
  for (let e = this; e; e = e.parentElement) { const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0 || e.getAttribute('aria-hidden') === 'true') return false; }
  return true; }"""


def _in_frames(expression: str):
    """What `expression` gives in each frame: (the frame's address without its query, value)."""
    for target in _targets():
        try:
            ws = spotify._Socket("/devtools/" + target["webSocketDebuggerUrl"].split("/devtools/", 1)[1], 8, PORT)
        except OSError:
            continue
        count = [0]

        def ask(method, params):
            count[0] += 1
            ws.send({"id": count[0], "method": method, "params": params})
            while True:
                message = ws.recv()
                if message.get("id") == count[0]:
                    return message.get("result", {})

        def on_screen(frame_id):
            node = ask("DOM.getFrameOwner", {"frameId": frame_id}).get("backendNodeId")
            owner = ask("DOM.resolveNode", {"backendNodeId": node}).get("object", {}).get("objectId") if node else None
            if not owner:
                return True
            return ask("Runtime.callFunctionOn", {"objectId": owner, "functionDeclaration": _ON_SCREEN, "returnByValue": True}).get("result", {}).get("value") is not False

        def walk(node):
            yield node["frame"]
            for child in node.get("childFrames", []):
                if on_screen(child["frame"]["id"]):
                    yield from walk(child)

        try:
            ask("DOM.getDocument", {"depth": 0})
            for frame in list(walk(ask("Page.getFrameTree", {})["frameTree"])):
                world = ask("Page.createIsolatedWorld", {"frameId": frame["id"], "worldName": "cdb"}).get("executionContextId")
                if world is None:
                    continue
                result = ask("Runtime.evaluate", {"expression": expression, "contextId": world, "returnByValue": True, "userGesture": True})
                if "exceptionDetails" not in result:
                    yield frame.get("url", "").split("?")[0].split("#")[0], result.get("result", {}).get("value")
        except (OSError, ValueError, KeyError):
            pass
        finally:
            ws.s.close()


# (Apple's hidden fields, such as the password one before its turn, aren't "shown")
_SHOWN = r"""const shown = (e) => e.offsetWidth > 0 && e.tabIndex >= 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"]');
const first = (s) => [...document.querySelectorAll(s)].find(shown);
const FIELDS = { email: '#account_name_text_field, input[type=email], input[name=accountName], input[autocomplete~=username]',
  password: '#password_text_field, input[type=password]',
  code: 'input.form-security-code-input, input[autocomplete=one-time-code], input[maxlength="1"]' };
"""


def probe() -> list:
    """For finding out what Apple's pages hold: each frame's fields and buttons (never what's in a field)."""
    js = "(() => {" + _SHOWN + r"""return { fields: [...document.querySelectorAll('input')].map(e => [e.type, e.id, e.name, shown(e)]),
      buttons: [...document.querySelectorAll('button, a[role=button]')].filter(shown).slice(0, 30).map(e => [e.id, e.dataset.testid || '', (e.innerText || e.ariaLabel || '').trim().slice(0, 40)]) }; })()"""
    return [{"url": url, **(value or {})} for url, value in _in_frames(js)]


def _main_page():
    return next((t for t in _targets() if t.get("type") == "page" and "music.apple.com" in t.get("url", "")), None)


def _on_page(expression: str, timeout: float = 8):
    """In the player page's own world (MusicKit is there); None while there's no page."""
    page = _main_page()
    try:
        return spotify._evaluate(page, expression, timeout) if page else None
    except (OSError, ValueError, RuntimeError):
        return None


def signed_in() -> bool:
    return bool(_on_page("!!window.MusicKit?.getInstance?.()?.isAuthorized"))


def open_signin() -> str:
    """Apple's sign-in box, opened afresh: "signedin" if there's no need, "open" once pressed, "" if it couldn't be."""
    click = "(() => {" + _SHOWN + r"""const b = first('[data-testid="sign-in-button"]') || [...document.querySelectorAll('button')].find(e => shown(e) && /^sign in$/i.test(e.innerText.trim()));
      b?.click(); return !!b; })()"""
    loaded = "document.readyState === 'complete' && !!window.MusicKit?.getInstance?.()"
    until = time.monotonic() + 40
    fresh = False
    while time.monotonic() < until:
        if _on_page(loaded):
            if signed_in():
                return "signedin"
            if not fresh:  # (whatever was left from an earlier go)
                _on_page("window.__cdOld = 1; location.reload()")
                fresh = True
            elif not _on_page("!!window.__cdOld") and any(value for _, value in _in_frames(click)):
                return "open"
        time.sleep(1)
    return ""


def screen() -> dict:
    """The field Apple is asking for ("email", "password", "code" or ""), what it says is wrong, and if you're in.
    Presses "Continue with Password" and "Trust" (this device) when those are what's asked."""
    js = "(() => {" + _SHOWN + r"""const field = ['code', 'password', 'email'].find(k => first(FIELDS[k])) || '';
      if (!field || field === 'email') { const b = [...document.querySelectorAll('button')].find(e => shown(e) && !e.disabled && /^(trust|(continue|sign in) with password)$/i.test(e.innerText.trim())); b?.click(); }
      const wrong = first('#errMsg, .form-message.is-error, .signin-error, [role=alert]');
      return { field, error: (wrong?.innerText || '').trim().slice(0, 200) }; })()"""
    found = [value for _, value in _in_frames(js) if value]
    fields = [v["field"] for v in found]
    return {"field": next((k for k in ("code", "password", "email") if k in fields), ""),
            "error": next((v["error"] for v in found if v["error"]), ""), "signedIn": signed_in()}


def enter(field: str, text: str) -> bool:
    """Puts `text` in Apple's field and goes on. Never logged: nothing here may put `text` in a message."""
    if field not in ("email", "password", "code") or not isinstance(text, str):
        return False
    js = "((field, text) => {" + _SHOWN + r"""const boxes = [...document.querySelectorAll(FIELDS[field])].filter(shown);
      if (!boxes.length) return false;
      const put = (e, v) => { e.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v);
        e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      if (field === 'code' && boxes.length > 1) boxes.forEach((e, i) => put(e, text[i] || ''));
      else put(boxes[0], text);
      const go = first('#sign-in, button[type=submit]');
      if (go && !go.disabled) go.click();
      else for (const type of ['keydown', 'keypress', 'keyup']) boxes[0].dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
      return true; })""" + f"({json.dumps(field)}, {json.dumps(text)})"
    return any(value for _, value in _in_frames(js))


# --- playing, and the library ----------------------------------------------------------------------------------------
# All through MusicKit, Apple's own player object in the page.
_STATE = r"""(() => { const k = window.MusicKit?.getInstance?.(); if (!k || document.readyState !== 'complete') return null;
  const i = k.nowPlayingItem, s = k.playbackState;
  return { signedIn: !!k.isAuthorized, status: s === 3 ? 'Paused' : [1, 2, 6, 8, 9].includes(s) ? 'Playing' : 'Stopped',
    uri: i ? 'apple:track:' + i.id : '', title: i?.title || '', artist: i?.artistName || '', album: i?.albumName || '',
    length: (i?.playbackDuration || 0) / 1000, position: k.currentPlaybackTime || 0, volume: Math.round(k.volume * 100),
    shuffle: k.shuffleMode === 1, repeat: k.repeatMode === 1 ? 'one' : k.repeatMode === 2 ? 'all' : 'off' }; })()"""

_PAGES = r"""const k = window.MusicKit?.getInstance?.();
  if (!k?.isAuthorized) return null;
  const img = (a) => a?.url?.replace('{w}', '300').replace('{h}', '300') || '';
  const all = async (path) => { const out = []; let url = path;
    for (let n = 0; n < 10 && url; n++) {
      let data;
      try { data = (await k.api.music(url, { limit: 100 })).data; }
      catch (e) { if (/404|not found/i.test(String(e))) break; throw e; }  // (an empty list answers "not found")
      out.push(...(data.data || [])); url = data.next;
    }
    return out; };
"""

_LIBRARY = r"""(async () => {""" + _PAGES + r"""
  const row = (kind, x) => ({ uri: `apple:${kind}:${x.id}`, name: x.attributes?.name || '', img: img(x.attributes?.artwork),
    sub: kind === 'album' ? ['Album', x.attributes?.artistName].filter(Boolean).join('  ·  ') : 'Playlist' });
  const lists = await all('/v1/me/library/playlists');
  const albums = await all('/v1/me/library/albums');
  return JSON.stringify([...lists.map(x => row('playlist', x)), ...albums.map(x => row('album', x))]);
})()"""

# Greyed out on Apple Music (not offered in your country, or taken down): a library song still says it can be played, so
# the country's catalogue is asked for each. (Your own uploads have no catalogue id, and are left as playable.)
_TRACKS = r"""(async (kind, id) => {""" + _PAGES + r"""
  const songs = await all(`/v1/me/library/${kind}s/${id}/tracks`);
  const inShop = (x) => x.attributes?.playParams?.catalogId;
  const ids = songs.map(inShop).filter(Boolean), offered = new Set();
  let asked = true;
  try {
    for (let i = 0; i < ids.length; i += 100)
      for (const c of (await k.api.music(`/v1/catalog/${k.storefrontId}/songs`, { ids: ids.slice(i, i + 100).join(',') })).data.data || [])
        if (c.attributes?.playParams) offered.add(c.id);
  } catch (e) { asked = false; }  // (not known: none dimmed)
  return JSON.stringify(songs.map(x => ({ uri: 'apple:track:' + x.id, uid: '',
    name: x.attributes?.name || '', artist: x.attributes?.artistName || '', album: x.attributes?.albumName || '',
    ms: x.attributes?.durationInMillis || 0, img: img(x.attributes?.artwork),
    playable: !!x.attributes?.playParams && (!asked || !inShop(x) || offered.has(String(inShop(x)))) })));
})"""

_LIST = r"apple:(playlist|album):([A-Za-z0-9._-]+)"


def _read(expression: str):
    page = _main_page()
    raw = spotify._evaluate(page, expression, 30) if page else None
    return None if raw is None else json.loads(raw)


def library():
    return _read(_LIBRARY)


def tracks(uri: str):
    m = re.fullmatch(_LIST, uri or "")
    return _read(f"{_TRACKS}({json.dumps(m.group(1))}, {json.dumps(m.group(2))})") if m else None


# Apple's own "start at this place" sometimes starts at the top instead: the queue is filled, the song is found in it by
# its id and gone to. One at a time: two presses close together mixed their queues up.
_PLAY = r"""((kind, id, index, track) => { const go = async () => { const k = MusicKit.getInstance();
    const where = () => (k.queue?.items || []).findIndex(x => x.id === track);
    if (window.__cdQueue !== id || where() < 0) { await k.setQueue({ [kind]: id }); window.__cdQueue = id; }
    let at = where();
    // (Apple leaves out of the queue what it won't play: then nothing, not whatever is in that place)
    if (at < 0 && track) return 'missing';
    if (at < 0) at = index;
    if (at >= (k.queue?.items || []).length) return false;
    await k.changeToMediaAtIndex(at);
    if (k.playbackState !== 2) await k.play();
    return true; };
  return (window.__cdPlaying = (window.__cdPlaying || Promise.resolve()).catch(() => {}).then(go)); })"""


def play(context: str, index: int, track: str = ""):
    """Plays a playlist or album from one of its songs, so the rest follow. "missing": Apple won't play that one."""
    m = re.fullmatch(_LIST, context or "")
    if not m:
        return False
    args = [m.group(1), m.group(2), int(index), str(track).removeprefix("apple:track:")]
    result = _on_page(f"{_PLAY}(...{json.dumps(args)})", 25)
    return result if result == "missing" else bool(result)


def control(action: str, value: int = 0) -> bool:
    value = int(value)
    js = {"play": "k.play()", "pause": "k.pause()", "toggle": "k.playbackState === 2 ? k.pause() : k.play()",
          "next": "k.skipToNextItem()", "prev": "k.skipToPreviousItem()", "stop": "k.stop()",
          "volume": f"k.volume = {max(0, min(100, value)) / 100}", "shuffle": f"k.shuffleMode = {1 if value else 0}",
          "repeat": f"k.repeatMode = {(0, 2, 1)[max(0, min(2, value))]}"}.get(action)
    return bool(js) and bool(_on_page(f"(async () => {{ const k = MusicKit.getInstance(); await ({js}); return true; }})()"))


def logs(folder: str) -> str:
    """For finding out why an update or reload hung: the plugin's last two logs and Decky's own (nothing typed to sign
    in is in either; any line about Apple Music's calls is left out anyway)."""
    out = []
    try:
        names = sorted((os.path.join(folder, n) for n in os.listdir(folder) if n.endswith(".log")), key=os.path.getmtime)[-3:]
        for name in names:
            with open(name, encoding="utf-8", errors="replace") as f:
                out += [f"== {os.path.basename(name)}"] + f.read().splitlines()[-40:]
    except OSError as e:
        out.append(f"plugin logs: {type(e).__name__}")
    try:
        r = spotify._run(["journalctl", "-u", "plugin_loader", "-n", "150", "--no-pager", "-o", "short-precise"], 8)
        out += ["== plugin_loader", *(r.stdout or r.stderr).splitlines()]
    except (OSError, subprocess.SubprocessError) as e:
        out.append(f"journal: {type(e).__name__}")
    return "\n".join(line[:300] for line in out if "enter" not in line or "apple_music" not in line)


_INSPECT = r"""(async () => {""" + _PAGES + r"""
  const list = (await all('/v1/me/library/playlists'))[0];
  const songs = (await all(`/v1/me/library/playlists/${list.id}/tracks`)).slice(0, 10);
  const ids = songs.map(x => x.attributes?.playParams?.catalogId).filter(Boolean);
  let shop = [], error = '';
  try { shop = (await k.api.music(`/v1/catalog/${k.storefrontId}/songs`, { ids: ids.join(',') })).data.data || []; }
  catch (e) { error = String(e).slice(0, 200); }
  return JSON.stringify({ storefront: k.storefrontId, error, songs: songs.map((x, i) => {
    const c = shop.find(y => y.id === String(x.attributes?.playParams?.catalogId));
    return { n: i + 1, name: x.attributes?.name, mine: x.attributes?.playParams, found: !!c, shop: c?.attributes?.playParams || null,
      keys: Object.keys(x.attributes || {}).join(' '), shopKeys: i < 2 ? Object.keys(c?.attributes || {}).join(' ') : '' }; }) });
})()"""


def inspect():
    """For finding out what marks a greyed-out song: the first playlist's first ten, as the library and catalogue tell it."""
    return _read(_INSPECT)
