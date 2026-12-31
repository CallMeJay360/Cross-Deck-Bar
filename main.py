import asyncio
import importlib
import base64
import hashlib
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

import decky
import edat  # py_modules/edat.py: unlocks licence-locked themes with their .rap
import p3t  # py_modules/p3t.py: reads PS3 theme files
import pkg  # py_modules/pkg.py: reads the theme out of a PS3 package
import retro  # py_modules/retro.py: RetroAchievements, for games Emuchievements can't match
import friendtrophies  # py_modules/friendtrophies.py: when a friend unlocked each achievement, from their public page
import badges  # py_modules/badges.py: level progress, from an account's public badges page
import selfupdate  # py_modules/selfupdate.py: the plugin's own updates, from its GitHub releases
import localmusic  # py_modules/localmusic.py: the Music folder's songs
import soundtracks  # py_modules/soundtracks.py: Steam soundtracks
import steamhunters  # py_modules/steamhunters.py: which achievements came with which DLC
import browser  # py_modules/browser.py: the installed web browsers
import wallpapers  # py_modules/wallpapers.py: Wallpaper Engine's Video and Web wallpapers


def _settings_path() -> str:
    return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "settings.json")


def _themes_dir() -> str:
    return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "themes")


def _theme_dir(tid: str) -> str:
    return os.path.join(_themes_dir(), os.path.basename(tid))


def _cache_dir(kind: str) -> str:
    """Where one kind of saved data is kept (trophy lists, DLC groups...), a file for each entry."""
    return os.path.join(decky.DECKY_PLUGIN_RUNTIME_DIR, "cache", "".join(c for c in str(kind) if c.isalnum()))


def _cache_file(kind: str, key) -> str:
    return os.path.join(_cache_dir(kind), "".join(c for c in str(key) if c.isalnum() or c in "-_") + ".json")


def _cache_get(kind: str, key):
    try:
        with open(_cache_file(kind, key), "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return None
    except Exception as e:
        decky.logger.warning(f"cache {kind}/{key} unreadable: {e}")
        return None


def _cache_put(kind: str, key, value) -> bool:
    path = _cache_file(kind, key)
    tmp = None
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        # (a temporary file of its own: the same entry can be saved twice at once, a game's list read by two pages)
        fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), suffix=".tmp")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(value, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, path)
        return True
    except Exception as e:
        decky.logger.error(f"cache {kind}/{key} not written: {e}")
        if tmp and os.path.exists(tmp):
            os.remove(tmp)
        return False


def _theme_meta(dest: str) -> dict:
    """A theme's theme.json."""
    with open(os.path.join(dest, "theme.json"), "r", encoding="utf-8") as f:
        return json.load(f)


def _raps_dir() -> str:
    """The licences (.rap) chosen in Install, kept for the packages that need them."""
    return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "raps")


def _licences(near: str):
    """
    licences(content ID) for pkg.theme(): the .rap files that might unlock it, from the
    ones added in Install and the package's own folder. Those named after it come
    first; the rest are tried too, in case one was renamed. Tried one at a time, so
    afterwards find.last is the file of the one that fitted (if one was needed).
    """

    def find(cid: str):
        named, others, seen = [], [], set()
        for d in (_raps_dir(), os.path.dirname(near)):
            try:
                names = sorted(os.listdir(d))
            except OSError:
                continue
            for n in names:
                if not n.lower().endswith(".rap"):
                    continue
                try:
                    with open(os.path.join(d, n), "rb") as f:
                        rap = f.read(17)
                except OSError:
                    continue
                if len(rap) == 16 and rap not in seen:
                    seen.add(rap)
                    (named if n[:-4].upper() == cid.upper() else others).append((rap, os.path.join(d, n)))
        for rap, path in named + others:
            find.last = path
            yield rap

    find.last = None
    return find


_pending_pkg = None  # the last package that needed a licence it couldn't find
_progress = None  # the install under way, for the install screen: {"file", "size", "icon", "done": 0-1}

UNPACK_SHARE = 0.94  # of a package's install: getting the theme out (decrypting); the rest is installing it


