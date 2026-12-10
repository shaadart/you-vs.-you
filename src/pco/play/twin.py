"""The Twin: what the interface knows about "you".

Versions, the portrait (observations), in-game whispers and post-game reflections, all
computed from the player's own games and trained profile. This module returns facts;
wording and pacing belong to the page (docs/DESIGN.md, "Twin").

Versions other than "current" are deliberate approximations: that period's openings (a
book from its own games) and strength (its median rating), played with the current
learned style (residual weights). The page's machine voice says so ("OPENINGS + STRENGTH
· 2024 · STYLE · 2026"); nothing claims a separately trained model.
"""

from __future__ import annotations

import hashlib
import math
import statistics
import threading
import time
from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, replace
from datetime import date, timedelta
from typing import Any

import chess
import numpy as np

from pco.analysis.stockfish import EngineError, UnsupportedPosition
from pco.decisions.analysis import cached_search
from pco.decisions.features import clip_cp, phase
from pco.evaluation.predictors import position_key
from pco.personal.opponent import PersonalOpponent
from pco.personal.profile import PersonalProfile
from pco.presets import DEFAULT_RECENT_GAMES

MIN_VERSION_GAMES = 150  # fewer games give a thin book and a noisy rating
TEMPOS = ("bullet", "blitz", "rapid", "classical")
RECENT_DAYS = 365  # time-control versions are you at that tempo over the past year
BOOK_PLIES = 40  # later positions almost never recur: not worth a version book
OBSERVATION_Z = 4.0  # covariances are optimistic (moves within a game correlate)
UNUSUAL_LIKENESS = 0.05  # whisper "That was unusual." below this P(move) / P(top)
FAMILIAR_SEEN = 3  # whisper "That position looks familiar." from this many visits
FAMILIAR_FROM_PLY = 16  # ...but not in the opening, where every position is familiar
MAX_WHISPERS = 3  # per game
GLIMPSE_PLIES = (6, 24)  # the home glimpse: positions from your recent games, moves 4-12...
GLIMPSE_SEEN = 8  # ...in positions you faced at least this often
WHISPER_GAP = 8  # plies between remarks

PIECES = ("pawn", "knight", "bishop", "rook", "queen", "king")
# weight -> (sentence when you do MORE of it than the human model predicts, when LESS).
# Piece weights are one-hot (only differences between pieces are identified), so they are
# read as contrasts against the average piece.
PHRASES = {
    "castle": ("You castle early.", "You often delay castling."),
    "capture": ("You take material when others wait.", "You often leave a capture for later."),
    "recapture": ("You recapture almost by reflex.", "You don't always recapture straight away."),
    "check": ("You reach for checks.", "You rarely give check just because you can."),
    "advance": ("You play forward.", "You step back to regroup more than most."),
    "engine_best": (
        "You find the precise move more often than most.",
        "You often prefer a natural move to the most precise one.",
    ),
    "wp_loss": ("You play costly moves more often than most.", "You avoid costly moves."),
    "wp_loss_low_clock": (
        "Under time pressure, you let more slip.",
        "Under time pressure, you become more careful.",
    ),
    "cp_loss_endgame": ("In endgames, you take chances.", "In endgames, you become exact."),
    "cp_loss_opening": ("In the opening, you take liberties.", "In the opening, you are exact."),
    "piece_pawn": (
        "You push pawns where others move pieces.",
        "Your pieces lead; your pawns wait.",
    ),
    "piece_knight": ("Knights are where your hands go first.", "Your knights move less than most."),
    "piece_bishop": ("You lean on your bishops.", "Your bishops often wait."),
    "piece_rook": ("Your rooks join early.", "Your rooks wait for open files."),
    "piece_queen": ("Your queen is busy.", "Your queen tends to stay back."),
    "piece_king": ("Your king is unusually active.", "Your king rarely moves unless it must."),
}


