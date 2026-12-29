"""
Cross-Deck-Bar's own updates, from its GitHub releases. The ZIP is downloaded and checked here before Decky is given
it: Decky removes the old version before it looks at a download's checksum, so a bad one would leave no plugin at all.
"""

import errno
import functools
import hashlib
import json
import os
import socket
import ssl
import urllib.error
import urllib.request
import zipfile

LATEST = "https://api.github.com/repos/CallMeJay360/Cross-Deck-Bar/releases/latest"  # (drafts and pre-releases aren't)
NAME = "Cross-Deck-Bar"
HEADERS = {"User-Agent": NAME, "Accept": "application/vnd.github+json"}
MOST_BYTES = 50 * 1024 * 1024

OFFLINE = "you're offline"  # (selfUpdate.ts knows it by these words)
NO_NETWORK = (errno.ENETUNREACH, errno.EHOSTUNREACH, errno.ENETDOWN)

percent = 0  # of the download going on


@functools.lru_cache(maxsize=1)
def _context():
    """HTTPS that can check certificates: Decky's own Python may not know where they are, certifi (which Decky ships) does."""
    try:
        import certifi

        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def _open(url: str):
    return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20, context=_context())


def latest() -> dict:
    """The newest release: its version, notes, and its ZIP's address, size and SHA-256. Raises ValueError with why not."""
    try:
        with _open(LATEST) as r:
            release = json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise ValueError("no release has been published")
        raise ValueError(f"GitHub answered {e.code}" + (" (too many checks: try later)" if e.code in (403, 429) else ""))
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        # (no name looked up, or no way out: that's this device, not GitHub)
        why = getattr(e, "reason", e)
        if isinstance(why, socket.gaierror) or getattr(why, "errno", None) in NO_NETWORK:
            raise ValueError(OFFLINE)
        raise ValueError("GitHub couldn't be reached")
    version = str(release.get("tag_name") or "").lstrip("v")
    if not version or not all(part.isdigit() for part in version.split(".")):
        raise ValueError("the latest release has no version number")
    asset = next((a for a in release.get("assets") or [] if a.get("name") == f"{NAME}-{version}.zip"), None)
    if not asset:
        raise ValueError(f"release {version} has no {NAME}-{version}.zip")
    digest = str(asset.get("digest") or "")
    return {
        "version": version,
        "notes": str(release.get("body") or ""),
        "url": str(asset.get("browser_download_url") or ""),
        "size": int(asset.get("size") or 0),
        "sha256": digest[7:] if digest.startswith("sha256:") else "",
    }


def download(folder: str) -> dict:
    """The newest release's ZIP, saved in `folder` once it's been checked: its version, path and SHA-256."""
    global percent
    percent = 0
    release = latest()
    if not release["sha256"]:
        raise ValueError("GitHub gave no checksum for the download")
    os.makedirs(folder, exist_ok=True)
    for old in os.listdir(folder):
        os.remove(os.path.join(folder, old))
    path = os.path.join(folder, f"{NAME}-{release['version']}.zip")
    part = path + ".part"
    digest, got = hashlib.sha256(), 0
    try:
        with _open(release["url"]) as r, open(part, "wb") as f:
            while chunk := r.read(32 * 1024):
                got += len(chunk)
                if got > MOST_BYTES:
                    raise ValueError("the download is far too big")
                digest.update(chunk)
                f.write(chunk)
                percent = min(99, got * 100 // max(1, release["size"]))
    except (urllib.error.URLError, TimeoutError, OSError):
        raise ValueError("the download failed")
    if digest.hexdigest() != release["sha256"]:
        os.remove(part)
        raise ValueError("the download didn't match its checksum")
    try:
        with zipfile.ZipFile(part) as z:
            if z.testzip() or f"{NAME}/plugin.json" not in z.namelist():
                raise ValueError("the download isn't a Cross-Deck-Bar ZIP")
    except zipfile.BadZipFile:
        raise ValueError("the download isn't a Cross-Deck-Bar ZIP")
    os.replace(part, path)
    percent = 100
    return {"version": release["version"], "path": path, "sha256": release["sha256"]}