async def _install(path: str) -> dict:
    global _pending_pkg, _progress
    if path.lower().endswith(".rap"):
        return await _add_rap(path)
    is_pkg = path.lower().endswith(".pkg")
    try:
        _progress = {"file": os.path.basename(path), "size": os.path.getsize(path), "icon": None, "done": 0.0}
    except OSError:
        _progress = None

    def report(share: float):
        if _progress:
            _progress["done"] = max(_progress["done"], min(1.0, share))

    def run():  # in a thread: unpacking a package can take a few seconds, unlocking one longer
        licences = _licences(path)
        data = None
        if is_pkg:
            package = pkg.load(path)  # (read once: it can be hundreds of MB)
            if _progress:
                _progress["icon"] = pkg.icon(package)
            data = pkg.theme(package, licences, lambda f: report(f * UNPACK_SHARE))[1]
        meta = p3t.install(path, _themes_dir(), data)
        if licences.last and os.path.dirname(licences.last) == _raps_dir() and meta.get("id"):
            _record_licence(meta["id"], os.path.basename(licences.last))
        return meta

    try:
        meta = await asyncio.to_thread(run)
        if _pending_pkg == path:
            _pending_pkg = None
        return meta
    except edat.NeedsLicence as e:
        _pending_pkg = path
        return {"error": str(e), "needsRap": e.content_id}
    except (pkg.PkgError, edat.EdatError) as e:
        return {"error": str(e)}
    except Exception as e:
        decky.logger.error(f"failed to install theme {path}: {e}")
        return {"error": str(e)}
    finally:
        _progress = None