# Your chess, unwrapped: a name for each measured difference (PHRASES' sign order), so the
# player can pin three or four to their page. Every trait below is computed, never guessed.
TITLES = {
    "castle": ("Early castler", "Late castler"),
    "capture": ("Taker", "Patient with captures"),
    "recapture": ("Reflex recapturer", "Cool recapturer"),
    "check": ("Check hunter", "Quiet attacker"),
    "advance": ("Forward player", "Regrouper"),
    "engine_best": ("Precise", "Natural mover"),
    "wp_loss": ("Risk taker", "Careful"),
    "wp_loss_low_clock": ("Clock gambler", "Ice under the clock"),
    "cp_loss_endgame": ("Endgame gambler", "Endgame technician"),
    "cp_loss_opening": ("Free in the opening", "Booked up"),
    "piece_pawn": ("Pawn pusher", "Pieces first"),
    "piece_knight": ("Knight rider", "Knights at home"),
    "piece_bishop": ("Bishop believer", "Bishops in reserve"),
    "piece_rook": ("Early rooks", "Rooks wait"),
    "piece_queen": ("Busy queen", "Queen in reserve"),
    "piece_king": ("Walking king", "King stays home"),
}
DEFENCES = {  # your usual answer to 1.e4, as Black
    "c5": "Sicilian at heart",
    "e5": "Classical answer",
    "e6": "French soul",
    "c6": "Caro-Kann rock",
    "g6": "Fianchetto soul",
    "d6": "Pirc and patience",
    "d5": "Scandinavian",
    "Nf6": "Alekhine's knight",
}
DEFENCES_D4 = {  # your usual answer to 1.d4, as Black
    "d5": "Classical against d4",
    "Nf6": "Indian fighter",
    "g6": "Modern against d4",
    "f5": "Dutch daring",
    "c5": "Benoni spark",
    "e6": "Patient against d4",
}
TEMPO_TRAITS = {
    "bullet": ("Bullet instinct", "You play before the clock can blink."),
    "blitz": ("Blitz regular", "Your chess lives on a five-minute clock."),
    "rapid": ("Rapid thinker", "You like room to think before you move."),
    "classical": ("Classical mind", "You treat a game like a conversation, not a sprint."),
}


