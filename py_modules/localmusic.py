"""
Local music: the songs in the device's Music folder and in the folders added in
Music Settings, and their tags (title, artist, album), read with ffprobe.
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
            ["ffprobe", "-v", "error", "-of", "json", "-show_entries", "format=duration:format_tags:stream_tags", path],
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
    return {
        "title": found.get("title", ""),
        "artist": found.get("artist") or found.get("album_artist", ""),
        "album": found.get("album", ""),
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
        out[p] = _tags[key]
    return out
