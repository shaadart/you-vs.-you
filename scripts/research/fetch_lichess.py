"""Research import: a Lichess user's N most recent games up to a fixed date (reproducible).

Same request as `pco import lichess` (standard perf types, clocks, PGN in JSON) plus an
`until` cutoff, so a cohort can be rebuilt later with the same games. One request at a
time; UrllibHttp backs off on 429.
Usage: uv run python scripts/research/fetch_lichess.py --home DIR USER [--max 1000]
       [--until 2026-10-23] [--player NAME]
"""

import argparse
import urllib.parse
from datetime import UTC, datetime

from pco.config import load_settings
from pco.importers.http import UrllibHttp
from pco.importers.pipeline import import_records
from pco.importers.sources import _LICHESS_PERFS, LICHESS_API, RawRecord
from pco.storage.db import connect


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("user")
    ap.add_argument("--home", required=True)
    ap.add_argument("--max", type=int, default=1000)
    ap.add_argument("--until", default="2026-12-01", help="UTC date; games before it")
    ap.add_argument("--player")
    args = ap.parse_args()
    until_ms = int(datetime.fromisoformat(args.until).replace(tzinfo=UTC).timestamp() * 1000)
    params = {
        "clocks": "true",
        "pgnInJson": "true",
        "opening": "false",
        "perfType": _LICHESS_PERFS,
        "until": str(until_ms),
        "max": str(args.max),
    }
    url = f"{LICHESS_API}/api/games/user/{urllib.parse.quote(args.user)}?" + urllib.parse.urlencode(
        params
    )

    def records():
        lines = UrllibHttp().get_lines(url, {"Accept": "application/x-ndjson"})
        for n, line in enumerate(lines, start=1):
            yield RawRecord("lichess-ndjson", line)
            if n >= args.max:
                lines.close()
                break

    conn = connect(load_settings(args.home).db_path)
    report = import_records(
        conn,
        "lichess",
        args.user,
        records(),
        username=args.user,
        player=args.player or args.user,
        complete=False,
    )
    print(args.user, report.counts())


if __name__ == "__main__":
    main()
