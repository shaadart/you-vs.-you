"""Training-data audit: how many games and decisions fall into each suspected flaw class.

Counts only; whether a class should be filtered is measured separately (bench.py
filter variants, scored on the unfiltered test block).
Usage: uv run python scripts/research/audit.py --home DIR PLAYER [PLAYER...]
"""

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from bench import by_game, game_meta  # noqa: E402

from pco.config import load_settings  # noqa: E402
from pco.decisions.episodes import player_episodes  # noqa: E402
from pco.storage.db import connect  # noqa: E402


def audit(conn, player: str) -> dict:
    episodes = list(player_episodes(conn, player))
    games = by_game(episodes)
    meta = game_meta(conn, list(games))
    linked = conn.execute(
        "SELECT count(*) FROM player_games pg JOIN players p ON p.id = pg.player_id WHERE p.name = ?",
        (player,),
    ).fetchone()[0]
    both = conn.execute(
        "SELECT count(*) FROM games g JOIN accounts a1 ON a1.platform = g.platform"
        " AND a1.username_lower = lower(g.white) JOIN accounts a2 ON a2.platform = g.platform"
        " AND a2.username_lower = lower(g.black) JOIN players p ON p.id = a1.player_id"
        " AND p.id = a2.player_id WHERE p.name = ?",
        (player,),
    ).fetchone()[0]
    g, d = Counter(), Counter()
    for gid, eps in games.items():
        m = meta[gid]
        e0 = eps[0]
        flags = {
            "computer_opponent": m.get("computer", False),
            "from_position": m["from_position"],
            "correspondence": m["time_class"] == "correspondence",
            "unrated": m["rated"] == 0,
            "short_game_lt_20_plies": m["plies"] < 20,
            "status_noStart_aborted_timeout": m.get("status") in ("noStart", "aborted", "timeout"),
            "berserk_self": (m.get("berserk") or {}).get(e0.color, False),
            "date_only": e0.played_at is not None and "T" not in e0.played_at,
            "self_elo_not_from_game": e0.self_elo_source != "game",
            "no_clocks": e0.clock_self_s is None and e0.time_class != "correspondence",
        }
        for k, v in flags.items():
            if v:
                g[k] += 1
                d[k] += len(eps)
        for e in eps:
            if e.clock_self_s is not None and e.clock_self_s < 3:
                d["decision_clock_lt_3s"] += 1
            if e.clock_self_s is not None and e.tc_base_s and e.clock_self_s / e.tc_base_s < 0.05:
                d["decision_clock_lt_5pct"] += 1
    return {
        "player": player,
        "linked_games": linked,
        "games_with_decisions": len(games),
        "decisions": len(episodes),
        "both_colors_linked": both,
        "games": dict(g),
        "decisions_by_class": dict(d),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("players", nargs="+")
    ap.add_argument("--home", required=True)
    ap.add_argument("--out")
    args = ap.parse_args()
    conn = connect(load_settings(args.home).db_path)
    rows = [audit(conn, p) for p in args.players]
    for r in rows:
        print(json.dumps(r))
    if args.out:
        Path(args.out).write_text(json.dumps(rows, indent=1))


if __name__ == "__main__":
    main()
