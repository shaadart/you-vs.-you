"""Guess-the-move positions for each legend bot (the app's first-run lesson).

For every legend built by `scripts/legends.py`, pick decisive middlegame moments from the
legend's own games and record the legend's move plus the bot's prediction there. The
prediction is computed WITHOUT the opening book: the book holds these very games, so it
would simply repeat the answer. The bot was fit on these decisions (in-sample), which the
app says plainly ("his bot") and never presents as a held-out test.

    uv run python scripts/legend_bank.py [--home .pco/legends/home-full] [--per 60]

Writes src/pco/play/static/app/legends/<slug>.bank.json.
"""

from __future__ import annotations

import argparse
import json
import math
import random
from dataclasses import replace
from pathlib import Path

import chess
import chess.pgn
from legends import LEGENDS  # scripts/legends.py

from pco.config import load_settings
from pco.personal.opponent import PersonalOpponent
from pco.play.boot import open_app

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/pco/play/static/app/legends"
SLUGS = ("morphy", "capablanca", "tal")
VALUE = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9}


def interesting(board: chess.Board, played: chess.Move, ply: int) -> bool:
    """Middlegame, a real choice, not a forced or obvious recapture."""
    if ply < 16 or board.is_check() or board.legal_moves.count() < 12:
        return False
    material = sum(VALUE.get(p.piece_type, 0) for p in board.piece_map().values())
    if material < 30:  # leave the endgames: too technical for a first lesson
        return False
    if board.move_stack:
        last = board.peek()
        if board.is_capture(played) and played.to_square == last.to_square:
            return False  # recapture
    return True


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--home", type=Path, default=ROOT / ".pco/legends/home-full")
    ap.add_argument("--per", type=int, default=60, help="positions per legend")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--only", nargs="*", default=list(SLUGS))
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    rng = random.Random(a.seed)
    settings = load_settings(a.home)
    for slug in a.only:
        app, close = open_app(settings, player=slug, check_updates=False)
        try:
            tw = app.twin
            live = tw.opponent("current", None, random.Random(0))
            bot = PersonalOpponent(
                replace(live.profile, book={}), tw.prior, tw.evaluator, None, None, random.Random(0)
            )
            name = LEGENDS[slug][1]
            won = []
            with (a.home.parent / "pgn-full" / f"{slug}.pgn").open(encoding="utf-8") as f:
                while (g := chess.pgn.read_game(f)) is not None:
                    h = g.headers
                    color = "white" if h["White"] == name else "black"
                    if h["Result"] == ("1-0" if color == "white" else "0-1"):
                        won.append(
                            {
                                "white": h["White"],
                                "black": h["Black"],
                                "result": h["Result"],
                                "played_at": h.get("Date", "").replace(".", "-"),
                                "event": h.get("Event", "").strip(" ?"),
                                "start_fen": g.board().fen(),
                                "moves_uci": " ".join(m.uci() for m in g.mainline_moves()),
                                "color": color,
                            }
                        )
            rng.shuffle(won)
            bank = []
            for r in won:
                if len(bank) >= a.per:
                    break
                color = chess.WHITE if r["color"] == "white" else chess.BLACK
                board = chess.Board(r["start_fen"])
                moves = r["moves_uci"].split()
                options = []
                for ply, uci in enumerate(moves):
                    mv = chess.Move.from_uci(uci)
                    if board.turn == color and interesting(board, mv, ply):
                        options.append(ply)
                    board.push(mv)
                if not options:
                    continue
                ply = rng.choice(options)
                board = chess.Board(r["start_fen"])
                for uci in moves[:ply]:
                    board.push_uci(uci)
                logprobs, _ = bot.analyze(board)
                ranked = sorted(logprobs, key=logprobs.__getitem__, reverse=True)
                top = [
                    {
                        "uci": u,
                        "san": board.san(chess.Move.from_uci(u)),
                        "p": round(math.exp(logprobs[u]), 4),
                    }
                    for u in ranked[:4]
                ]
                played = moves[ply]
                if top[0]["p"] > 0.9 and top[0]["uci"] == played:
                    continue  # only one sensible move: not a question worth asking
                opp = r["black"] if color == chess.WHITE else r["white"]
                bank.append(
                    {
                        "fen": board.fen(),
                        "last": moves[ply - 1] if ply else None,
                        "move": played,
                        "san": board.san(chess.Move.from_uci(played)),
                        "p": round(math.exp(logprobs.get(played, -30)), 4),
                        "bot": top,
                        "ply": ply,
                        "color": r["color"],
                        "opponent": opp,
                        "event": r["event"],
                        "year": (r["played_at"] or "")[:4],
                        "result": r["result"],
                        "next": moves[ply + 1 : ply + 7],
                        # the page has no move generator of its own on the desktop
                        "legal": [[m.uci(), board.san(m)] for m in board.legal_moves],
                    }
                )
            (OUT / f"{slug}.bank.json").write_text(json.dumps(bank, separators=(",", ":")))
            hit = sum(b["bot"][0]["uci"] == b["move"] for b in bank)
            print(f"{slug}: {len(bank)} positions; bot top-1 matches the legend in {hit}")
        finally:
            close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