def traits(profile, games: list[GameRow], ratings: dict[str, int]) -> list[dict[str, Any]]:
    """Everything measured that makes a player who they are, strongest first:
    {"id", "title", "line" (in the human voice), "fact" (the machine's evidence)}."""
    out: list[tuple[float, dict[str, Any]]] = []
    if profile.weight_cov is not None:
        names, w, cov = (
            profile.feature_names,
            np.array(profile.weights),
            np.array(profile.weight_cov),
        )
        index = {n: i for i, n in enumerate(names)}
        pieces = [index[f"piece_{k}"] for k in PIECES if f"piece_{k}" in index]
        for name in PHRASES:
            if name not in index:
                continue
            a = np.zeros(len(names))
            if name.startswith("piece_"):
                a[pieces] = -1 / len(pieces)
            a[index[name]] += 1
            value, var = float(a @ w), float(a @ cov @ a)
            z = abs(value) / math.sqrt(var) if var > 0 else 0.0
            if z >= OBSERVATION_Z:
                side = 0 if value > 0 else 1
                out.append(
                    (
                        z,
                        {
                            "id": f"{name}:{side}",
                            "title": TITLES[name][side],
                            "line": PHRASES[name][side],
                            "fact": f"MEASURED HABIT · Z {z:.1f}",
                        },
                    )
                )
    board = chess.Board()
    first = profile.book.get(position_key(board)) or {}
    total = sum(first.values())
    if total >= 20:
        uci, n = max(first.items(), key=lambda kv: kv[1])
        san = board.san(chess.Move.from_uci(uci))
        if n / total >= 0.6:
            out.append(
                (
                    3.0,
                    {
                        "id": "loyal",
                        "title": f"1.{san} loyalist",
                        "line": f"As White you open {san}, game after game.",
                        "fact": f"{n / total:.0%} OF {total:,} GAMES AS WHITE",
                    },
                )
            )
        elif n / total < 0.4:
            out.append(
                (
                    3.0,
                    {
                        "id": "shapeshifter",
                        "title": "Shapeshifter",
                        "line": "Nobody can prepare for your first move.",
                        "fact": f"{len(first)} FIRST MOVES · NONE OVER 40%",
                    },
                )
            )
    e4_san = None
    e4_board = chess.Board()
    e4_board.push_san("e4")
    reply = profile.book.get(position_key(e4_board)) or {}
    e4_total = sum(reply.values())
    if e4_total >= 20:
        uci, n = max(reply.items(), key=lambda kv: kv[1])
        san = e4_board.san(chess.Move.from_uci(uci))
        if san in DEFENCES and n / e4_total >= 0.4:
            e4_san = san
            out.append(
                (
                    2.5,
                    {
                        "id": f"defence:{san}",
                        "title": DEFENCES[san],
                        "line": f"Against 1.e4 you answer {san}.",
                        "fact": f"{n / e4_total:.0%} OF {e4_total:,} TIMES",
                    },
                )
            )
    d4_board = chess.Board()
    d4_board.push_san("d4")
    d4_reply = profile.book.get(position_key(d4_board)) or {}
    d4_total = sum(d4_reply.values())
    if d4_total >= 20:
        uci, n = max(d4_reply.items(), key=lambda kv: kv[1])
        san = d4_board.san(chess.Move.from_uci(uci))
        if san in DEFENCES_D4 and n / d4_total >= 0.4:
            if san == "g6" and e4_san == "g6":
                # Same fianchetto against both main openings: upgrade the existing trait
                out = [
                    (
                        s,
                        {
                            "id": "defence:g6",
                            "title": "Fianchetto soul",
                            "line": "Against 1.e4 and 1.d4 alike, you reach for g6.",
                            "fact": (
                                f"{n / d4_total:.0%} VS 1.d4 · "
                                f"{max(reply.values()) / e4_total:.0%} VS 1.e4"
                            ),
                        },
                    )
                    if t["id"] == "defence:g6"
                    else (s, t)
                    for s, t in out
                ]
            else:
                out.append(
                    (
                        2.3,
                        {
                            "id": f"d4:{san}",
                            "title": DEFENCES_D4[san],
                            "line": f"Against 1.d4 you answer {san}.",
                            "fact": f"{n / d4_total:.0%} OF {d4_total:,} TIMES",
                        },
                    )
                )
    fast, slow = (
        ratings.get("tempo-bullet") or ratings.get("tempo-blitz"),
        ratings.get("tempo-classical") or ratings.get("tempo-rapid"),
    )
    if fast and slow and slow - fast >= 200:
        out.append(
            (
                2.0,
                {
                    "id": "slow",
                    "title": "Slow burner",
                    "line": "Give you time and you are a different player.",
                    "fact": f"+{slow - fast} WITH MORE TIME",
                },
            )
        )
    elif fast and slow and fast - slow >= 100:
        out.append(
            (
                2.0,
                {
                    "id": "fast",
                    "title": "Fast hands",
                    "line": "You are at your best when the clock runs.",
                    "fact": f"+{fast - slow} AT FAST SPEEDS",
                },
            )
        )
    tempo_counts: dict[str, int] = {}
    for g in games:
        if g.time_class in TEMPO_TRAITS:
            tempo_counts[g.time_class] = tempo_counts.get(g.time_class, 0) + 1
    tempo_total = sum(tempo_counts.values())
    if tempo_total >= 50:
        top_tempo, top_n = max(tempo_counts.items(), key=lambda kv: kv[1])
        if top_n / tempo_total >= 0.45:
            title, line = TEMPO_TRAITS[top_tempo]
            out.append(
                (
                    1.8,
                    {
                        "id": f"tempo:{top_tempo}",
                        "title": title,
                        "line": line,
                        "fact": f"{top_n / tempo_total:.0%} OF {tempo_total:,} GAMES",
                    },
                )
            )
    lengths = [len(g.moves) for g in games if g.moves]
    if len(lengths) >= 100:
        avg_moves = sum(lengths) / len(lengths) / 2
        if avg_moves >= 38:
            out.append(
                (
                    1.7,
                    {
                        "id": "grinder",
                        "title": "Endgame fighter",
                        "line": "You make people prove every win.",
                        "fact": f"{avg_moves:.0f} MOVES ON AVERAGE",
                    },
                )
            )
        elif avg_moves <= 25:
            out.append(
                (
                    1.7,
                    {
                        "id": "sprinter",
                        "title": "Quick decider",
                        "line": "Your games are settled early.",
                        "fact": f"{avg_moves:.0f} MOVES ON AVERAGE",
                    },
                )
            )
    year_counts: dict[str, int] = {}
    for g in games:
        if g.year:
            year_counts[g.year] = year_counts.get(g.year, 0) + 1
    years = sorted(year_counts)
    if len(years) >= 3:
        peak_year, peak_n = max(year_counts.items(), key=lambda kv: kv[1])
        if peak_n >= 300:
            out.append(
                (
                    1.6,
                    {
                        "id": f"peak:{peak_year}",
                        "title": f"{peak_year} was yours",
                        "line": f"You played more chess in {peak_year} than any other year.",
                        "fact": f"{peak_n:,} GAMES IN {peak_year}",
                    },
                )
            )
    if len(games) >= 1000:
        out.append(
            (
                1.5,
                {
                    "id": "marathon",
                    "title": "Marathoner",
                    "line": "You never stopped playing.",
                    "fact": f"{len(games):,} GAMES"
                    + (f" · {years[0]}–{years[-1]}" if years else ""),
                },
            )
        )
    return [t for _, t in sorted(out, key=lambda x: -x[0])]


