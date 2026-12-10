"""Private practice positions and blind comparisons for a built Twin."""

from __future__ import annotations

import secrets
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import zip_longest

import chess

from pco.analysis.stockfish import EngineError, UnsupportedPosition
from pco.decisions.analysis import cached_search
from pco.evaluation.predictors import position_key
from pco.play.opponent import PriorOpponent
from pco.play.session import SessionError

SIZE = 5
SEARCH_NODES = 5_000
REPEATED_LOSS = 100  # a pawn in the engine's evaluation


@dataclass
class Position:
    board: chess.Board
    played: str
    move: chess.Move
    count: int
    game_id: int
    loss: int | None = None
    better: str | None = None
    missed_capture: str | None = None
    choices: tuple[str, str] | None = None

    def view(self) -> dict:
        board = self.board
        return {
            "fen": board.fen(),
            "color": "white" if board.turn else "black",
            "played": self.played,
            "legal": {m.uci(): board.san(m) for m in board.legal_moves},
            **({"choices": self.choices} if self.choices else {}),
        }


def recent_positions(twin) -> list[Position]:
    games = twin.recent_games()
    if not games:
        return []
    cutoff = None
    for game in reversed(games):
        try:
            cutoff = (date.fromisoformat(game.played_at[:10]) - timedelta(days=6)).isoformat()
            break
        except (TypeError, ValueError, OverflowError):
            continue
    if cutoff is None:
        return []
    by_game = []
    for game in reversed(games[-12:]):
        if game.played_at < cutoff:
            break
        board = chess.Board(game.start_fen)
        candidates = []
        for ply, uci in enumerate(game.moves[:80]):
            move = chess.Move.from_uci(uci)
            if ply >= 6 and board.turn == game.white and board.legal_moves.count() > 1:
                key = position_key(board)
                count = twin.profile.book.get(key, {}).get(uci, 0)
                candidates.append(
                    (key, Position(board.copy(), game.played_at[:10], move, count, game.id))
                )
            board.push(move)
        by_game.append(candidates[:: max(1, len(candidates) // SIZE)])
    positions: dict[str, Position] = {}
    for batch in zip_longest(*by_game):
        for item in batch:
            if item:
                key, position = item
                positions.setdefault(key, position)
        if len(positions) >= 40:
            break
    return list(positions.values())[:40]


def score_drill(twin, positions: list[Position]) -> dict[str, int]:
    patterns: dict[str, set[int]] = defaultdict(set)
    for p in positions:
        fen, played = p.board.fen(), p.move.uci()
        try:
            best = cached_search(twin.evaluator, twin.cache, fen, SEARCH_NODES, ())[0]
            if played == best.uci:
                continue
            scored = cached_search(
                twin.evaluator, twin.cache, fen, SEARCH_NODES, (played, best.uci)
            )
        except (UnsupportedPosition, EngineError):
            continue
        scores = {m.uci: m.cp for m in scored}
        if best.uci not in scores or played not in scores:
            continue
        p.loss = scores[best.uci] - scores[played]
        if p.loss < REPEATED_LOSS:
            continue
        better = chess.Move.from_uci(best.uci)
        p.better = p.board.san(better)
        victim = p.board.piece_at(better.to_square)
        if victim and p.board.is_capture(better):
            p.missed_capture = chess.piece_name(victim.piece_type)
            patterns[p.missed_capture].add(p.game_id)
    counts = {piece: len(games) for piece, games in patterns.items()}
    positions.sort(
        key=lambda p: (
            bool(p.better and p.count >= 2),
            counts.get(p.missed_capture, 0),
            p.loss or 0,
        ),
        reverse=True,
    )
    return counts


@dataclass
class Attempt:
    mode: str
    opponent: object
    positions: list[Position]
    patterns: dict[str, int]
    twin_side: int | None = None


class Practice:
    """Owned by the app's serialized inference thread. A phone uses the same paired API."""

    def __init__(self):
        self.attempts: dict[str, Attempt] = {}

    def start(self, twin, mode: str, rng) -> dict:
        if mode not in ("drill", "blind"):
            raise SessionError("Choose a drill or a blind comparison.")
        if not twin.has_twin:
            raise SessionError("Build your Twin first.")
        positions = recent_positions(twin)
        if not positions:
            raise SessionError("Import a recent game with a few moves to practise.")
        opponent = twin.opponent("current", None, rng)
        side = None
        patterns = {}
        if mode == "blind":
            side = rng.randrange(2)
            generic = PriorOpponent(
                twin.prior, opponent.profile.elo, temperature=opponent.temperature, rng=rng
            )
            positions = rng.sample(positions, min(SIZE, len(positions)))
            for p in positions:
                yours = p.board.san(chess.Move.from_uci(opponent.choose_move(p.board).uci))
                other = p.board.san(chess.Move.from_uci(generic.choose_move(p.board).uci))
                p.choices = (yours, other) if side == 0 else (other, yours)
        else:
            patterns = score_drill(twin, positions)
            positions = positions[:SIZE]
        token = secrets.token_urlsafe(16)
        self.attempts[token] = Attempt(mode, opponent, positions, patterns, side)
        if len(self.attempts) > 8:
            del self.attempts[next(iter(self.attempts))]
        return {"id": token, "positions": [p.view() for p in positions]}

    def answer(self, body: dict) -> dict:
        attempt = self.attempts.get(str(body.get("id", "")))
        if attempt is None:
            raise SessionError("This attempt has expired. Start another.")
        if attempt.mode == "blind":
            if body.get("choice") not in (0, 1):
                raise SessionError("Choose A or B.")
            if all(p.choices[0] == p.choices[1] for p in attempt.positions):
                return {"inconclusive": True}
            return {"twin": attempt.twin_side}
        index = body.get("index")
        if type(index) is not int or not 0 <= index < len(attempt.positions):
            raise SessionError("Choose a position in this drill.")
        position = attempt.positions[index]
        board = position.board.copy()
        move = chess.Move.from_uci(str(body.get("uci", "")))
        if move not in board.legal_moves:
            raise SessionError("Choose a legal move.")
        result = {
            "original": board.san(position.move),
            "played": board.san(move),
            "repeated": position.count if position.better and position.count >= 2 else 0,
            "loss": round(position.loss / 100, 1) if position.better else None,
            "better": position.better,
            "missed_capture": position.missed_capture,
            "pattern_games": attempt.patterns.get(position.missed_capture, 0),
            "reply": None,
        }
        board.push(move)
        if not board.is_game_over():
            reply = chess.Move.from_uci(attempt.opponent.choose_move(board).uci)
            result["reply"] = board.san(reply)
            board.push(reply)
        return {**result, "fen": board.fen(), "last": board.peek().uci()}