def _record_licence(tid: str, name: str):
    """Note in a theme's theme.json which saved licence unlocked it, so deleting it can remove that too."""
    dest = _theme_dir(tid)
    try:
        meta = _theme_meta(dest)
        meta["licence"] = name
        with open(os.path.join(dest, "theme.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False)
    except Exception as e:
        decky.logger.error(f"couldn't note the licence of theme {tid}: {e}")


async def _add_rap(path: str) -> dict:
    try:
        with open(path, "rb") as f:
            rap = f.read(17)
        if len(rap) != 16:
            return {"error": "Not a PS3 licence (.rap)"}
        os.makedirs(_raps_dir(), exist_ok=True)
        shutil.copyfile(path, os.path.join(_raps_dir(), os.path.basename(path)))
    except OSError as e:
        return {"error": str(e)}
    added = {"rap": os.path.basename(path)}
    if not _pending_pkg or not os.path.isfile(_pending_pkg):
        return added
    return {**added, **await _install(_pending_pkg)}


_theme_entries = {}  # theme id -> (theme.json's mtime, its list entry): read once, until it's reinstalled


def _theme_entry(tid: str):
    """A theme's entry in the Theme list: its theme.json (less what the list doesn't need) and its icon."""
    dest = _theme_dir(tid)
    try:
        mtime = os.stat(os.path.join(dest, "theme.json")).st_mtime_ns
        hit = _theme_entries.get(tid)
        if hit and hit[0] == mtime:
            return hit[1]
        meta = _theme_meta(dest)
    except Exception:
        return None
    meta.pop("icons", None)
    meta.pop("sounds", None)
    meta["path"] = dest  # where its files are (shown in Information)
    # (themes installed by earlier versions have it as preview.png)
    thumb = next((p for p in (os.path.join(dest, n) for n in ("thumb.png", "preview.png")) if os.path.exists(p)), None)
    meta["thumbData"] = _data_uri(thumb, "image/png") if thumb else None
    _theme_entries[tid] = (mtime, meta)
    return meta


def _data_uri(path: str, mime: str) -> str:
    with open(path, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode("ascii")


def _read_b64(path: str):
    try:
        with open(path, "rb") as f:
            return base64.b64encode(f.read()).decode("ascii")
    except Exception:
        return None


def _read_settings():
    """
    The saved settings, or the copy kept from the save before if they're damaged (None: there are none).
    A file that can't be read at all raises, so that the defaults aren't saved over it.
    """
    path = _settings_path()
    for p in (path, path + ".bak"):
        try:
            with open(p, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                return data
        except FileNotFoundError:
            continue
        except ValueError:
            pass
        decky.logger.error(f"{p} is damaged: set aside")
        os.replace(p, p + ".bad")
    return None


def _write_settings(settings: dict) -> bool:
    path = _settings_path()
    tmp = path + ".tmp"
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(settings, f, ensure_ascii=False, indent=2)
            f.flush()
            os.fsync(f.fileno())  # (on disk before it replaces the old one: a power cut can't leave it empty)
        try:
            shutil.copyfile(path, path + ".bak")
        except FileNotFoundError:
            pass
        os.replace(tmp, path)  # atomic write
        return True
    except Exception as e:
        decky.logger.error(f"failed to write settings: {e}")
        return False


def _adopt_deckyxmb():
    """
    First run after DeckyXMB, which this was renamed from and which Decky keeps apart: its settings, themes,
    licences and startup sound are copied over. Not once this has settings or themes of its own.
    """
    new = decky.DECKY_PLUGIN_SETTINGS_DIR
    old = os.path.join(os.path.dirname(os.path.normpath(new)), "DeckyXMB")
    if not os.path.isdir(old) or os.path.exists(_settings_path()) or os.path.exists(_themes_dir()):
        return
    os.makedirs(new, exist_ok=True)
    # (settings last: cut short, it's tried again)
    for name in ("themes", "raps", "startup_sound", "settings.json"):
        source, dest = os.path.join(old, name), os.path.join(new, name)
        try:
            if os.path.isdir(source):
                shutil.copytree(source, dest, dirs_exist_ok=True)
            elif os.path.isfile(source):
                shutil.copyfile(source, dest)
        except OSError as e:
            decky.logger.error(f"DeckyXMB's {name} not copied: {e}")


# Pictures saved from a chat go in a folder of their own in Pictures, made with the first one; the XMB lists it.
CHAT_IMAGE_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp"}


def _chat_images_dir() -> str:
    return os.path.join(decky.DECKY_USER_HOME, "Pictures", "Steam Chat Images")


def _chat_image_path(name: str):
    """Where a chat picture of this name is kept; None if it isn't a picture's name."""
    name = os.path.basename(str(name))
    return os.path.join(_chat_images_dir(), name) if os.path.splitext(name)[1].lower() in CHAT_IMAGE_TYPES else None


# The startup splash's own sound, if one is chosen: copied here, so it stays even if the chosen file is moved.
STARTUP_SOUND_TYPES = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".flac": "audio/flac"}
STARTUP_SOUND_MAX = 5 * 1024 * 1024


def _startup_sound_path() -> str:
    return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "startup_sound")


def _set_startup_sound(path: str) -> dict:
    ext = os.path.splitext(path)[1].lower()
    if ext not in STARTUP_SOUND_TYPES:
        return {"error": "Choose an MP3, WAV, OGG or FLAC file."}
    try:
        if os.path.getsize(path) > STARTUP_SOUND_MAX:
            return {"error": "That file is over 5 MB. Choose a short sound."}
        os.makedirs(decky.DECKY_PLUGIN_SETTINGS_DIR, exist_ok=True)
        shutil.copyfile(path, _startup_sound_path())
        return {}
    except Exception as e:
        decky.logger.error(f"startup sound not copied: {e}")
        return {"error": "The file couldn't be read."}


# The Plugin methods' work, run in a thread (file reads and base64 of up to a track's tens of MB):
# Decky's backend serves every plugin from one event loop, which these would otherwise hold up.

def _list_themes():
    out = []
    try:
        ids = os.listdir(_themes_dir())
    except OSError:
        return out
    for tid in ids:
        entry = _theme_entry(tid)
        if entry:
            out.append(entry)
    for gone in set(_theme_entries) - set(ids):
        del _theme_entries[gone]
    return sorted(out, key=lambda t: t.get("name", "").lower())


def _background(meta: dict) -> str:
    """The file name of a theme's still background, or "" if it has none."""
    bg = meta.get("background")
    if bg is True:  # themes installed before the background's file name was recorded
        return "background.jpg"
    return os.path.basename(bg) if isinstance(bg, str) else ""


def _get_theme(tid: str):
    dest = _theme_dir(tid)
    try:
        meta = _theme_meta(dest)
    except Exception:
        return None
    icons = {}
    for iid in meta.get("icons", []):
        try:
            icons[iid] = _data_uri(os.path.join(dest, "icons", iid + ".png"), "image/png")
        except OSError:
            pass
    sounds = {}
    for sid in meta.get("sounds", []):
        try:
            sounds[sid] = _data_uri(os.path.join(dest, "sounds", os.path.basename(sid) + ".wav"), "audio/wav")
        except OSError:
            pass
    bg = _background(meta)
    path = os.path.join(dest, bg) if bg else ""
    mime = "image/png" if path.endswith(".png") else "image/jpeg"
    return {
        **meta,
        "iconData": icons,
        "soundData": sounds,
        "backgroundData": _data_uri(path, mime) if path and os.path.exists(path) else None,
    }


def _get_theme_preview(tid: str):
    dest = _theme_dir(tid)
    try:
        meta = _theme_meta(dest)
        for name in ("screenshot.png", _background(meta)):
            path = os.path.join(dest, name)
            if name and os.path.isfile(path):
                return _data_uri(path, "image/png" if name.endswith(".png") else "image/jpeg")
    except Exception as e:
        decky.logger.error(f"failed to read theme preview {tid}: {e}")
    return None


def _get_theme_scene(tid: str):
    dest = _theme_dir(tid)
    try:
        with open(os.path.join(dest, "scene.json"), "r", encoding="utf-8") as f:
            scene = f.read()  # passed through as text: the frontend parses it
        script = _read_b64(os.path.join(dest, "script.vsmx")) or ""
        return {"scene": scene, "script": script}
    except Exception:
        return None


def _delete_theme(tid: str) -> bool:
    dest = _theme_dir(tid)
    if not os.path.isdir(dest):
        return False
    try:
        licence = _theme_meta(dest).get("licence")
    except Exception:
        licence = None
    shutil.rmtree(dest, ignore_errors=True)
    if licence:
        still = []
        for other in os.listdir(_themes_dir()):
            try:
                still.append(_theme_meta(_theme_dir(other)).get("licence"))
            except Exception:
                pass
        if licence not in still:
            try:
                os.remove(os.path.join(_raps_dir(), os.path.basename(licence)))
            except OSError:
                pass
    return True


def _get_soundtrack(appid: int):
    try:
        return soundtracks.tracks(soundtracks.steam_root(decky.DECKY_USER_HOME), int(appid))
    except Exception as e:
        decky.logger.error(f"failed to read soundtrack {appid}: {e}")
        return {"downloaded": False, "tracks": []}


AUDIO_MIME = {".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4", ".flac": "audio/flac", ".wav": "audio/wav"}


def _list_music(folders: list) -> list:
    return localmusic.songs(decky.DECKY_USER_HOME, folders)


def _is_song(path: str, folders: list) -> bool:
    """A soundtrack's file or a listed song (nothing else is read)."""
    if soundtracks.is_music_file(soundtracks.steam_root(decky.DECKY_USER_HOME), path):
        return True
    return any(s["path"] == path for s in _list_music(folders))


def _music_tags(paths: list, folders: list) -> dict:
    listed = {s["path"] for s in _list_music(folders)}
    root = soundtracks.steam_root(decky.DECKY_USER_HOME)
    return localmusic.tags([p for p in paths if p in listed or soundtracks.is_music_file(root, p)])


def _music_cover(path: str, folders: list):
    """The picture inside a song's file as a data URI (None: it has none), kept until the file changes."""
    if not _is_song(path, folders):
        return None
    key = hashlib.sha1(f"{path}|{os.path.getmtime(path)}".encode("utf-8", "surrogateescape")).hexdigest()
    out = os.path.join(_cache_dir("musiccovers"), key + ".jpg")
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        # (Decky's own library path would break the system's ffmpeg)
        env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
        try:
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", path, "-an", "-frames:v", "1", "-vf", "scale=256:-2", out],
                env=env, timeout=10, stdin=subprocess.DEVNULL, capture_output=True,
            )
        except (OSError, subprocess.SubprocessError) as e:
            decky.logger.warning(f"no cover of {path}: {e}")
            return None
    return _data_uri(out, "image/jpeg") if os.path.exists(out) else None


def _load_soundtrack_audio(path: str, folders: list):
    if not _is_song(path, folders):
        return None
    data = _read_b64(path)
    return {"data": data, "mime": AUDIO_MIME[os.path.splitext(path)[1].lower()]} if data else None


VIDEO_TYPES = (".mp4", ".m4v", ".webm", ".mkv", ".mov")
VIDEO_DEPTH = 4  # folders within folders
VIDEO_MOST = 500


def _list_videos(folders: list) -> list:
    """The video files in the Videos folder and those added in Video Settings (each file once)."""
    out, seen = [], set()
    for top in [os.path.join(decky.DECKY_USER_HOME, "Videos"), *folders]:
        if not isinstance(top, str) or not os.path.isabs(top):
            continue
        album = os.path.basename(os.path.normpath(top)) or top
        for root, dirs, names in os.walk(top):
            deep = os.path.relpath(root, top).count(os.sep)
            dirs[:] = [d for d in dirs if not d.startswith(".")] if deep < VIDEO_DEPTH - 1 else []
            for n in names:
                if n.startswith(".") or not n.lower().endswith(VIDEO_TYPES):
                    continue
                path = os.path.join(root, n)
                real = os.path.realpath(path)
                if real in seen:
                    continue
                try:
                    st = os.stat(path)
                except OSError:
                    continue
                seen.add(real)
                out.append({"path": path, "name": os.path.splitext(n)[0], "size": st.st_size, "mtime": int(st.st_mtime), "album": album})
                if len(out) >= VIDEO_MOST:
                    return out
    return out


def _is_video(path: str, folders: list) -> bool:
    """Whether it's one of the listed videos (nothing else is read or deleted)."""
    return any(v["path"] == path for v in _list_videos(folders))


def _video_thumb(path: str, folders: list):
    """A frame of a video as a data URI (None: ffmpeg couldn't), kept until the file changes."""
    if not _is_video(path, folders):
        return None
    key = hashlib.sha1(f"{path}|{os.path.getmtime(path)}".encode("utf-8", "surrogateescape")).hexdigest()
    out = os.path.join(_cache_dir("videothumbs"), key + ".jpg")
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        # (Decky's own library path would break the system's ffmpeg)
        env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
        for at in ("1", "0"):  # a second in; a shorter one, its first frame
            try:
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-ss", at, "-i", path, "-frames:v", "1", "-vf", "scale=320:-2", out],
                    env=env, timeout=10, stdin=subprocess.DEVNULL, capture_output=True,
                )
            except (OSError, subprocess.SubprocessError) as e:
                decky.logger.warning(f"no picture of {path}: {e}")
                return None
            if os.path.exists(out):
                break
    return _data_uri(out, "image/jpeg") if os.path.exists(out) else None


