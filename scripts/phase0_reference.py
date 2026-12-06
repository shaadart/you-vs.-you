"""Reference move distributions of a built Twin on fixed positions (launch plan phase 0).

A future phone or hosted build must reproduce these numbers for the same profile before any
claim that it plays the same Twin. Boards are built from FEN alone (no move history), so a
port must feed the prior the same history-free input.

Usage: uv run python scripts/phase0_reference.py --home HOME_WITH_A_TWIN --out REF.json
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import chess

from pco.config import load_settings
from pco.play.boot import open_app

POSITIONS = {
    "start": chess.STARTING_FEN,
    "black_after_e4": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    "castling_italian": "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
    "en_passant_exd6": "rnbqkb1r/ppp1pppp/5n2/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3",
    "promotion_a8": "8/P7/8/8/8/8/k6K/8 w - - 0 1",
}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--home", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    app, close = open_app(load_settings(args.home), check_updates=False)
    try:
        twin = app.twin.opponent("current", None, app.rng)
        out = {"player": app.twin.player, "profile": twin.label, "positions": {}}
        for name, fen in POSITIONS.items():
            logprobs = twin.distribution(chess.Board(fen))
            ranked = sorted(logprobs.items(), key=lambda kv: -kv[1])
            out["positions"][name] = {
                "fen": fen,
                "probs": {u: round(math.exp(lp), 6) for u, lp in ranked},
            }
    finally:
        app.close()
        close()
    args.out.write_text(json.dumps(out, indent=1))
    for name, pos in out["positions"].items():
        print(name, list(pos["probs"].items())[:3])


if __name__ == "__main__":
    main()