@dataclass(frozen=True)
class GameRow:
    id: int
    played_at: str | None
    time_class: str | None
    white: bool  # the player's color
    start_fen: str
    moves: tuple[str, ...]
    elo: int | None  # the player's rating in this game

    @property
    def year(self) -> str | None:
        return self.played_at[:4] if self.played_at else None

    def own_moves(self) -> int:
        white_first = " w " in self.start_fen
        return (len(self.moves) + (white_first == self.white)) // 2


def latest_format_ratings(games: list[GameRow]) -> dict[str, int]:
    latest: dict[str, GameRow] = {}
    for game in games:
        if game.time_class and game.played_at:
            previous = latest.get(game.time_class)
            if previous is None or (game.played_at, game.id) > (previous.played_at, previous.id):
                latest[game.time_class] = game
    ratings = {
        tempo: game.elo for tempo, game in latest.items() if game.elo and 0 < game.elo <= 4000
    }
    if not ratings:
        return {}
    return {
        "current": max(ratings.values()),
        **{f"tempo-{t}": ratings[t] for t in TEMPOS if t in ratings},
    }


def position_id(board: chess.Board) -> str:
    """A short, stable name for a position (the machine voice: "POSITION 008341")."""
    digest = hashlib.sha1(position_key(board).encode()).hexdigest()
    return f"{int(digest, 16) % 1_000_000:06d}"


def move_kind(board: chess.Board, move: chess.Move) -> tuple[str, str, str, str]:
    """A class of decision: (piece, character, phase, destination), e.g. a quiet knight move
    to f5 in the middlegame."""
    piece = board.piece_at(move.from_square)
    if board.is_castling(move):
        character = "castle"
    elif board.is_capture(move):
        character = "capture"
    elif board.gives_check(move):
        character = "check"
    else:
        character = "quiet"
    name = chess.piece_name(piece.piece_type) if piece else "?"
    return name, character, phase(board), chess.square_name(move.to_square)


def numbered(board: chess.Board, san: str) -> str:
    dots = "." if board.turn == chess.WHITE else "..."
    return f"{board.fullmove_number}{dots}{san}"