def _delete_video(path: str, folders: list) -> bool:
    if not _is_video(path, folders):
        return False
    try:
        os.remove(path)
        return True
    except OSError as e:
        decky.logger.error(f"couldn't delete {path}: {e}")
        return False


def _trim_video(path: str, start: float, end: float, folders: list):
    """Saves start..end (seconds) of a listed video as a new file beside it; its name (None: it couldn't)."""
    if not _is_video(path, folders) or not 0 <= start < end:
        return None
    stem, ext = os.path.splitext(path)
    n, out = 1, f"{stem} (cut){ext}"
    while os.path.exists(out):
        n += 1
        out = f"{stem} (cut {n}){ext}"
    # Copied as it is, not re-encoded: quick and as sharp, but it starts on the key frame at or before `start`.
    env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
    try:
        done = subprocess.run(
            ["ffmpeg", "-v", "error", "-n", "-ss", f"{start:.2f}", "-i", path, "-t", f"{end - start:.2f}", "-c", "copy", "-avoid_negative_ts", "make_zero", out],
            env=env, timeout=120, stdin=subprocess.DEVNULL, capture_output=True,
        )
    except (OSError, subprocess.SubprocessError) as e:
        done = None
        decky.logger.error(f"couldn't cut {path}: {e}")
    if done is None or done.returncode != 0 or not os.path.exists(out):
        if done is not None:
            decky.logger.error(f"couldn't cut {path}: {done.stderr.decode(errors='replace')[:500]}")
        if os.path.exists(out):
            os.remove(out)
        return None
    os.chown(out, os.stat(path).st_uid, os.stat(path).st_gid) if hasattr(os, "chown") else None
    return os.path.basename(out)


