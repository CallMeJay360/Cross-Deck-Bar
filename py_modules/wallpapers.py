"""The user's Wallpaper Engine wallpapers (Video and Web ones, as downloaded by Steam's Workshop),
and a small server on this machine only that hands their files to the XMB."""

import asyncio
import json
import mimetypes
import os
import re
from urllib.parse import quote, unquote

APP_ID = "431960"  # Wallpaper Engine
VIDEO_EXTS = (".mp4", ".webm", ".m4v", ".mov")

# Given to a Web wallpaper before its own scripts: what Wallpaper Engine would do for it. Its settings are
# handed over at their defaults, its audio listener hears silence, and nothing it plays makes a sound. Each
# move through the XMB arrives as a message, and glides a pointer on over it, as a mouse would.
SHIM = """<script>(function () {
var props = __PROPS__;
var play = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = function () { this.muted = true; return play.apply(this, arguments); };
var x = 0.5, y = 0.5, tx = 0.5, ty = 0.5, way = { x: 1, y: 1 }, gliding = false;
function on(v, by, axis) {  // one step on, turning back at an edge so a long list keeps it moving
  var next = v + by * way[axis];
  if (next < 0.05 || next > 0.95) { way[axis] = -way[axis]; next = v + by * way[axis]; }
  return next;
}
function glide() {
  x += (tx - x) * 0.12; y += (ty - y) * 0.12;
  var cx = x * innerWidth, cy = y * innerHeight, at = document.elementFromPoint(cx, cy) || document.body;
  var o = { clientX: cx, clientY: cy, screenX: cx, screenY: cy, bubbles: true, view: window };
  if (at) { at.dispatchEvent(new PointerEvent("pointermove", o)); at.dispatchEvent(new MouseEvent("mousemove", o)); }
  gliding = Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
  if (gliding) requestAnimationFrame(glide);
}
window.addEventListener("message", function (e) {
  if (!e.data || e.data.type !== "xmb-nudge") return;  // (sent by another of Steam's windows than the parent)
  if (e.data.dx) tx = on(tx, 0.14 * e.data.dx, "x");
  if (e.data.dy) ty = on(ty, 0.1 * e.data.dy, "y");
  if (!gliding) { gliding = true; requestAnimationFrame(glide); }
});
window.wallpaperRegisterAudioListener = function (f) { var a = new Array(128).fill(0); setInterval(function () { f(a); }, 100); };
window.addEventListener("load", function () {
  setTimeout(function () {
    var l = window.wallpaperPropertyListener;
    if (!l) return;
    try { l.applyUserProperties && l.applyUserProperties(props); } catch (e) { console.warn(e); }
    try { l.applyGeneralProperties && l.applyGeneralProperties({ fps: 30 }); } catch (e) { console.warn(e); }
  }, 0);
});
})();</script>"""

_server = None
_port = 0
_starting = asyncio.Lock()  # (two listings at once start one server)
_token = os.urandom(16).hex()
_folders: dict = {}  # a listed wallpaper's id → its folder


def _libraries(home: str) -> list:
    """Steam's library folders (the internal one, and any on an SD card or drive)."""
    found = []
    for root in (os.path.join(home, ".local", "share", "Steam"), os.path.join(home, ".steam", "steam")):
        found.append(root)
        try:
            with open(os.path.join(root, "steamapps", "libraryfolders.vdf"), "r", encoding="utf-8", errors="replace") as f:
                found += [p.replace("\\\\", "\\") for p in re.findall(r'"path"\s+"([^"]+)"', f.read())]
        except OSError:
            pass
    unique = {}
    for path in found:
        if os.path.isdir(path):
            unique.setdefault(os.path.realpath(path), path)
    return list(unique.values())


def _read(folder: str):
    """One wallpaper's entry, or None if it isn't a Video or Web one with its file there."""
    try:
        with open(os.path.join(folder, "project.json"), "r", encoding="utf-8-sig", errors="replace") as f:
            project = json.load(f)
        file = str(project.get("file") or "")
        kind = str(project.get("type") or "").lower()
        if not kind:
            kind = "web" if file.lower().endswith((".html", ".htm")) else "video" if file.lower().endswith(VIDEO_EXTS) else ""
        if kind not in ("video", "web") or not file or _inside(folder, file) is None:
            return None
        if kind == "video" and not file.lower().endswith(VIDEO_EXTS):
            return None
        return {"title": str(project.get("title") or os.path.basename(folder)), "type": kind, "file": file}
    except Exception:
        return None


def _inside(folder: str, rel: str):
    """A file within a wallpaper's folder, or None (nothing outside it is ever read)."""
    base = os.path.realpath(folder)
    path = os.path.realpath(os.path.join(base, rel.replace("\\", "/").lstrip("/")))
    return path if path.startswith(base + os.sep) and os.path.isfile(path) else None