class TwinService:
    def __init__(
        self,
        player: str | None,
        profile: PersonalProfile | None,
        games_loader: Callable[[], list[GameRow]],
        prior,
        evaluator,
        cache,
    ):
        self.player, self.profile = player, profile
        self._load_games = games_loader
        self.prior, self.evaluator, self.cache = prior, evaluator, cache
        self._lock = threading.Lock()
        self._memo: dict[str, Any] = {}
        self._computing: dict[str, threading.Lock] = {}
        self._generation = 0

    # ------------------------------------------------------------- data
    def reload(self, player, profile, games_loader) -> None:
        with self._lock:
            self.player, self.profile, self._load_games = player, profile, games_loader
            self._memo.clear()
            self._computing.clear()
            self._generation += 1

    def _get(self, key: str, compute: Callable[[], Any]) -> Any:
        """Memoized derived data; concurrent callers wait for one computation, and a value
        computed for a previous player (before `reload`) is never stored."""
        with self._lock:
            if key in self._memo:
                return self._memo[key]
            gate = self._computing.setdefault(key, threading.Lock())
            generation = self._generation
        with gate:
            with self._lock:
                if key in self._memo:
                    return self._memo[key]
            value = compute()
            with self._lock:
                if generation == self._generation:
                    self._memo[key] = value
            return value

    def _snapshot(self) -> tuple[str | None, PersonalProfile | None, Callable[[], list[GameRow]]]:
        with self._lock:
            return self.player, self.profile, self._load_games

    def games(self) -> list[GameRow]:
        _, _, loader = self._snapshot()
        return self._get("games", loader)

    def current_ratings(self) -> dict[str, int]:
        return self._get("current_ratings", lambda: latest_format_ratings(self.games()))

    @property
    def has_twin(self) -> bool:
        return self._snapshot()[1] is not None

    def summary(self) -> dict[str, Any]:
        player, p, _ = self._snapshot()
        games = self.games()
        last_built = (p.data.get("last_game") or "") if p else ""
        return {
            "player": player,
            "has_twin": p is not None,
            "games": len(games),
            "decisions": sum(g.own_moves() for g in games),
            "years": sorted({g.year for g in games if g.year}),
            "built": p.created_at if p else None,
            "built_games": sum((p.data.get("games") or {}).values()) if p else 0,
            "new_games": sum(1 for g in games if p and (g.played_at or "") > last_built),
            "last_game": max((g.played_at for g in games if g.played_at), default=None),
            "rating": self.rating_for("current") if p else None,
            "versions": len(self.versions()),
            "signature": self._signature(p.book.get(position_key(chess.Board()))) if p else None,
            "style": self.style(p) if p else None,
            "traits": traits(p, games, self.current_ratings()) if p else [],
        }

    def phone_file(self) -> dict[str, Any]:
        """Your Twin for the phone, with what was measured about you (traits) for your page."""
        _, p, _ = self._snapshot()
        if p is None:
            raise ValueError("there is no Twin yet")
        ratings = self.current_ratings()
        return {
            **p.phone_twin(ratings),
            "traits": traits(p, self.games(), ratings),
        }

    def style(self, profile: PersonalProfile | None = None) -> dict[str, Any]:
        """What makes the profile read as you: your usual answers to 1.e4 and 1.d4 as Black,
        from your own book, and your latest rating at each speed."""
        p = profile or self._snapshot()[1]
        out: dict[str, Any] = {"replies": [], "speeds": {}}
        if p is None:
            return out
        for first in ("e2e4", "d2d4"):
            board = chess.Board()
            opening = board.san(chess.Move.from_uci(first))
            board.push_uci(first)
            counts = p.book.get(position_key(board))
            if counts:
                uci, n = max(counts.items(), key=lambda kv: kv[1])
                reply = board.san(chess.Move.from_uci(uci))
                out["replies"].append(
                    {
                        "after": f"1.{opening}",
                        "move": f"1...{reply}",
                        "share": n / sum(counts.values()),
                    }
                )
        for key, rating in self.current_ratings().items():
            if key.startswith("tempo-"):
                out["speeds"][key[6:]] = rating
        return out

    # ------------------------------------------------------------- versions
    def _slice(self, version: str) -> list[GameRow]:
        if version.startswith("year-"):
            return [g for g in self.games() if g.year == version[5:]]
        if version.startswith("tempo-"):  # you at that time control *now*: the past year
            since = self._recent_cutoff()
            return [
                g
                for g in self.games()
                if g.time_class == version[6:] and (g.played_at or "") >= since
            ]
        raise KeyError(version)

    def _recent_cutoff(self) -> str:
        days = {g.played_at[:10] for g in self.games() if g.played_at}
        for day in sorted(days, reverse=True):
            try:
                return (date.fromisoformat(day) - timedelta(days=RECENT_DAYS)).isoformat()
            except (ValueError, OverflowError):  # stored before importers validated dates
                continue
        return ""

    @property
    def style_year(self) -> str:
        p = self.profile
        return (p.data.get("last_game") or p.created_at)[:4]

    def versions(self) -> list[dict[str, Any]]:
        """Current You first; then years and time controls with enough games to meet."""
        if not self.has_twin:
            return []
        return self._get("versions", self._versions)

    def _versions(self) -> list[dict[str, Any]]:
        _, p, _ = self._snapshot()
        if p is None:
            return []
        style = (p.data.get("last_game") or p.created_at)[:4]
        out = [
            {
                "id": "current",
                "kind": "current",
                "label": "Current You",
                "period": style,
                "games": sum((p.data.get("games") or {}).values()),
                "rating": self.rating_for("current"),
                "signature": self._signature(p.book.get(position_key(chess.Board()))),
                "basis": f"STYLE · OPENINGS · STRENGTH · {style}",
            }
        ]
        years = Counter(g.year for g in self.games() if g.year)
        for year in sorted(years, reverse=True):
            if years[year] >= MIN_VERSION_GAMES and year != style:
                out.append(self._version_view(f"year-{year}", "year", f"You · {year}", year))
        for tempo in TEMPOS:
            vid = f"tempo-{tempo}"
            if len(self._slice(vid)) >= MIN_VERSION_GAMES:
                label = f"{tempo.capitalize()} You"
                out.append(self._version_view(vid, "tempo", label, tempo))
        return out

    def _version_view(self, vid: str, kind: str, label: str, period: str) -> dict[str, Any]:
        games = self._slice(vid)
        first_moves = Counter(
            g.moves[0] for g in games if g.white and g.moves and g.start_fen == chess.STARTING_FEN
        )
        return {
            "id": vid,
            "kind": kind,
            "label": label,
            "period": period,
            "games": len(games),
            "rating": self.rating_for(vid),
            "signature": self._signature(first_moves),
            "basis": f"OPENINGS + STRENGTH · {period.upper()}"
            + (" · PAST YEAR" if kind == "tempo" else "")
            + f" · STYLE · {self.style_year}",
        }

    def version(self, vid: str) -> dict[str, Any]:
        view = next((v for v in self.versions() if v["id"] == vid), None)
        if view is None:
            raise ValueError(f"unknown version {vid!r}")
        return view

    def book_for(self, version: str) -> dict[str, dict[str, int]]:
        if version == "current":
            return self.profile.book
        return self._get(f"book:{version}", lambda: self._book(self._slice(version)))

    @staticmethod
    def _book(games: list[GameRow]) -> dict[str, dict[str, int]]:
        book: dict[str, Counter] = {}
        for g in games:
            board = chess.Board(g.start_fen)
            me = chess.WHITE if g.white else chess.BLACK
            for uci in g.moves[:BOOK_PLIES]:
                if board.turn == me:
                    book.setdefault(position_key(board), Counter())[uci] += 1
                board.push(chess.Move.from_uci(uci))
        return {k: dict(v) for k, v in book.items()}

    def rating_for(self, version: str) -> int:
        if version == "current" or version.startswith("tempo-"):
            latest = self.current_ratings().get(version)
            if latest is not None:
                return latest
            if version == "current":
                return self.profile.elo
        ratings = [g.elo for g in self._slice(version) if g.elo]
        return int(statistics.median(ratings)) if ratings else self.profile.elo

    @staticmethod
    def _signature(first_moves) -> dict[str, Any] | None:
        """The most common first move as White: {"move": "1.e4", "uci": "e2e4", "share": 0.87}."""
        if not first_moves:
            return None
        uci, n = max(first_moves.items(), key=lambda kv: kv[1])
        san = chess.Board().san(chess.Move.from_uci(uci))
        return {"move": f"1.{san}", "uci": uci, "share": n / sum(first_moves.values())}

    def opponent(self, version: str, temperature: float | None, rng) -> PersonalOpponent:
        if not self.has_twin:
            raise ValueError("there is no Twin yet")
        self.version(version)  # validates the id
        profile = replace(self.profile, book=self.book_for(version), elo=self.rating_for(version))
        return PersonalOpponent(profile, self.prior, self.evaluator, self.cache, temperature, rng)

    # ------------------------------------------------------------- whispers
    def seen(self, board: chess.Board, version: str) -> int:
        """How often you stood in this exact position (your move) in that version's games."""
        counts = self.book_for(version).get(position_key(board))
        return sum(counts.values()) if counts else 0

    @staticmethod
    def familiarity(logprobs: dict[str, float], uci: str) -> dict[str, float]:
        ranked = sorted(logprobs, key=logprobs.__getitem__, reverse=True)
        p, top = math.exp(logprobs[uci]), math.exp(logprobs[ranked[0]])
        return {"p": p, "likeness": p / top, "rank": ranked.index(uci) + 1}

    def whisper(
        self,
        board: chess.Board,
        uci: str,
        logprobs: dict[str, float],
        version: str,
        memory: dict[str, Any],
    ) -> dict[str, Any] | None:
        """At most one quiet remark about your move `uci` in `board`; `memory` is per game."""
        ply = len(board.move_stack)
        if (
            memory.setdefault("count", 0) >= MAX_WHISPERS
            or memory.get("last_ply", -99) > ply - WHISPER_GAP  # never two remarks close together
            or board.legal_moves.count() < 2
        ):
            return None
        memory.setdefault("in_book", True)
        seen = self.seen(board, version)
        pid = position_id(board)
        fam = self.familiarity(logprobs, uci)
        out = None
        if memory["in_book"] and seen == 0 and board.fullmove_number > 1:
            memory["in_book"] = False
            out = {"kind": "new", "position": pid, "seen": 0}
        elif fam["likeness"] < UNUSUAL_LIKENESS:
            out = {"kind": "unusual", "position": pid, **fam}
        elif seen >= FAMILIAR_SEEN and ply >= FAMILIAR_FROM_PLY and not memory.get("familiar"):
            memory["familiar"] = True
            out = {"kind": "familiar", "position": pid, "seen": seen}
        if out:
            memory["count"] += 1
            memory["last_ply"] = ply
        return out

    # ------------------------------------------------------------- the home glimpse
    def glimpse_positions(self) -> list[tuple[GameRow, int, int]]:
        """Positions from your recent games that you have faced often and answered in more
        than one way: (game, ply, times seen), one per position."""
        return self._get("glimpse", self._glimpse_positions)

    def _glimpse_positions(self) -> list[tuple[GameRow, int, int]]:
        _, p, _ = self._snapshot()
        if p is None:
            return []
        book, found = p.book, {}
        for i, g in enumerate(self.recent_games()):
            if i % 20 == 0:
                time.sleep(0)
            board = chess.Board(g.start_fen)
            me = chess.WHITE if g.white else chess.BLACK
            for ply, uci in enumerate(g.moves[: GLIMPSE_PLIES[1]]):
                if board.turn == me and ply >= GLIMPSE_PLIES[0]:
                    key = position_key(board)
                    counts = book.get(key)
                    if counts and key not in found:
                        seen = sum(counts.values())
                        if seen >= GLIMPSE_SEEN and max(counts.values()) <= 0.9 * seen:
                            found[key] = (g, ply, seen)
                board.push(chess.Move.from_uci(uci))
        return list(found.values())

    def glimpse(self, rng) -> tuple[chess.Board, int] | None:
        """A random such position, with its history (the model reads recent moves)."""
        positions = self.glimpse_positions()
        if not positions:
            return None
        g, ply, seen = rng.choice(positions)
        board = chess.Board(g.start_fen)
        for uci in g.moves[:ply]:
            board.push(chess.Move.from_uci(uci))
        return board, seen

    # ------------------------------------------------------------- kinds of decision
    def kind_counts(self) -> Counter:
        """How often you made each kind of decision, over the Twin's window of recent games."""
        return self._get("kinds", self._kind_counts)

    def recent_games(self) -> list[GameRow]:
        return [g for g in self.games() if g.played_at][-DEFAULT_RECENT_GAMES:]

    def _kind_counts(self) -> Counter:
        counts: Counter = Counter()
        for i, g in enumerate(self.recent_games()):
            if i % 20 == 0:
                time.sleep(0)  # background work: let live analysis take the interpreter
            board = chess.Board(g.start_fen)
            me = chess.WHITE if g.white else chess.BLACK
            for uci in g.moves:
                move = chess.Move.from_uci(uci)
                if board.turn == me:
                    counts[move_kind(board, move)] += 1
                board.push(move)
        return counts

    def warm(self) -> None:
        """Precompute what the first screens need (versions, the home glimpse) in the
        background. Decision kinds are left to the reflection, which runs on the analysis
        thread: pure-Python work running beside live analysis slows every move (the
        interpreter lock is handed back and forth hundreds of times per forward pass)."""
        if self.has_twin:
            threading.Thread(
                target=lambda: (self.versions(), self.glimpse_positions()), daemon=True
            ).start()

    # ------------------------------------------------------------- portrait
    def observations(self, limit: int = 4) -> list[dict[str, Any]]:
        """Clear, stable differences between you and the human model the Twin starts from.

        Only weights (or piece contrasts) with |z| >= OBSERVATION_Z under the fitted
        covariance; a profile built before covariances were recorded gives none. Opening
        facts come from your own move counts."""
        _, p, _ = self._snapshot()
        if p is None:
            return []
        out = []
        if p.weight_cov is not None:
            names, w, cov = p.feature_names, np.array(p.weights), np.array(p.weight_cov)
            index = {n: i for i, n in enumerate(names)}
            pieces = [index[f"piece_{k}"] for k in PIECES]
            found = []
            for name in PHRASES:
                a = np.zeros(len(names))
                if name.startswith("piece_"):
                    a[pieces] = -1 / len(pieces)
                a[index[name]] += 1
                value, var = float(a @ w), float(a @ cov @ a)
                if var > 0 and abs(value) / math.sqrt(var) >= OBSERVATION_Z:
                    found.append((abs(value) / math.sqrt(var), name, value))
            for z, name, value in sorted(found, reverse=True)[:limit]:
                out.append(
                    {
                        "text": PHRASES[name][0 if value > 0 else 1],
                        "machine": f"{name.upper()} {value:+.2f} · Z {z:.1f}",
                    }
                )
        out.extend(self._opening_facts(p))
        return out

    def _opening_facts(self, profile: PersonalProfile | None = None) -> list[dict[str, Any]]:
        p = profile or self._snapshot()[1]
        if p is None:
            return []
        book, start = p.book, chess.Board()
        facts = []
        counts = book.get(position_key(start))
        first = self._signature(counts)
        if first and first["share"] >= 0.4:
            facts.append(
                {
                    "text": f"As White, you begin with {first['move']}"
                    f" in {first['share']:.0%} of your games.",
                    "machine": f"POSITION {position_id(start)} · SEEN {sum(counts.values())}×",
                }
            )
        after = chess.Board()
        after.push_san("e4")
        replies = book.get(position_key(after))
        if replies and sum(replies.values()) >= 20:
            uci, n = max(replies.items(), key=lambda kv: kv[1])
            share = n / sum(replies.values())
            if share >= 0.4:
                san = after.san(chess.Move.from_uci(uci))
                facts.append(
                    {
                        "text": f"Against 1.e4, you answer 1...{san} in {share:.0%} of your games.",
                        "machine": f"POSITION {position_id(after)} · SEEN {sum(replies.values())}×",
                    }
                )
        return facts

    # ------------------------------------------------------------- reflection
    @staticmethod
    def _cp(opp: PersonalOpponent, board: chess.Board, uci: str, engine) -> int | None:
        if engine is None:
            return None
        ev = engine.evals.get(uci)
        if ev is None:  # outside the live set: scored on its own, as in training
            try:
                ev = cached_search(opp.evaluator, opp.cache, board.fen(), opp.config.nodes, (uci,))[
                    0
                ]
            except (UnsupportedPosition, EngineError):
                return None
        return clip_cp(ev.cp)

    def reflection(self, session, analyses: dict[int, tuple]) -> dict[str, Any]:
        """Compare each of your decisions in `session` with what the Twin would have chosen.

        `analyses` maps ply -> (logprobs, engine) computed during the game; missing plies
        are analyzed now. Runs engine searches: call it on the inference thread."""
        opp = session.opponent
        human = session.human_color
        board = chess.Board(session.start_fen)
        positions, decisions = [board.fen()], []
        kinds = self.kind_counts()
        book = opp.profile.book  # this version's own move counts per position
        for ply, move in enumerate(list(session.board.move_stack)):
            if board.turn == human and board.legal_moves.count() > 1:
                logprobs, engine = analyses.get(ply) or opp.analyze(board)
                uci = move.uci()
                fam = self.familiarity(logprobs, uci)
                top = max(logprobs, key=logprobs.__getitem__)
                twin_move = chess.Move.from_uci(top)
                yours, its = move_kind(board, move), move_kind(board, twin_move)
                here = book.get(position_key(board), {})
                decisions.append(
                    {
                        "ply": ply,
                        "fen": board.fen(),
                        "position": position_id(board),
                        "human": uci,
                        "human_san": numbered(board, board.san(move)),
                        "twin": top,
                        "twin_san": numbered(board, board.san(twin_move)),
                        "p_human": fam["p"],
                        "p_twin": math.exp(logprobs[top]),
                        "rank": fam["rank"],
                        "cp_human": self._cp(opp, board, uci, engine),
                        "cp_twin": self._cp(opp, board, top, engine),
                        "eval": clip_cp(engine.best.cp) if engine else None,
                        "kind_human": list(yours),
                        "kind_human_count": kinds.get(yours, 0),
                        "kind_twin": list(its),
                        "kind_twin_count": kinds.get(its, 0),
                        # how often you played each move in this exact position
                        "here_human": here.get(uci, 0),
                        "here_twin": here.get(top, 0),
                        "here_total": sum(here.values()),
                    }
                )
            board.push(move)
            positions.append(board.fen())
        over = session.over
        if over is None:
            outcome = "unfinished"
        elif over.reason == "resignation":
            outcome = "resigned"
        elif over.result == "1/2-1/2":
            outcome = "draw"
        else:
            outcome = "won" if (over.result == "1-0") == (human == chess.WHITE) else "lost"
        n = len(decisions)
        evals = [d["eval"] for d in decisions if d["eval"] is not None]
        divergent = sorted(
            (d for d in decisions if d["human"] != d["twin"]),
            key=lambda d: d["p_twin"] - d["p_human"],
            reverse=True,
        )[:5]
        for d in divergent:
            gap = None if None in (d["cp_human"], d["cp_twin"]) else d["cp_human"] - d["cp_twin"]
            if min(d["p_human"], d["p_twin"]) >= 0.1 or (gap is not None and abs(gap) <= 50):
                d["verdict"] = "both"  # both plausible: neither rare nor clearly worse
            elif gap is None:
                d["verdict"] = "unknown"
            else:
                d["verdict"] = "yours" if gap > 0 else "its"
        usual = (self.profile.validation.get("model") or {}).get("top3") if self.profile else None
        return {
            "outcome": outcome,
            "reason": over.reason if over else None,
            "decisions": n,
            # share of your moves among the Twin's three likeliest, and the same share on
            # your own recent real games (validation): "very you" is relative to you
            "match": sum(d["rank"] <= 3 for d in decisions) / n if n else None,
            "differed": sum(d["rank"] > 1 for d in decisions),  # not the Twin's first choice
            "usual_match": usual,
            "lowest_eval": min(evals) if evals else None,  # your worst moment (your view, cp)
            "highest_eval": max(evals) if evals else None,
            "positions": positions,
            "moves": [m.uci() for m in session.board.move_stack],
            "human_color": "white" if human == chess.WHITE else "black",
            "divergences": sorted(divergent, key=lambda d: d["ply"]),
        }