def _game_processes(appid: int) -> tuple:
    """A running game's processes, below Steam's reaper for it: (those directly under it, all of them), as (pid, state)."""
    mark = f"AppId={int(appid)}".encode()
    kids: dict = {}
    reapers = []
    for name in os.listdir("/proc"):
        if not name.isdigit():
            continue
        try:
            with open(f"/proc/{name}/stat", "rb") as f:
                state, parent = f.read().rsplit(b")", 1)[1].split()[:2]
            kids.setdefault(int(parent), []).append((int(name), state.decode()))
            with open(f"/proc/{name}/cmdline", "rb") as f:
                args = f.read().split(b"\0")
        except (OSError, IndexError, ValueError):
            continue  # gone meanwhile
        if args[0].endswith(b"reaper") and mark in args:
            reapers.append(int(name))
    direct = [k for r in reapers for k in kids.get(r, [])]
    every, todo = [], list(direct)
    while todo:
        proc = todo.pop()
        every.append(proc)
        todo.extend(kids.get(proc[0], []))
    return direct, every


def _paused(appid: int) -> bool:
    states = [state for _, state in _game_processes(appid)[0] if state != "Z"]
    return bool(states) and all(s == "T" for s in states)


def _resume(appid: int) -> None:
    for pid, state in _game_processes(appid)[1]:
        if state == "T":
            try:
                os.kill(pid, signal.SIGCONT)
            except OSError as e:
                decky.logger.warning(f"not resumed: {pid}: {e}")


