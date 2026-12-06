"""Export a built Twin for the browser spike, plus a stage-by-stage native trace (phase 2).

Writes two files into --out:
- `port_profile.json`: exactly what the live Twin uses (the version's book and rating, the
  weights, the analysis config). The browser port loads this instead of the profile file.
- `trace.json`: for each phase 0 reference position, the prior, the live candidate set, the
  engine searches and the final distribution, computed cache-free like the reference.
  A port that disagrees with `reference400.json` can then be checked stage by stage.
- with `--game`, `game_trace.json`: the same for every unforced position of that game,
  played from the start so each board carries its move history.

Usage: uv run python scripts/phase2_trace.py --home HOME_WITH_A_TWIN --out DIR
"""

from __future__ import annotations

import argparse
import json
import math
import random
from dataclasses import asdict
from pathlib import Path

import chess
from phase0_reference import POSITIONS

from pco.config import load_settings
from pco.decisions.analysis import analyze_engine, prior_candidates, prior_distributions
from pco.personal.opponent import PersonalOpponent
from pco.play.boot import open_app
from pco.priors.base import PriorRequest


def trace_board(opp: PersonalOpponent, board: chess.Board) -> dict:
    """Each native stage for `board` (its move stack included), cache-free."""
    elo = opp.profile.elo
    dist = prior_distributions(opp.prior, None, [PriorRequest(board, elo, elo)])[0]
    cands = prior_candidates(dist, opp.config)
    entry = {"fen": board.fen(), "epd": board.epd(), "prior": dist.logprobs}
    entry["candidates"] = cands
    if board.legal_moves.count() > 1:
        live_set, engine = analyze_engine(opp.evaluator, None, board.fen(), cands, opp.config)
        entry["live"] = list(live_set)
        entry["best"] = asdict(engine.best)
        entry["evals"] = {u: asdict(e) for u, e in engine.evals.items()}
    final = opp.distribution(board)
    entry["final"] = final
    entry["probs"] = {u: round(math.exp(v), 6) for u, v in final.items()}
    return entry


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--home", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--game", help="UCI moves from the start; also writes game_trace.json")
    args = ap.parse_args()
    app, close = open_app(load_settings(args.home), check_updates=False)
    try:
        tw = app.twin
        live = tw.opponent("current", None, random.Random(0))
        # Cache-free, like the reference: a port starts without an analysis cache.
        opp = PersonalOpponent(live.profile, tw.prior, tw.evaluator, None, None, random.Random(0))
        p = opp.profile
        port = {
            "player": p.player,
            "prior_model": p.prior_model,
            "engine_id": tw.evaluator.engine_id,
            "elo": p.elo,
            "elo_offset": p.elo_offset,
            "feature_groups": list(p.feature_groups),
            "weights": list(p.weights),
            "analysis_config": p.analysis_config,
            "book_alpha": p.book_alpha,
            "book": {k: dict(v) for k, v in p.book.items()},
            "play_temperature": opp.temperature,
        }
        trace = {name: trace_board(opp, chess.Board(fen)) for name, fen in POSITIONS.items()}
        game = {}
        if args.game:  # positions WITH move history: the prior and recapture read it
            board = chess.Board()
            for i, uci in enumerate(args.game.split()):
                if board.legal_moves.count() > 1:
                    game[f"ply{i}"] = trace_board(opp, board) | {
                        "moves": [m.uci() for m in board.move_stack]
                    }
                board.push_uci(uci)
    finally:
        app.close()
        close()
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "port_profile.json").write_text(json.dumps(port))
    (args.out / "trace.json").write_text(json.dumps(trace, indent=1))
    if game:
        (args.out / "game_trace.json").write_text(json.dumps(game))
    print(f"wrote {args.out}/port_profile.json and trace.json ({len(trace)} positions)")


if __name__ == "__main__":
    main()