def scan(home: str) -> list:
    found = {}
    for library in _libraries(home):
        content = os.path.join(library, "steamapps", "workshop", "content", APP_ID)
        try:
            names = os.listdir(content)
        except OSError:
            continue
        for wid in names:
            if not wid.isdigit() or wid in found:
                continue
            folder = os.path.join(content, wid)
            entry = _read(folder)
            if entry:
                found[wid] = {"id": wid, **entry}
                _folders[wid] = folder
    return sorted(found.values(), key=lambda w: w["title"].lower())


def _page(folder: str, path: str) -> bytes:
    """A Web wallpaper's page, with the shim put in ahead of its scripts."""
    props = {}
    try:
        with open(os.path.join(folder, "project.json"), "r", encoding="utf-8-sig", errors="replace") as f:
            props = json.load(f).get("general", {}).get("properties", {})
    except Exception:
        pass
    with open(path, "rb") as f:
        html = f.read()
    shim = SHIM.replace("__PROPS__", json.dumps(props).replace("</", "<\\/")).encode()
    head = re.search(rb"<head[^>]*>", html, re.IGNORECASE) or re.search(rb"<!doctype[^>]*>", html, re.IGNORECASE)
    at = head.end() if head else 0
    return html[:at] + shim + html[at:]


async def _respond(writer, status: str, headers: dict, body: bytes = b""):
    lines = [f"HTTP/1.1 {status}", *(f"{k}: {v}" for k, v in headers.items()), "Connection: close", "", ""]
    writer.write("\r\n".join(lines).encode("latin-1") + body)
    await writer.drain()


async def _serve(reader, writer):
    try:
        request = (await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 10)).decode("latin-1").split("\r\n")
        method, target, _ = request[0].split(" ", 2)
        headers = {k.strip().lower(): v.strip() for k, _, v in (line.partition(":") for line in request[1:])}
        parts = target.split("?", 1)[0].split("/", 3)  # "", token, id, file
        path = None
        if method in ("GET", "HEAD") and len(parts) == 4 and parts[1] == _token and headers.get("host") == f"127.0.0.1:{_port}":
            folder = _folders.get(parts[2])
            path = _inside(folder, unquote(parts[3])) if folder else None
        if not path:
            return await _respond(writer, "404 Not Found", {"Content-Length": 0})
        kind = mimetypes.guess_type(path)[0] or "application/octet-stream"
        common = {"Content-Type": kind, "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Accept-Ranges": "bytes"}
        if path.lower().endswith((".html", ".htm")):
            body = await asyncio.to_thread(_page, folder, path)
            return await _respond(writer, "200 OK", {**common, "Content-Length": len(body)}, body if method == "GET" else b"")
        size = os.path.getsize(path)
        start, end, status = 0, size - 1, "200 OK"
        asked = re.fullmatch(r"bytes=(\d*)-(\d*)", headers.get("range", ""))
        if asked and (asked[1] or asked[2]):
            if asked[1]:
                start, end = int(asked[1]), min(int(asked[2]) if asked[2] else size - 1, size - 1)
            else:
                start = max(0, size - int(asked[2]))
            if start > end:
                return await _respond(writer, "416 Range Not Satisfiable", {"Content-Range": f"bytes */{size}", "Content-Length": 0})
            status = "206 Partial Content"
            common["Content-Range"] = f"bytes {start}-{end}/{size}"
        await _respond(writer, status, {**common, "Content-Length": end - start + 1})
        if method == "HEAD":
            return
        with open(path, "rb") as f:
            f.seek(start)
            left = end - start + 1
            while left > 0:
                chunk = await asyncio.to_thread(f.read, min(left, 256 * 1024))
                if not chunk:
                    break
                writer.write(chunk)
                await writer.drain()
                left -= len(chunk)
    except (ConnectionError, asyncio.IncompleteReadError, asyncio.TimeoutError, ValueError):
        pass  # (the page let go of it: a video seeking, a wallpaper taken down)
    finally:
        writer.close()


async def list_wallpapers(home: str) -> list:
    """The wallpapers there are, each with the address its file is at (the server is started for the first)."""
    global _server, _port
    found = await asyncio.to_thread(scan, home)
    async with _starting:
        if found and not _server:
            _server = await asyncio.start_server(_serve, "127.0.0.1", 0)
            _port = _server.sockets[0].getsockname()[1]
    return [
        {"id": w["id"], "title": w["title"], "type": w["type"], "url": f"http://127.0.0.1:{_port}/{_token}/{w['id']}/{quote(w['file'])}"}
        for w in found
    ]


def stop():
    global _server
    if _server:
        _server.close()
        _server = None
