"""Localhost app server: the page plus a small JSON API around the Twin, one game at a
time, and background jobs (bringing in games, rebuilding the Twin).

Stdlib only and offline: the page is self-contained (inline SVG board, bundled fonts, no
CDN). The server binds to 127.0.0.1, rejects foreign Host and Origin headers (DNS
rebinding, other websites) and requires JSON POST bodies. When given a launch token it
also requires a session cookie: the window opens `/?t=<token>` once, the server answers
with an HttpOnly SameSite=Strict cookie, and nothing else on the machine can call the API.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import math
import os
import random
import re
import secrets
import statistics
import threading
import time
import urllib.error
import urllib.request
from base64 import b64encode
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib.resources import files
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any
from urllib.parse import parse_qs, urlsplit

import chess

from pco.analysis.stockfish import EngineError
from pco.assets import AssetError
from pco.evaluation.predictors import position_key
from pco.personal.opponent import PersonalOpponent
from pco.play import legends
from pco.play.jobs import JobBusy, JobRunner
from pco.play.library import Library, LibraryError, default_workers, gpu_available
from pco.play.opponent import OpponentError
from pco.play.pairing import Pairing
from pco.play.practice import Practice
from pco.play.session import GameSession, SessionError
from pco.play.twin import TwinService, numbered, position_id
from pco.presets import PRESETS
from pco.priors.base import PriorError, PriorRequest

log = logging.getLogger("pco")
SESSION_COOKIE = "pco_session"
MAX_BODY = 64 * 1024 * 1024  # a PGN of a whole career fits comfortably
FORGET_WORD = "FORGET"
GLIMPSE_RATING = 1500  # "people" on the home page before you have a Twin
MATCH_PHOTO = re.compile(r"data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}")


def preset_name(config: dict[str, Any]) -> str | None:
    return next((n for n, p in PRESETS.items() if vars(p.analysis) == config), None)


AVATAR_HOSTS = ("images.chesscom.com",)  # where Chess.com keeps profile pictures
AVATAR_API_HOSTS = ("api.chess.com",)
AVATAR_TYPES = ("image/jpeg", "image/png", "image/gif", "image/webp")
AVATAR_BYTES = 2 * 1024 * 1024


def _safe_avatar_opener(req: urllib.request.Request, *, timeout: float):
    """HTTPS-only opener that enforces Chess.com's host allowlist on every redirect hop."""
    allowed = AVATAR_HOSTS + AVATAR_API_HOSTS

    class _AllowlistRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            parts = urlsplit(newurl)
            if parts.scheme != "https" or parts.hostname not in allowed or parts.port is not None:
                raise urllib.error.URLError("refused redirect outside Chess.com")
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    opener = urllib.request.OpenerDirector()
    for h in (
        urllib.request.HTTPSHandler(),
        _AllowlistRedirect(),
        urllib.request.HTTPErrorProcessor(),
        urllib.request.HTTPDefaultErrorHandler(),
    ):
        opener.add_handler(h)
    return opener.open(req, timeout=timeout)


def fetch_avatar(username: str, opener) -> str:
    """A Chess.com user's picture as a data URL; only from Chess.com's image host."""
    from pco.importers.http import USER_AGENT
    from pco.importers.sources import CHESSCOM_API

    def get(url: str, limit: int, hosts: tuple[str, ...]):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with opener(req, timeout=20) as resp:
                final = urlsplit(resp.geturl()) if hasattr(resp, "geturl") else urlsplit(url)
                if final.scheme != "https" or final.hostname not in hosts or final.port is not None:
                    raise SessionError("Chess.com returned an unexpected picture host")
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                data = resp.read(limit + 1)
        except OSError as exc:
            raise SessionError("Chess.com did not answer. Try again in a moment.") from exc
        if len(data) > limit:
            raise SessionError("that picture is too large")
        return ctype, data

    name = re.sub(r"[^A-Za-z0-9_-]", "", username).lower()
    if not name:
        raise SessionError("there is no picture on that Chess.com account")
    _, body = get(f"{CHESSCOM_API}/player/{name}", 256 * 1024, AVATAR_API_HOSTS)
    try:
        url = json.loads(body.decode("utf-8")).get("avatar")
    except (ValueError, AttributeError):
        url = None
    parts = urlsplit(url) if isinstance(url, str) else None
    if (
        not parts
        or parts.scheme != "https"
        or parts.hostname not in AVATAR_HOSTS
        or parts.port is not None
    ):
        raise SessionError("there is no picture on that Chess.com account")
    ctype, data = get(url, AVATAR_BYTES, AVATAR_HOSTS)
    if ctype not in AVATAR_TYPES:
        raise SessionError("that picture is not an image this app can read")
    return f"data:{ctype};base64,{b64encode(data).decode('ascii')}"


