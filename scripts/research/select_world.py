"""Choose cohort 3: 20 public Lichess players from 20 different countries (E11.2).

Pool: the top 100 finishers of every standard bullet/blitz/rapid arena that /api/tournament
lists as finished or started now. Eligible: untitled, open, no ToS flag, >= 900 standard
games, a country flag, not in an earlier cohort. Five rating bands, four players each; within
a band, sha256(id) order, skipping countries already taken. One request at a time.
Usage: uv run python scripts/research/select_world.py --out scripts/research/cohort3.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import time
import urllib.request
from pathlib import Path

from pco.importers.http import UrllibHttp

API = "https://lichess.org"
HERE = Path(__file__).parent
PERFS = ("bullet", "blitz", "rapid", "classical")
BANDS = ((0, 1200), (1200, 1500), (1500, 1800), (1800, 2100), (2100, 9999))
EXCLUDE = {"thibault", "warpentak", "lonelysheperd", "keerkeet"}
# the owner's accounts, stored as sha256(id) so the public repo does not name them
EXCLUDE_SHA = {"d23b5edc612055e1aeffde4e051293fbd6df4bb494289944ec4f91ea72029c49"}


def country(user: dict) -> str | None:
    flag = (user.get("profile") or {}).get("flag") or ""
    return None if not flag or flag.startswith("_") else flag.split("-")[0].upper()


def main_perf(user: dict) -> tuple[str, int, int]:
    perfs = user.get("perfs", {})
    games = sum(perfs.get(p, {}).get("games", 0) for p in PERFS)
    best = max(PERFS, key=lambda p: perfs.get(p, {}).get("games", 0))
    return best, perfs.get(best, {}).get("rating", 0), games


def pick(users: list[dict], taken: set[str] | None = None) -> list[dict]:
    """Four per band, distinct countries across the whole cohort, sha256(id) order."""
    taken = set() if taken is None else taken
    chosen = []
    for lo, hi in BANDS:
        band = [u for u in users if lo <= main_perf(u)[1] < hi]
        band.sort(key=lambda u: hashlib.sha256(u["id"].encode()).hexdigest())
        n = 0
        for u in band:
            if n == 4:
                break
            if country(u) not in taken:
                taken.add(country(u))
                chosen.append(u)
                n += 1
    return chosen


def eligible(u: dict, earlier: set[str]) -> bool:
    return (
        not u.get("title")
        and not u.get("disabled")
        and not u.get("tosViolation")
        and country(u) is not None
        and u["id"] not in earlier
        and hashlib.sha256(u["id"].encode()).hexdigest() not in EXCLUDE_SHA
        and main_perf(u)[2] >= 900
    )


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    http = UrllibHttp()
    earlier = set(EXCLUDE)
    for name in ("cohort.json", "cohort2.json"):
        earlier |= {row[1].lower() for row in json.loads((HERE / name).read_text())}

    listing = http.get_json(f"{API}/api/tournament")
    arenas = [
        t["id"]
        for t in listing["finished"] + listing["started"]
        if t["variant"]["key"] == "standard" and t["perf"]["key"] in ("bullet", "blitz", "rapid")
    ]
    names: list[str] = []
    for tid in arenas:
        for line in http.get_lines(f"{API}/api/tournament/{tid}/results?nb=100", {}):
            names.append(json.loads(line)["username"])
    names = list(dict.fromkeys(n.lower() for n in names))
    users = []
    for i in range(0, len(names), 300):
        req = urllib.request.Request(
            f"{API}/api/users", data=",".join(names[i : i + 300]).encode(), method="POST"
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            users += json.load(resp)
        time.sleep(1)
    pool = [u for u in users if eligible(u, earlier)]
    chosen = pick(pool)
    rows = [["world", u["username"], *main_perf(u)] for u in chosen]
    args.out.write_text(json.dumps(rows, indent=0) + "\n")
    meta = {"arenas": arenas, "pool": len(names), "eligible": len(pool)}
    args.out.with_suffix(".meta.json").write_text(json.dumps(meta, indent=1) + "\n")
    print(meta, f"chose {len(rows)} from {len({country(u) for u in chosen})} countries")
    assert len(rows) == 20 and len({country(u) for u in chosen}) == 20, "pool too small"


if __name__ == "__main__":
    # self-check of the selection rule on a toy pool
    toy = [
        {"id": f"u{i}", "profile": {"flag": c}, "perfs": {"blitz": {"games": 1000, "rating": r}}}
        for i, (c, r) in enumerate([("IN", 1000), ("IN", 1100), ("GB-ENG", 1300), ("GB", 1400)])
    ]
    got = pick(toy)
    assert len(got) == 2 and len({country(u) for u in got}) == 2  # one IN, one GB
    main()
