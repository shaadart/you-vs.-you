"""Synthetic, consent-free game histories for benchmarks and clean-install checks.

Every game is sampled from the Maia-3 prior for fictional players, so a fixture of any size
holds no real person's games. The moves look human (Maia), but the "player" has no personal
style: use these for cost, latency and pipeline checks, never for fidelity claims.

Usage: uv run python scripts/synth_games.py --games 600 --out DIR/synth600.pgn [--seed 1]
       [--home DIR] [--player synth_you]
"""

from __future__ import annotations

import argparse
import random
from datetime import UTC, datetime, timedelta
from pathlib import Path

import chess
import chess.pgn

from pco.assets import MAIA3_5M, ensure_asset
from pco.config import load_settings
from pco.priors.base import PriorRequest
from pco.priors.maia3 import Maia3Prior

MAX_PLIES = 160  # longer games are declared drawn; keeps generation bounded
OPPONENTS = ("synth_ann", "synth_bo", "synth_cy", "synth_dee", "synth_eli")
NEWEST = datetime(2026, 11, 30, 20, 0, tzinfo=UTC)


def play(
    prior: Maia3Prior, n: int, rng: random.Random
) -> tuple[list[chess.Board], list[tuple[int, int]]]:
    """Play n games at once, batching one prior call per ply across every live game."""
    elos = [(rng.randint(1350, 1650), rng.randint(1350, 1650)) for _ in range(n)]
    boards = [chess.Board() for _ in range(n)]
    for _ in range(MAX_PLIES):
        live = [i for i, b in enumerate(boards) if not b.is_game_over(claim_draw=True)]
        if not live:
            break
        reqs = []
        for i in live:
            w, b = elos[i]
            me, them = (w, b) if boards[i].turn == chess.WHITE else (b, w)
            reqs.append(PriorRequest(board=boards[i], self_elo=me, oppo_elo=them))
        for i, dist in zip(live, prior.predict(reqs), strict=True):
            boards[i].push_uci(dist.sample(rng))
    return boards, elos


def to_pgn(i: int, board: chess.Board, elos: tuple[int, int], player: str) -> str:
    outcome = board.outcome(claim_draw=True)
    result = outcome.result() if outcome else "1/2-1/2"
    opponent = OPPONENTS[i % len(OPPONENTS)]
    white, black = (player, opponent) if i % 2 == 0 else (opponent, player)
    when = NEWEST - timedelta(hours=6 * i)
    game = chess.pgn.Game.from_board(board)
    game.headers.update(
        Event="Rated blitz game",
        Site="Synthetic",
        Date=when.strftime("%Y.%m.%d"),
        UTCDate=when.strftime("%Y.%m.%d"),
        UTCTime=when.strftime("%H:%M:%S"),
        White=white,
        Black=black,
        Result=result,
        WhiteElo=str(elos[0]),
        BlackElo=str(elos[1]),
        TimeControl="300+0",
        Termination="Normal" if outcome else "Synthetic move cap",
    )
    return str(game)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--games", type=int, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--home", type=Path, help="data directory holding the model")
    ap.add_argument("--player", default="synth_you")
    args = ap.parse_args()
    settings = load_settings(args.home)
    prior = Maia3Prior(ensure_asset(settings, MAIA3_5M, offline=True))
    rng = random.Random(args.seed)
    boards, elos = play(prior, args.games, rng)
    text = "\n\n".join(
        to_pgn(i, b, e, args.player) for i, (b, e) in enumerate(zip(boards, elos, strict=True))
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(text + "\n")
    plies = sum(len(b.move_stack) for b in boards)
    print(f"{args.games} games, {plies} plies -> {args.out}")


if __name__ == "__main__":
    main()