class PlayApp:
    """Thread-safe app state shared by request handlers."""

    def __init__(
        self,
        library: Library,
        prior,
        evaluator,
        cache,
        player=None,
        rng=None,
        temperature: float | None = None,
        engines=None,
    ):
        self.update: dict[str, Any] | None = None  # a newer release, if the check found one
        self.library = library
        self.engines = engines  # None: model and engine are the caller's (tests, CLI)
        self.cache = cache
        self.rng = rng or random.Random()
        self.temperature = temperature  # command-line override for every new game
        self.lock = threading.Lock()  # the game
        # The HTTP server uses a new thread per request; one persistent inference thread
        # keeps model and engine calls off the request threads and in order.
        self.inference = ThreadPoolExecutor(max_workers=1, thread_name_prefix="pco-inference")
        self.jobs = JobRunner()
        self.twin = TwinService(None, None, list, prior, evaluator, cache)
        self.pairing = Pairing(self)  # off until you start it
        self.session: GameSession | None = None
        self.avatar_opener = _safe_avatar_opener  # tests replace it; nothing else goes out
        self.api_calls = 0  # page requests that carried the session (the window test reads it)
        self._glimpses: dict[int, chess.Board] = {}
        self._glimpse_id = 0
        self._reset_game()
        self.select(library.pick_player(player))

    def select(self, player: str | None) -> None:
        """Point the app at a player (and their newest Twin, if any)."""
        loader = (lambda: self.library.load_games(player)) if player else list
        self.twin.reload(player, self.library.latest_profile(player), loader)
        self.practice = Practice()
        self.twin.warm()

    # ----------------------------------------------------------------- the game
    def _reset_game(self) -> None:
        self.version: dict[str, Any] | None = None
        self.analyses: dict[int, tuple] = {}  # ply -> the Twin's view of your decision
        self.memory: dict[str, Any] = {}  # whisper bookkeeping for this game
        self.whisper: dict[str, Any] | None = None
        self.last_choice: dict[str, Any] | None = None
        self.error: str | None = None
        self.saved_pgn: str | None = None
        self.started = self.ended = None
        self._reflection: dict[str, Any] | None = None

    def _game(self) -> GameSession:
        if self.session is None:
            raise SessionError("there is no game; start one")
        return self.session

    def _other(self, bot: str) -> tuple[Any, dict[str, Any]]:
        """(profile, version view) for "player:<name>" (someone you built) or a legend."""
        if not bot.startswith("player:"):
            return legends.profile(bot), legends.view(bot)
        name = bot[len("player:") :]
        if name == self.twin.player or name not in self.library.players():
            raise ValueError(f"there is no one else named {name!r}")
        profile = self.library.latest_profile(name)
        if profile is None:
            raise ValueError(f"{name} has no bot yet")
        games = sum((profile.data.get("games") or {}).values()) or None
        view = {
            "id": bot,
            "kind": "player",
            "label": name,
            "rating": profile.elo,
            "games": games,
            "basis": f"{name.upper()}'S BOT",
            "period": None,
            "signature": None,
        }
        return profile, view

    def others(self) -> list[dict[str, Any]]:
        """Everyone with a bot who is not you (Lichess players you built)."""
        out = []
        for name in self.library.players():
            if name == self.twin.player:
                continue
            p = self.library.latest_profile(name)
            if p is not None:
                games = sum((p.data.get("games") or {}).values())
                out.append(
                    {
                        "name": name,
                        "rating": p.elo,
                        "games": games,
                        "meta": f"RATING {p.elo} · {games:,} GAMES",
                        "signature": TwinService._signature(
                            p.book.get(position_key(chess.Board()))
                        ),
                    }
                )
        return out

    def new_game(
        self,
        version: str = "current",
        color: str = "white",
        temperature: float | None = None,
        bot: str | None = None,
    ) -> None:
        if color not in ("white", "black"):
            raise SessionError("color must be 'white' or 'black'")
        self._need_assets()
        if temperature is None:
            temperature = self.temperature
        if temperature is None:
            temperature = self.library.prefs()["temperature"]  # None: the Twin's fitted value
        if temperature is not None and not 0 <= temperature <= 3:
            raise SessionError("temperature must be between 0 and 3")
        try:
            if bot:  # a legend's bot, or someone else's: their profile, the same model
                profile, view = self._other(bot)
                t = self.twin
                opponent = PersonalOpponent(
                    profile, t.prior, t.evaluator, self.cache, temperature, self.rng
                )
            else:
                opponent = self.twin.opponent(version, temperature, self.rng)
                view = self.twin.version(version)
        except (ValueError, OpponentError) as exc:
            raise SessionError(str(exc)) from exc
        human = chess.WHITE if color == "white" else chess.BLACK
        self.session = GameSession(opponent, human)
        self._reset_game()
        self.version = {**view, "temperature": opponent.temperature}
        self.started = time.time()

    def human_move(self, uci: str) -> None:
        s = self._game()
        before = s.board.copy()
        s.play_human(uci)
        self.whisper = None
        if before.legal_moves.count() > 1:
            try:  # the Twin's view of the position you just faced: whispers + reflection
                logprobs, engine = self.inference.submit(s.opponent.analyze, before).result()
            except OpponentError:
                pass  # no remark; the game goes on
            else:
                self.cache.commit()  # never hold the cache's write lock between moves
                ply = len(before.move_stack)
                self.analyses[ply] = (logprobs, engine)
                if self.version.get("kind") not in ("legend", "player"):  # yours only
                    w = self.twin.whisper(before, uci, logprobs, self.version["id"], self.memory)
                    self.whisper = w and {**w, "ply": ply}
        self._after_move()

    def opponent_move(self) -> None:
        s = self._game()
        before = s.board.copy()
        try:
            choice = self.inference.submit(s.play_opponent).result()
        except OpponentError as exc:
            self.error = str(exc)  # position unchanged; the page offers a retry
            return
        finally:
            self.cache.commit()
        self.error = None
        self.last_choice = {
            "uci": choice.uci,
            "san": before.san(chess.Move.from_uci(choice.uci)),
            "probability": choice.probability,
            "latency_ms": round(choice.latency_ms, 1),
        }
        self._after_move()

    def resign(self) -> None:
        self._game().resign()
        self._after_move()

    def _after_move(self) -> None:
        s = self.session
        if s.over and self.saved_pgn is None:
            self.ended = time.time()
            played = self.library.settings.played_dir
            played.mkdir(parents=True, exist_ok=True)
            stamp = datetime.now(UTC).strftime("%Y%m%d-%H%M%S")
            path = played / f"{stamp}-{id(s):x}.pgn"
            path.write_text(s.to_pgn(), encoding="utf-8")
            self.saved_pgn = str(path)
            self.cache.commit()

    def reflection(self) -> dict[str, Any]:
        s = self._game()
        if s.over is None:
            raise SessionError("the game is not over")
        if self._reflection is None:
            try:
                future = self.inference.submit(self.twin.reflection, s, self.analyses)
                self._reflection = {
                    **future.result(),
                    "version": self.version,
                    "san": s.san_moves(),
                }
            except (OpponentError, EngineError, PriorError, AssetError) as exc:
                raise SessionError(str(exc)) from exc
            finally:
                self.cache.commit()
        return self._reflection

    def state(self) -> dict[str, Any]:
        s = self.session
        if s is None:
            return {"game": False}
        over = s.over
        last = s.board.move_stack[-1].uci() if s.board.move_stack else None
        legal = [{"uci": u, "san": s.board.san(chess.Move.from_uci(u))} for u in s.legal_moves()]
        return {
            "game": True,
            "fen": s.board.fen(),
            "turn": "white" if s.board.turn == chess.WHITE else "black",
            "human_color": "white" if s.human_color == chess.WHITE else "black",
            "human_to_move": s.human_to_move,
            "opponent_to_move": s.opponent_to_move,
            "legal_moves": s.legal_moves(),
            "legal": legal,  # with SAN, for typed move entry
            "san_moves": s.san_moves(),
            "moves": [m.uci() for m in s.board.move_stack],
            "positions": s.positions(),  # for looking back at earlier moves
            "last_move": last,
            "check": s.board.is_check(),
            "over": None if over is None else {"result": over.result, "reason": over.reason},
            "version": self.version,
            "last_choice": self.last_choice,
            "whisper": self.whisper,
            "error": self.error,
            "saved_pgn": self.saved_pgn,
            "elapsed": round((self.ended or time.time()) - self.started, 1),
        }

    # ----------------------------------------------------------------- views
    def home(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "player": self.twin.player,
            "players": self.library.players(),
            "has_twin": self.twin.has_twin,
            "games": 0,
            "job": self.jobs.view(),
            "setup": self.setup_view(),
            "update": self.update,
            "game": None,
            "legends": legends.available(),
            "others": self.others(),
            "legend_facts": {s: legends.facts(s) for s in legends.available()},
        }
        if self.twin.player:
            out.update(self.twin.summary())
            out["estimate"] = self.estimate()
        with self.lock:
            s = self.session
            if s is not None and s.over is None:
                out["game"] = {"version": self.version["label"], "plies": len(s.board.move_stack)}
        return out

    # ------------------------------------------------------------- lessons
    def practice_request(self, body: dict[str, Any]) -> dict:
        practice = self.practice

        def run():
            try:
                if practice is not self.practice:
                    raise SessionError("Your selected Twin changed. Start again.")
                if body.get("id"):
                    return practice.answer(body)
                return practice.start(self.twin, str(body.get("mode", "")), self.rng)
            except OpponentError as exc:
                raise SessionError("Couldn't finish the analysis. Try again.") from exc
            finally:
                self.cache.commit()

        result = self.inference.submit(run).result()
        if practice is not self.practice:
            raise SessionError("Your selected Twin changed. Start again.")
        return result

    # Guess-the-move progress (streak, answers per legend) and the bots' faces. The page
    # cleans both (lesson.js, face.js); here they are only bounded and kept as JSON beside
    # the library.
    def _read_json(self, name: str) -> dict[str, Any] | None:
        try:
            data = json.loads((self.library.settings.home / name).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        return data if isinstance(data, dict) else None

    def _write_json(self, name: str, value: Any, what: str, limit: int) -> dict[str, Any]:
        if not isinstance(value, dict):
            raise ValueError(f"{what} must be an object")
        text = json.dumps(value)
        if len(text) > limit:
            raise ValueError(f"{what} is too large")
        path = self.library.settings.home / name
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = None
        try:
            with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
                tmp = Path(f.name)
                f.write(text)
            tmp.replace(path)  # atomic and private even if the library directory is shared
        finally:
            if tmp is not None:
                tmp.unlink(missing_ok=True)
        return value

    def progress(self) -> dict[str, Any] | None:
        return self._read_json("progress.json")

    def save_progress(self, progress: Any) -> dict[str, Any]:
        return self._write_json("progress.json", progress, "progress", 256 * 1024)

    def faces(self) -> dict[str, Any]:
        return self._read_json("faces.json") or {}

    def save_faces(self, faces: Any) -> dict[str, Any]:
        if isinstance(faces, dict):
            for key, face in faces.items():
                if not isinstance(face, dict) or "photo" not in face:
                    continue
                photo = face["photo"]
                if (
                    key != "you"
                    or not isinstance(photo, str)
                    or len(photo) > 24_000
                    or not MATCH_PHOTO.fullmatch(photo)
                ):
                    raise ValueError("only your small JPEG match photo can be kept")
        return self._write_json("faces.json", faces, "faces", 128 * 1024)

    def avatar(self) -> dict[str, Any]:
        """Your Chess.com picture, as a data URL the page can draw into a face."""
        users = [
            a["username"]
            for a in self.library.accounts(self.twin.player)
            if a["platform"] == "chesscom"
        ]
        if not users:
            raise SessionError("there is no Chess.com account here")
        return {"avatar": fetch_avatar(users[0], self.avatar_opener)}

    def portrait(self) -> dict[str, Any]:
        twin = self.twin
        if not twin.has_twin:
            raise SessionError("there is no Twin yet")
        p = twin.profile
        v = p.validation
        return {
            **twin.summary(),
            "observations": twin.observations(),
            "versions": twin.versions(),
            "model": {
                "rating": twin.rating_for("current"),
                "elo_offset": p.elo_offset,
                "temperature": p.play_temperature,
                "half_life": p.half_life_games,
                "reg_lambda": p.reg_lambda,
                "book_alpha": p.book_alpha,
                "depth": preset_name(p.analysis_config),
                "decisions": sum((p.data.get("decisions") or {}).values()),
                "top1": (v.get("model") or {}).get("top1"),
                "top1_generic": (v.get("generic_maia") or {}).get("top1"),
                "nll": (v.get("model") or {}).get("nll"),
                "nll_generic": (v.get("generic_maia") or {}).get("nll"),
                "prior": p.prior_model,
                "engine": p.engine_id,
                "has_covariance": p.weight_cov is not None,
            },
        }

    def archive(self) -> dict[str, Any]:
        twin = self.twin
        games = twin.games()
        playable = {v["id"] for v in twin.versions()}
        style = twin.style_year if twin.has_twin else None
        by_year: dict[str, list] = {}
        for g in games:
            if g.year:
                by_year.setdefault(g.year, []).append(g)
        years = []
        for year in sorted(by_year, reverse=True):
            rows = by_year[year]
            vid = "current" if year == style else f"year-{year}"
            ratings = [g.elo for g in rows if g.elo]
            first = Counter(
                g.moves[0]
                for g in rows
                if g.white and g.moves and g.start_fen == chess.STARTING_FEN
            )
            tempos = Counter(g.time_class or "unknown" for g in rows)
            years.append(
                {
                    "year": year,
                    "games": len(rows),
                    "rating": int(statistics.median(ratings)) if ratings else None,
                    "signature": twin._signature(first),
                    "tempos": [t for t, _ in tempos.most_common(2)],
                    "version": vid if vid in playable else None,
                    "now": year == style,
                }
            )
        return {"player": twin.player, "years": years}

    def settings_view(self) -> dict[str, Any]:
        lib, p = self.library, self.twin.profile
        return {
            "player": self.twin.player,
            "players": lib.players(),
            "prefs": lib.prefs(),
            "presets": {
                name: {
                    "candidates": pr.analysis.k_max,
                    "nodes": pr.analysis.nodes,
                    "rate": pr.est_decisions_per_s,
                }
                for name, pr in PRESETS.items()
            },
            "accounts": lib.accounts(self.twin.player),
            "storage": lib.storage(),
            "cores": os.cpu_count(),
            "default_workers": default_workers(),
            "gpu": gpu_available(),
            "twin": None
            if p is None
            else {
                "built": p.created_at,
                "depth": preset_name(p.analysis_config),
                "prior": p.prior_model,
                "engine": p.engine_id,
                "temperature": p.play_temperature,
                "rating": self.twin.rating_for("current"),
                "elo_offset": p.elo_offset,
                "half_life": p.half_life_games,
            },
            "can_import": lib.http is not None,
            "estimate": self.estimate(),
            "forget_word": FORGET_WORD,
        }

    # ----------------------------------------------------------------- jobs
    def estimate(self) -> dict[str, Any] | None:
        """What a build would cost now (shown before you start one)."""
        player = self.twin.player
        games = self.twin.games() if player else []
        if not games:
            return None
        return self.library.build_plan(player, games, self.twin.profile)

    def _build(self, job, say, player: str):
        plan = self.library.build_plan(player, self.library.load_games(player))
        self.jobs.update(
            job,
            plan=plan["stages"],
            meta={k: plan[k] for k in ("first", "rereads", "depth", "basis", "decisions")},
        )
        return self.library.build(say, player, self.cache, speed=plan["depth"])

    def open_update(self) -> dict[str, Any]:
        """Show the release page in the system browser (the URL was checked when found)."""
        if self.update is None:
            raise SessionError("there is no newer version")
        from pco.browser import open_url

        open_url(self.update["url"])
        return {"opened": True}

    # ----------------------------------------------------------------- first-run setup
    def setup_view(self) -> dict[str, Any]:
        """What the page needs to know before it can play: is the model/engine on disk?"""
        e = self.engines
        if e is None:
            return {"ready": True, "missing": [], "problem": None}
        missing = [label for label, _ in e.missing()]
        problem = e.problem()
        return {"ready": not missing and problem is None, "missing": missing, "problem": problem}

    def _need_assets(self) -> None:
        view = self.setup_view()
        if not view["ready"]:
            raise LibraryError(view["problem"] or "The model is not downloaded yet.")

    def start_setup(self):
        """Download the model and engine. Returns (job, joined)."""
        running = self.jobs.running()
        if running is not None:
            return running, True
        if self.engines is None or self.setup_view()["ready"]:
            raise SessionError("everything is already installed")
        return self.jobs.start("setup", lambda job, say: self.engines.download(say)), False

    def start_import(
        self,
        source: str,
        username: str | None = None,
        pgn: str | None = None,
        build: bool = True,
        as_player: str | None = None,
    ):
        """Returns (job, joined). Work already under way is joined, never duplicated.

        `as_player` names a new player for someone else's games (a Lichess player's bot),
        so they never join yours."""
        running = self.jobs.running()
        if running is not None:
            return running, True
        if build:
            self._need_assets()
        player = self.twin.player
        if as_player is not None:
            if not isinstance(as_player, str):
                raise SessionError("that is not a Lichess username")
            as_player = as_player.strip()
            if not re.fullmatch(r"[A-Za-z0-9_-]{2,30}", as_player):
                raise SessionError("that is not a Lichess username")
            if source != "lichess":
                raise SessionError("only Lichess players can be added as someone else")
            player = as_player

        def work(job, say):
            result = self.library.import_games(say, player, source, username, pgn)
            self.jobs.update(job, result=result)  # "4,862 games found." while the build runs
            if as_player is not None:  # their bot is built; you stay you
                result["someone"] = as_player
                if build and (result["new"] > 0 or self.library.latest_profile(as_player) is None):
                    result["built"] = self._build(job, say, as_player).created_at
                return result
            self.select(result["player"])
            if build and (result["new"] > 0 or not self.twin.has_twin):
                profile = self._build(job, say, result["player"])
                self.select(result["player"])
                result["built"] = profile.created_at
            return result

        return self.jobs.start("import", work), False

    def start_build(self):
        """Returns (job, joined). Work already under way is joined, never duplicated."""
        running = self.jobs.running()
        if running is not None:
            return running, True
        player = self.twin.player
        if not player:
            raise SessionError("there are no games yet")
        self._need_assets()

        def work(job, say):
            profile = self._build(job, say, player)
            self.select(player)
            return {"player": player, "built": profile.created_at}

        return self.jobs.start("build", work), False

    # ----------------------------------------------------------------- the home glimpse
    def glimpse(self) -> dict[str, Any]:
        """A real position to answer on the home page: one you have faced many times when
        there is a Twin, else the starting position (answered against people)."""
        found = self.twin.glimpse(self.rng) if self.twin.has_twin else None
        board, seen = found if found else (chess.Board(), 0)
        with self.lock:
            self._glimpse_id += 1
            gid = self._glimpse_id
            self._glimpses[gid] = board
            for old in [k for k in self._glimpses if k <= gid - 16]:
                del self._glimpses[old]
        return {
            "id": gid,
            "mode": "yours" if found else "people",
            "fen": board.fen(),
            "orientation": "white" if board.turn == chess.WHITE else "black",
            "last_move": board.move_stack[-1].uci() if board.move_stack else None,
            "legal": [{"uci": m.uci(), "san": board.san(m)} for m in board.legal_moves],
            "seen": seen,
            "position": position_id(board),
            "number": numbered(board, ""),  # "12." or "12..."
        }

    def glimpse_answer(self, gid: int, uci: str) -> dict[str, Any]:
        self._need_assets()
        with self.lock:
            board = self._glimpses.get(gid)
        if board is None:
            raise SessionError("that position has gone; take another")
        try:
            move = chess.Move.from_uci(uci)
        except ValueError as exc:
            raise SessionError(f"malformed move {uci!r}") from exc
        if move not in board.legal_moves:
            raise SessionError(f"illegal move {uci}")

        def top(logprobs: dict[str, float], k: int = 3) -> list[dict[str, Any]]:
            best = sorted(logprobs, key=logprobs.__getitem__, reverse=True)[:k]
            return [
                {"uci": u, "san": board.san(chess.Move.from_uci(u)), "p": math.exp(logprobs[u])}
                for u in best
            ]

        you = {"uci": uci, "san": board.san(move)}
        if self.twin.has_twin and board.move_stack:
            try:
                opp = self.twin.opponent("current", None, self.rng)
                logprobs, _ = self.inference.submit(opp.analyze, board.copy()).result()
                self.cache.commit()
            except (OpponentError, EngineError, PriorError, AssetError) as exc:
                raise SessionError(str(exc)) from exc
            here = opp.profile.book.get(position_key(board), {})
            usual = max(here, key=here.__getitem__) if here else None
            return {
                "mode": "yours",
                "you": {**you, "count": here.get(uci, 0), "p": math.exp(logprobs[uci])},
                "usual": None
                if usual is None
                else {
                    "uci": usual,
                    "san": board.san(chess.Move.from_uci(usual)),
                    "count": here[usual],
                },
                "seen": sum(here.values()),
                "twin": top(logprobs),
            }
        request = PriorRequest(board.copy(), GLIMPSE_RATING, GLIMPSE_RATING)
        try:
            dist = self.inference.submit(lambda: self.twin.prior.predict([request])[0]).result()
        except (OpponentError, PriorError, AssetError) as exc:
            raise SessionError(str(exc)) from exc
        return {
            "mode": "people",
            "you": {**you, "p": math.exp(dist.logprobs[uci])},
            "people": top(dist.logprobs),
            "rating": GLIMPSE_RATING,
        }

    def forget(self, what: str, confirm: str) -> None:
        if confirm != FORGET_WORD:
            raise SessionError(f"type {FORGET_WORD} to confirm")

        def _do():
            with self.lock:
                self.session = None
                self._reset_game()
            player = self.twin.player
            self.library.forget(what, player, self.cache)
            self.select(player if what == "twin" else None)

        self.jobs.exclusive(_do)

    def switch_player(self, name: str) -> None:
        def _do():
            with self.lock:
                self.session = None
                self._reset_game()
            self.select(self.library.pick_player(name))

        self.jobs.exclusive(_do)

    def close(self) -> None:
        self.pairing.stop()
        self.inference.shutdown()
        if self.engines is not None:
            self.engines.close()


def _page() -> bytes:
    return files("pco.play").joinpath("static/index.html").read_bytes()


_LOCKED_PAGE = (
    b"<!doctype html><meta charset=utf-8><title>You vs. You</title>"
    b"<body style='font:18px/1.6 Georgia,serif;max-width:32em;margin:18vh auto;padding:0 20px'>"
    b"<h1 style='font-weight:400'>This page needs the app.</h1>"
    b"<p>You vs. You opens through its own window. Use the <b>Open</b> button in the app's "
    b"small window, or start the app again.</p>"
)

_INLINE_SCRIPT = re.compile(rb"<script(?:\s[^>]*)?>(.*?)</script>", re.S)


def content_security_policy(page: bytes) -> str:
    """Only the page's own inline scripts may run (by hash); nothing remote loads or is
    contacted, and the page cannot be framed."""
    # Browsers hash a script after the HTML parser turns CRLF and CR into LF; a Windows
    # checkout serves CRLF, and hashing those bytes would block every script.
    hashes = " ".join(
        "'sha256-"
        + b64encode(
            hashlib.sha256(body.replace(b"\r\n", b"\n").replace(b"\r", b"\n")).digest()
        ).decode()
        + "'"
        for body in _INLINE_SCRIPT.findall(page)
    )
    return (
        f"default-src 'none'; script-src {hashes}; style-src 'unsafe-inline'; "
        "img-src 'self' data:; font-src 'self'; connect-src 'self'; "
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    )


# Only bundled font files are served; the pattern rules out traversal by construction.
_STATIC = re.compile(r"^/static/fonts/([a-z0-9-]+\.woff2)$")


# The shared app (static/app/): named files only, matched by pattern, so no traversal.
_APP = re.compile(
    r"^/app/(?:([a-z0-9-]+\.(js|css))|legends/([a-z]+\.bank\.json)|fonts/([a-z0-9-]+\.woff2))$"
)
_APP_TYPES = {
    "js": "text/javascript",
    "css": "text/css",
    "json": "application/json",
    "woff2": "font/woff2",
}
APP_CSP = (
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; font-src 'self'; connect-src 'self'; "
    # a voice note plays from the device's own copy (a blob: URL), never from elsewhere
    "media-src 'self' blob:; "
    "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
)


def _app_file(path: str) -> tuple[bytes, str] | None:
    """(bytes, content type) for a file of the shared app, or None."""
    if path in ("/app", "/app/"):
        return files("pco.play").joinpath(
            "static/app/index.html"
        ).read_bytes(), "text/html; charset=utf-8"
    m = _APP.match(path)
    if m is None:
        return None
    code, ext, bank, font = m.groups()
    base = files("pco.play").joinpath("static")
    resource = (
        base.joinpath("app").joinpath(code)
        if code
        else base.joinpath("app/legends").joinpath(bank)
        if bank
        else base.joinpath("fonts").joinpath(font)
    )
    kind = ext or ("json" if bank else "woff2")
    return (resource.read_bytes(), _APP_TYPES[kind]) if resource.is_file() else None


def _static(path: str) -> bytes | None:
    m = _STATIC.match(path)
    if m is None:
        return None
    resource = files("pco.play").joinpath("static/fonts").joinpath(m.group(1))
    return resource.read_bytes() if resource.is_file() else None


def make_handler(
    app: PlayApp, allowed_hosts: set[str], launch_token: str | None = None
) -> type[BaseHTTPRequestHandler]:
    self_origins = {f"http://{host}" for host in allowed_hosts}
    session = secrets.token_urlsafe(32) if launch_token else None
    launch = {"token": launch_token, "open": launch_token is not None}  # a link works once
    launch_lock = threading.Lock()
    csp = content_security_policy(_page())

    class Handler(BaseHTTPRequestHandler):
        server_version = "pco-play"

        def log_message(self, format: str, *args: Any) -> None:  # keep the terminal quiet
            pass

        def _send(self, status: int, body: bytes, ctype: str, extra: dict | None = None) -> None:
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            if "Cache-Control" not in (extra or {}):
                self.send_header("Cache-Control", "no-store")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def _json(self, status: int, payload: Any) -> None:
            self._send(status, json.dumps(payload).encode(), "application/json")

        def _host_ok(self) -> bool:
            if self.headers.get("Host", "") not in allowed_hosts:
                self._json(HTTPStatus.FORBIDDEN, {"error": "forbidden host"})
                return False
            origin = self.headers.get("Origin")
            if origin is not None and origin not in self_origins:
                self._json(HTTPStatus.FORBIDDEN, {"error": "forbidden origin"})
                return False
            if session is not None and not self._has_session():
                log.info("refused %s %s: no session", self.command, self.path.split("?")[0])
                if self.command == "GET" and self.path.split("?")[0] in ("/", "/app", "/app/"):
                    self._send(HTTPStatus.FORBIDDEN, _LOCKED_PAGE, "text/html; charset=utf-8")
                else:
                    self._json(HTTPStatus.FORBIDDEN, {"error": "open the app from its window"})
                return False
            return True

        def _has_session(self) -> bool:
            cookie = SimpleCookie(self.headers.get("Cookie", "")).get(SESSION_COOKIE)
            return cookie is not None and hmac.compare_digest(cookie.value, session)

        def _redeem(self, query: str) -> bool:
            """`/?t=<launch token>` once: set the session cookie and go to `/`."""
            given = (parse_qs(query).get("t") or [""])[0]
            with launch_lock:
                ok = launch["open"] and hmac.compare_digest(given, launch["token"] or "")
                if ok:
                    launch["open"] = False
            if not ok:
                log.info("refused a launch link that was already used or wrong")
                self._json(HTTPStatus.FORBIDDEN, {"error": "this link was already used"})
                return True
            self.send_response(HTTPStatus.FOUND)
            self.send_header("Location", "/")
            self.send_header(
                "Set-Cookie", f"{SESSION_COOKIE}={session}; HttpOnly; SameSite=Strict; Path=/"
            )
            self.send_header("Content-Length", "0")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return True

        def _respond(self, compute, game: bool = False) -> None:
            """Run a view/action; app errors become 409 with a message (and the game)."""
            try:
                if game:
                    with app.lock:
                        payload = compute()
                else:
                    payload = compute()
            except (SessionError, LibraryError, JobBusy, ValueError) as exc:
                with app.lock:
                    state = app.state()
                self._json(HTTPStatus.CONFLICT, {"error": str(exc), "state": state})
                return
            except Exception:  # never drop the connection: the page shows a message
                log.exception("request failed: %s %s", self.command, self.path)
                self._json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"error": "something went wrong (details are in the log)"},
                )
                return
            self._json(HTTPStatus.OK, payload)

        def do_GET(self) -> None:
            url = urlsplit(self.path)
            if session is not None and url.path == "/" and url.query:
                if self.headers.get("Host", "") in allowed_hosts and self._redeem(url.query):
                    return
            if not self._host_ok():
                return
            self.path = url.path
            if self.path.startswith("/api/"):
                app.api_calls += 1
            views = {
                "/api/home": app.home,
                "/api/twin": app.portrait,
                "/api/archive": app.archive,
                "/api/versions": lambda: {"versions": app.twin.versions()},
                "/api/settings": app.settings_view,
                "/api/job": lambda: {"job": app.jobs.view()},
                "/api/glimpse": app.glimpse,
                "/api/pairing": app.pairing.view,
                "/api/setup": app.setup_view,
            }
            if self.path == "/":  # the shared app (static/app); the old page stays at /classic
                self._send(HTTPStatus.FOUND, b"", "text/plain", {"Location": "/app/"})
            elif self.path == "/classic":
                self._send(
                    HTTPStatus.OK,
                    _page(),
                    "text/html; charset=utf-8",
                    {"Content-Security-Policy": csp, "X-Content-Type-Options": "nosniff"},
                )
            elif self.path == "/api/state":
                self._respond(app.state, game=True)
            elif self.path == "/api/reflection":
                self._respond(app.reflection, game=True)
            elif self.path in views:
                self._respond(views[self.path])
            elif self.path == "/api/twin.json":  # the phone app's file (mobile/)
                with app.lock:
                    twin = app.twin.phone_file() if app.twin.has_twin else None
                if twin is None:
                    self._json(HTTPStatus.CONFLICT, {"error": "there is no Twin yet"})
                else:
                    self._send(
                        HTTPStatus.OK,
                        json.dumps(twin).encode(),
                        "application/json",
                        {"Content-Disposition": 'attachment; filename="you-vs-you-twin.json"'},
                    )
            elif self.path == "/api/pgn":
                with app.lock:
                    pgn = app.session.to_pgn().encode() if app.session else b""
                self._send(
                    HTTPStatus.OK,
                    pgn,
                    "application/x-chess-pgn",
                    {"Content-Disposition": 'attachment; filename="pco-game.pgn"'},
                )
            elif self.path == "/api/progress":
                self._respond(lambda: {"progress": app.progress()})
            elif self.path == "/api/faces":
                self._respond(lambda: {"faces": app.faces()})
            elif self.path == "/api/avatar":
                self._respond(app.avatar)
            elif (shared := _app_file(self.path)) is not None:
                body, ctype = shared
                extra = {"X-Content-Type-Options": "nosniff"}
                if ctype.startswith("text/html"):
                    extra["Content-Security-Policy"] = APP_CSP
                self._send(HTTPStatus.OK, body, ctype, extra)
            elif (font := _static(self.path)) is not None:
                self._send(
                    HTTPStatus.OK,
                    font,
                    "font/woff2",
                    {"Cache-Control": "public, max-age=31536000, immutable"},
                )
            else:
                self._json(HTTPStatus.NOT_FOUND, {"error": "not found"})

        def do_POST(self) -> None:
            if not self._host_ok():
                return
            if not self.headers.get("Content-Type", "").startswith("application/json"):
                self._json(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, {"error": "JSON body required"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 <= length <= MAX_BODY:
                    raise ValueError("invalid Content-Length")
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError("body must be a JSON object")
            except (ValueError, UnicodeDecodeError) as exc:
                self._json(HTTPStatus.BAD_REQUEST, {"error": f"bad request: {exc}"})
                return

            def job_view(started):
                job, joined = started
                return {"job": job.view(), "joined": joined}

            def temperature():
                t = body.get("temperature")
                if t is None:
                    return None
                if isinstance(t, bool) or not isinstance(t, int | float):
                    raise ValueError("temperature must be a number")
                return float(t)

            def glimpse_id():
                raw = body.get("id", 0)
                if isinstance(raw, bool) or not isinstance(raw, int):
                    raise ValueError("id must be an integer")
                return raw

            game_actions = {
                "/api/new": lambda: app.new_game(
                    str(body.get("version", "current")),
                    str(body.get("color", "white")),
                    temperature(),
                    str(body["bot"]) if body.get("bot") else None,
                ),
                "/api/move": lambda: app.human_move(str(body.get("uci", ""))),
                "/api/opponent": app.opponent_move,
                "/api/resign": app.resign,
            }
            other_actions = {
                "/api/settings": lambda: {"prefs": app.library.set_prefs(body)},
                "/api/import": lambda: job_view(
                    app.start_import(
                        str(body.get("source", "")),
                        body.get("username"),
                        body.get("pgn"),
                        bool(body.get("build", True)),
                        body.get("as_player"),
                    )
                ),
                "/api/build": lambda: job_view(app.start_build()),
                "/api/pairing": lambda: (
                    app.pairing.start() if body.get("open") else app.pairing.stop()
                ),
                "/api/progress": lambda: {"progress": app.save_progress(body.get("progress"))},
                "/api/practice": lambda: app.practice_request(body),
                "/api/faces": lambda: {"faces": app.save_faces(body.get("faces"))},
                "/api/setup": lambda: job_view(app.start_setup()),
                "/api/open-update": app.open_update,
                "/api/glimpse": lambda: app.glimpse_answer(glimpse_id(), str(body.get("uci", ""))),
                "/api/forget": lambda: (
                    app.forget(str(body.get("what", "")), str(body.get("confirm", ""))),
                    app.home(),
                )[1],
                "/api/player": lambda: (app.switch_player(str(body.get("name", ""))), app.home())[
                    1
                ],
            }
            if self.path in game_actions:
                action = game_actions[self.path]
                self._respond(lambda: (action(), app.state())[1], game=True)
            elif self.path in other_actions:
                self._respond(other_actions[self.path])
            else:
                self._json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def issue_launch() -> str:
        """A fresh single-use link token (e.g. to reopen the page in a browser)."""
        with launch_lock:
            launch.update(token=secrets.token_urlsafe(24), open=True)
            return launch["token"]

    Handler.issue_launch = staticmethod(issue_launch)
    return Handler


def make_server(
    app: PlayApp, port: int = 8765, launch_token: str | None = None
) -> ThreadingHTTPServer:
    """Bind on 127.0.0.1 (port 0 picks a free port). Caller runs serve_forever().

    With a `launch_token`, every request needs the session cookie that opening
    `/?t=<launch_token>` (once) sets; without one the server is open to the machine."""
    server = ThreadingHTTPServer(("127.0.0.1", port), BaseHTTPRequestHandler)
    actual = server.server_address[1]
    hosts = {f"127.0.0.1:{actual}", f"localhost:{actual}"}
    handler = make_handler(app, hosts, launch_token)
    server.RequestHandlerClass = handler
    server.issue_launch = handler.issue_launch
    return server
