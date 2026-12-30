# When a friend unlocked each of a game's achievements, as their public page on steamcommunity.com says it: Steam's client
# has which they have, but not when. No sign-in, so only public profiles give it.
import json
import re
import ssl
import urllib.request

HEADERS = {"User-Agent": "Cross-Deck-Bar"}
PAGE_DATA = re.compile(r'<script[^>]*id="valve-ssr-data"[^>]*>(.*?)</script>', re.S)


def _context():
    try:
        import certifi

        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def _definitions(node, out: dict):
    """Every achievement the page's schema lists: its number there, and its API name."""
    if isinstance(node, dict):
        if "api_name" in node and "internal_key" in node:
            out[str(node["internal_key"])] = node["api_name"]
        for v in node.values():
            _definitions(v, out)
    elif isinstance(node, list):
        for v in node:
            _definitions(v, out)


def parse(page: str) -> dict:
    """{"unlocked": {API name: unix time}}; {} if the page shows nothing of theirs (private). Raises if it can't be told."""
    found = PAGE_DATA.search(page)
    theirs, names = None, {}
    if found:
        queries = json.loads(json.loads(found.group(1))["renderContext"]["queryData"])["queries"]
        for q in queries:
            key, data = q.get("queryKey") or [], (q.get("state") or {}).get("data")
            if len(key) > 2 and key[0] == "achievements" and data:
                if key[2] == "user_achievements":
                    theirs = data.get("achievements")
                elif str(key[2]).startswith("schema"):
                    _definitions(data, names)
    if theirs is None or not names:
        if "profile_private_info" in page:
            return {}
        raise ValueError("achievements page not as expected")
    rows = theirs.values() if isinstance(theirs, dict) else theirs
    return {
        "unlocked": {
            names[str(a["internal_key"])]: int(a.get("unlock_time") or 0)
            for a in rows
            if a.get("unlocked") and str(a.get("internal_key")) in names
        }
    }


def unlocked(steamid: str, appid: int) -> dict:
    if not str(steamid).isdigit():
        return {}
    url = f"https://steamcommunity.com/profiles/{steamid}/achievements/{int(appid)}?l=english"
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20, context=_context()) as r:
        return parse(r.read().decode("utf-8", "replace"))
