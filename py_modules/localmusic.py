"""
Local music: the songs in the device's Music folder and in the folders added in
Music Settings, and their tags (title, artist, album, genre), read with ffprobe; and renaming and deleting them.
"""

import json
import os
import subprocess

from soundtracks import AUDIO

DEPTH = 5  # folders within folders
MOST = 2000


def songs(home: str, folders: list) -> list:
    """[{"path", "name", "dir", "top"}] of every song (each file once). "top": loose in the Music folder itself."""
    out, seen = [], set()
    main = os.path.normpath(os.path.join(home, "Music"))
    for top in [main, *folders]:
        if not isinstance(top, str) or not os.path.isabs(top):
            continue
        top = os.path.normpath(top)
        for root, dirs, names in os.walk(top):
            deep = os.path.relpath(root, top).count(os.sep)
            dirs[:] = sorted((d for d in dirs if not d.startswith(".")), key=str.lower) if deep < DEPTH - 1 else []
            for n in sorted(names, key=str.lower):
                if n.startswith(".") or os.path.splitext(n)[1].lower() not in AUDIO:
                    continue
                path = os.path.join(root, n)
                real = os.path.realpath(path)
                if real in seen:
                    continue
                seen.add(real)
                out.append({"path": path, "name": os.path.splitext(n)[0], "dir": root, "top": root == main})
                if len(out) >= MOST:
                    return out
    return out


_tags = {}  # (path, mtime) → tags


def _probe(path: str) -> dict:
    # (Decky's own library path would break the system's ffprobe)
    env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
    try:
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-of", "json", "-show_entries", "format=duration,bit_rate:format_tags:stream_tags:stream=codec_type,codec_name,sample_rate,bit_rate", path],
            env=env, timeout=10, stdin=subprocess.DEVNULL, capture_output=True,
        )
        data = json.loads(r.stdout or b"{}")
    except (OSError, ValueError, subprocess.SubprocessError):
        return {}
    found = {}
    # (Ogg keeps them on the stream; the file's own come first)
    for section in [data.get("format") or {}, *(data.get("streams") or [])]:
        for k, v in (section.get("tags") or {}).items():
            found.setdefault(k.lower(), str(v).strip())

    def number(v):
        head = str(v or "").split("/")[0].strip()
        return int(head) if head.isdigit() else 0

    try:
        seconds = int(float((data.get("format") or {}).get("duration") or 0))
    except ValueError:
        seconds = 0
    audio = next((s for s in data.get("streams") or [] if s.get("codec_type") == "audio"), {})

    def whole(v):
        return int(v) if str(v or "").isdigit() else 0

    return {
        "released": found.get("date") or found.get("year", ""),
        "codec": audio.get("codec_name", ""),
        "rate": whole(audio.get("sample_rate")),
        "bitrate": whole(audio.get("bit_rate")) or whole((data.get("format") or {}).get("bit_rate")),
        "title": found.get("title", ""),
        "artist": found.get("artist") or found.get("album_artist", ""),
        "album": found.get("album", ""),
        "genre": found.get("genre", ""),
        "number": number(found.get("track")),
        "disc": number(found.get("disc")),
        "seconds": seconds,
    }


def tags(paths: list) -> dict:
    """{path: tags} for files already known to be listed."""
    out = {}
    for p in paths:
        try:
            key = (p, os.path.getmtime(p))
        except OSError:
            continue
        if key not in _tags:
            _tags[key] = _probe(p)
        try:
            out[p] = {**_tags[key], "size": os.path.getsize(p)}
        except OSError:
            continue
    return out


def delete_songs(home: str, folders: list, paths: list) -> int:
    """Deletes these listed songs' files; how many went."""
    listed = {s["path"] for s in songs(home, folders)}
    gone = 0
    for p in paths:
        if p in listed:
            os.remove(p)
            gone += 1
    return gone


FIELDS = ("title", "album", "artist", "genre", "date", "disc", "track")


def write_tags(home: str, folders: list, paths: list, field: str, value: str) -> bool:
    """Writes one tag into these listed songs (copied by ffmpeg, the sound untouched); False if any couldn't be."""
    if field not in FIELDS or not paths:
        return False
    listed = {s["path"] for s in songs(home, folders)}
    env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
    done = True
    for p in paths:
        if p not in listed:
            done = False
            continue
        root, ext = os.path.splitext(os.path.basename(p))
        out = os.path.join(os.path.dirname(p), f".{root}.tagging{ext}")
        where = ["-metadata", f"{field}={value}"]
        if ext.lower() in (".ogg", ".oga", ".opus"):
            where += ["-metadata:s:a:0", f"{field}={value}"]  # (Ogg keeps them on the stream)
        try:
            r = subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", p, "-map", "0", "-c", "copy", *where, out],
                env=env, timeout=60, stdin=subprocess.DEVNULL, capture_output=True,
            )
            # (the song is only replaced by a whole copy of itself)
            if r.returncode == 0 and os.path.getsize(out) > os.path.getsize(p) // 2:
                os.replace(out, p)
            else:
                done = False
        except (OSError, subprocess.SubprocessError):
            done = False
        finally:
            if os.path.exists(out):
                os.remove(out)
    return done


def delete_folder(home: str, folders: list, path: str) -> bool:
    """Deletes the songs in a folder, then the folder if that leaves it empty (anything else in it stays)."""
    inside = [s["path"] for s in songs(home, folders) if s["dir"] == path and not s["top"]]
    for p in inside:
        os.remove(p)
    try:
        if inside:
            os.rmdir(path)
    except OSError:
        pass  # something else is in it
    return bool(inside)


def rename_folder(home: str, folders: list, path: str, name: str):
    """Renames a folder of songs where it is; its new path (None: not one, a bad name, or the name is taken)."""
    name = name.strip()
    if not name or name.startswith(".") or "/" in name or "\\" in name:
        return None
    if not any(s["dir"] == path and not s["top"] for s in songs(home, folders)):
        return None
    new = os.path.join(os.path.dirname(path), name)
    if os.path.exists(new):
        return None
    os.rename(path, new)
    return new