class Plugin:
    # Running games, which the Pause Games plugin may have frozen

    async def read_picture(self, path: str):
        """A picture's bytes (base64), for Game Settings' artwork: pictures only, and not huge ones."""
        try:
            if not path.lower().endswith((".png", ".jpg", ".jpeg")) or os.path.getsize(path) > 20 * 1024 * 1024:
                return None
        except OSError:
            return None
        return _read_b64(path)

    async def paused_games(self, appids: list) -> list:
        return await asyncio.to_thread(lambda: [a for a in appids if _paused(a)])

    async def resume_game(self, appid: int):
        await asyncio.to_thread(_resume, appid)

    async def save_chat_image(self, name: str, data: str) -> bool:
        path = _chat_image_path(name)
        if not path:
            return False
        try:
            os.makedirs(_chat_images_dir(), exist_ok=True)
            with open(path, "wb") as f:
                f.write(base64.b64decode(data))
            return True
        except Exception as e:
            decky.logger.error(f"failed to save a chat picture: {e}")
            return False

    async def delete_chat_image(self, name: str) -> bool:
        path = _chat_image_path(name)
        if not path:
            return False
        try:
            os.remove(path)
            return True
        except OSError as e:
            decky.logger.error(f"failed to delete a chat picture: {e}")
            return False

    async def list_chat_images(self):
        try:
            with os.scandir(_chat_images_dir()) as found:
                return [{"name": e.name, "saved": int(e.stat().st_mtime)} for e in found if e.is_file() and _chat_image_path(e.name)]
        except FileNotFoundError:
            return []

    async def get_chat_image(self, name: str):
        path = _chat_image_path(name)
        try:
            return _data_uri(path, CHAT_IMAGE_TYPES[os.path.splitext(path)[1].lower()]) if path else None
        except OSError:
            return None

    async def get_level_progress(self, steamid: str):
        # (None: not read, to be asked again; {}: the account doesn't show it)
        try:
            return await asyncio.to_thread(badges.progress, str(steamid))
        except Exception as e:
            decky.logger.warning(f"level progress not read: {e}")
            return None

    async def get_friend_trophies(self, steamid: str, appid: int):
        # (None: not read; {}: their page doesn't show it)
        try:
            return await asyncio.to_thread(friendtrophies.unlocked, str(steamid), int(appid))
        except Exception as e:
            decky.logger.warning(f"friend's trophies not read: {e}")
            return None

    async def get_settings(self):
        return _read_settings()

    async def set_settings(self, settings: dict) -> bool:
        return _write_settings(settings) if isinstance(settings, dict) else False

    async def set_startup_sound(self, path: str) -> dict:
        return await asyncio.to_thread(_set_startup_sound, str(path))

    async def get_startup_sound(self):
        return await asyncio.to_thread(_read_b64, _startup_sound_path())

    # PS3 themes (.p3t)

    async def theme_browse_dir(self):
        """Where Install's file browser starts: Downloads, if there is one."""
        home = decky.DECKY_USER_HOME
        downloads = os.path.join(home, "Downloads")
        return downloads if os.path.isdir(downloads) else home

    async def list_browsers(self) -> dict:
        return await asyncio.to_thread(browser.installed, decky.DECKY_USER_HOME)

    async def video_ready(self, browser_id: str) -> bool:
        return await asyncio.to_thread(browser.video_ready, decky.DECKY_USER_HOME, str(browser_id))

    async def enable_video(self, browser_id: str) -> None:
        await asyncio.to_thread(browser.enable_video, decky.DECKY_USER_HOME, str(browser_id))

    async def fill_video(self, browser_id: str) -> None:
        await asyncio.to_thread(browser.fill_video, decky.DECKY_USER_HOME, str(browser_id))

    async def close_web_apps(self, addresses: list) -> int:
        closed = await asyncio.to_thread(browser.close_web_apps, decky.DECKY_USER_HOME, addresses)
        if closed:
            decky.logger.info("closed %d web app process(es) left running", closed)
        return closed

    async def list_wallpapers(self):
        """The downloaded Wallpaper Engine wallpapers that can be shown, with their addresses."""
        return await wallpapers.list_wallpapers(decky.DECKY_USER_HOME)

    async def list_themes(self):
        """Installed themes (their theme.json, plus their icon as a data URI), by name."""
        return await asyncio.to_thread(_list_themes)

    async def install_progress(self):
        """The install under way (see _progress), or None."""
        return _progress

    async def install_theme(self, path: str):
        """
        Install a .p3t, or the theme inside a PS3 package. A .rap is kept for the packages that
        need it, and the last package that needed a licence is tried again with it.
        """
        return await _install(path)

    async def get_theme(self, tid: str):
        """A theme's icons (by PS3 icon id) and background, as data URIs."""
        return await asyncio.to_thread(_get_theme, tid)

    async def get_theme_preview(self, tid: str):
        """A theme's preview picture (themes installed before it was kept: their background instead), as a data URI."""
        return await asyncio.to_thread(_get_theme_preview, tid)

    async def get_theme_scene(self, tid: str):
        """A dynamic theme's scene (scene.json, as text) and its script (base64), if it has one."""
        return await asyncio.to_thread(_get_theme_scene, tid)

    async def get_theme_texture(self, tid: str, index: int):
        """One of a scene's textures: zlib-compressed pixels (DXT blocks or RGBA), base64."""
        return await asyncio.to_thread(_read_b64, os.path.join(_theme_dir(tid), f"tex{int(index)}.z"))

    async def delete_theme(self, tid: str) -> bool:
        """Delete a theme, and the saved licence that unlocked it (unless another theme needs it too)."""
        return await asyncio.to_thread(_delete_theme, tid)

    async def get_soundtrack(self, appid: int):
        """A soundtrack's tracks (Steam's list, downloaded or not) and their files once downloaded."""
        return await asyncio.to_thread(_get_soundtrack, appid)

    async def load_soundtrack_audio(self, path: str, folders: list):
        """A song's audio, base64 (only soundtrack files and songs in the searched folders)."""
        return await asyncio.to_thread(_load_soundtrack_audio, path, folders if isinstance(folders, list) else [])

    async def list_music(self, folders: list):
        """Songs: those in the Music folder and in the folders added in Music Settings."""
        return await asyncio.to_thread(_list_music, folders if isinstance(folders, list) else [])

    # Spotify and Apple Music (py_modules/spotify.py, applemusic.py) aren't loaded with the plugin, only when the XMB first
    # asks about one (the Music column); what watches them only once one is running.

    def _watch_music_apps(self):
        """Closes them on the way to the desktop or another account: a thread looking out for that."""
        if getattr(self, "_watching", False) or not getattr(self, "_leaving", None):
            return
        self._watching = True

        def leave_apple():
            if "applemusic" in sys.modules:
                sys.modules["applemusic"].leave()

        watch = importlib.import_module("spotify").watch
        threading.Thread(target=watch, args=(self._leaving, leave_apple), daemon=True).start()

    async def spotify(self, what: str, args: list):
        """Spotify in the Music column: its state, installing and starting it, its library and what it plays."""
        spotify = importlib.import_module("spotify")
        spotify.CONFIG = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "spotify.json")
        calls = {
            "state": spotify.state, "install": spotify.install, "start": spotify.start, "control": spotify.control,
            "library": spotify.library, "tracks": spotify.tracks, "play": spotify.play,
            "qr": lambda: spotify.qr(decky.logger.info), "choose": spotify.choose, "uninstall": spotify.uninstall, "close": spotify.quit, "leave": spotify.leave,
        }
        if what not in calls:
            return None
        try:
            result = await asyncio.to_thread(calls[what], *(args if isinstance(args, list) else []))
            if what == "start" or (what == "state" and result and result.get("running")):
                self._watch_music_apps()
            return result
        except Exception as e:
            decky.logger.warning(f"spotify {what}: {e}")
            return None

    async def apple_music(self, what: str, args: list):
        """Apple Music in the Music column: its state, installing, choosing and deleting the program."""
        applemusic = importlib.import_module("applemusic")
        applemusic.CONFIG = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "apple-music.json")
        def state():
            s = applemusic.state()
            if applemusic.seen and not s["running"]:
                decky.logger.warning("apple music: closed, not from here")
            applemusic.seen = s["running"]
            return s

        calls = {"state": state, "install": applemusic.install, "choose": applemusic.choose,
                 "uninstall": applemusic.uninstall, "close": applemusic.quit, "start": applemusic.start,
                 "signin": applemusic.open_signin, "signed_in": applemusic.signed_in,
                 "library": applemusic.library, "tracks": applemusic.tracks, "play": applemusic.play, "control": applemusic.control,
                 "logs": lambda: applemusic.logs(decky.DECKY_PLUGIN_LOG_DIR), "screen": applemusic.screen, "enter": applemusic.enter, "probe": applemusic.probe}
        if what not in calls:
            return None
        try:
            result = await asyncio.to_thread(calls[what], *(args if isinstance(args, list) else []))
            if what == "start" or (what == "state" and result and result.get("running")):
                self._watch_music_apps()
            return result
        except Exception as e:
            # (only the kind of error: what was typed to sign in must never reach the log)
            decky.logger.warning(f"apple music {what}: {type(e).__name__}")
            return None

    async def delete_songs(self, paths: list, folders: list):
        """Listed songs' files, deleted."""
        return await asyncio.to_thread(localmusic.delete_songs, decky.DECKY_USER_HOME, folders if isinstance(folders, list) else [], paths if isinstance(paths, list) else [])

    async def write_music_tags(self, paths: list, field: str, value: str, folders: list):
        """Changes a tag (title, artist and so on) of listed songs."""
        return await asyncio.to_thread(localmusic.write_tags, decky.DECKY_USER_HOME, folders if isinstance(folders, list) else [], paths if isinstance(paths, list) else [], str(field), str(value))

    async def delete_music_folder(self, path: str, folders: list):
        """A folder's songs, deleted (and the folder, if nothing else is in it)."""
        return await asyncio.to_thread(localmusic.delete_folder, decky.DECKY_USER_HOME, folders if isinstance(folders, list) else [], path)

    async def rename_music_folder(self, path: str, name: str, folders: list):
        """A folder of songs, renamed."""
        return await asyncio.to_thread(localmusic.rename_folder, decky.DECKY_USER_HOME, folders if isinstance(folders, list) else [], path, str(name))

    async def music_cover(self, path: str, folders: list):
        """A listed song's own cover."""
        return await asyncio.to_thread(_music_cover, path, folders if isinstance(folders, list) else [])

    async def music_tags(self, paths: list, folders: list):
        """Listed songs' tags."""
        return await asyncio.to_thread(_music_tags, paths, folders if isinstance(folders, list) else [])

    async def list_videos(self, folders: list):
        """Video files: those in the Videos folder and in the folders added in Video Settings."""
        return await asyncio.to_thread(_list_videos, folders if isinstance(folders, list) else [])

    async def video_thumb(self, path: str, folders: list):
        """A listed video's picture."""
        return await asyncio.to_thread(_video_thumb, path, folders if isinstance(folders, list) else [])

    async def delete_video(self, path: str, folders: list) -> bool:
        """Deletes a listed video's file."""
        return await asyncio.to_thread(_delete_video, path, folders if isinstance(folders, list) else [])

    async def trim_video(self, path: str, start: float, end: float, folders: list):
        """A cut of a listed video, saved as a new file."""
        return await asyncio.to_thread(_trim_video, path, float(start), float(end), folders if isinstance(folders, list) else [])

    # RetroAchievements

    async def retro_games(self):
        """The games played on Emuchievements' RetroAchievements account, with their progress (None: no account)."""
        try:
            return {"games": await asyncio.to_thread(retro.games), "error": retro.last_error}
        except Exception as e:
            decky.logger.error(f"RetroAchievements games failed: {e}")
            return {"games": None, "error": retro.last_error or str(e)}

    async def retro_achievements(self, game_id: int):
        """One RetroAchievements game's achievements (None: no account, or it couldn't be asked)."""
        try:
            return await asyncio.to_thread(retro.achievements, game_id)
        except Exception as e:
            decky.logger.error(f"RetroAchievements game {game_id} failed: {e}")
            return None

    # Saved data (trophy lists, DLC groups, RetroAchievements' games): kept across restarts, shown at once, read again behind

    async def cache_get(self, kind: str, key):
        """One saved entry (None: there isn't one)."""
        return await asyncio.to_thread(_cache_get, kind, key)

    async def cache_put(self, kind: str, key, value) -> bool:
        """Saves one entry."""
        return await asyncio.to_thread(_cache_put, kind, key, value)

    # Steam Hunters

    async def trophy_groups(self, appid: int):
        """A Steam game's achievements grouped by the DLC (or update) they came with ([]: none; None: couldn't be asked)."""
        return await asyncio.to_thread(steamhunters.groups, appid)

    async def check_update(self) -> dict:
        """The version here and the newest released (with "error" instead, when that can't be had)."""
        current = decky.DECKY_PLUGIN_VERSION
        try:
            release = await asyncio.to_thread(selfupdate.latest)
        except Exception as e:
            decky.logger.warning(f"update check: {e}")
            return {"current": current, "error": str(e)}
        return {"current": current, "version": release["version"], "notes": release["notes"]}

    async def download_update(self) -> dict:
        """The newest release's ZIP, downloaded and checked, for Decky to install."""
        try:
            return await asyncio.to_thread(selfupdate.download, os.path.join(decky.DECKY_PLUGIN_RUNTIME_DIR, "update"))
        except Exception as e:
            decky.logger.error(f"update download: {e}")
            return {"error": str(e)}

    async def update_progress(self) -> int:
        return selfupdate.percent

    async def _migration(self):
        try:
            _adopt_deckyxmb()
        except Exception as e:
            decky.logger.error(f"DeckyXMB's settings not copied: {e}")

    async def _main(self):
        decky.logger.info("loaded")
        self._leaving = threading.Event()

    async def _unload(self):
        # (each step logged: an update or reload has hung Decky's loader, and the last line says where it got to)
        decky.logger.info("unload: started")
        wallpapers.stop()
        if getattr(self, "_leaving", None):
            self._leaving.set()
        # (Decky kills a plugin that takes 5 s, and closing Spotify through asyncio.to_thread got stuck here on an update:
        # threads of their own, not waited for beyond 3 s between them)
        def close(name, leave):
            try:
                decky.logger.info(f"unload: {name} done (was running: {leave()})")
            except Exception as e:
                decky.logger.warning(f"unload: {name} not closed: {type(e).__name__}")

        closing = [threading.Thread(target=close, args=(name, sys.modules[module].leave), daemon=True)
                   for name, module in (("spotify", "spotify"), ("apple music", "applemusic")) if module in sys.modules]
        for t in closing:
            t.start()
        until = time.monotonic() + 3
        for t in closing:
            t.join(max(0, until - time.monotonic()))
        decky.logger.info("unload: finished")

    # No _uninstall: Decky runs it on every update too (it uninstalls the old version first), so anything
    # deleted there would be lost with each one.
