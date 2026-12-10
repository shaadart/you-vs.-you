"""Personal profile: the trained, versioned artifact behind a personalized opponent.

Training uses all of a player's dated games: the oldest 90% fit the residual weights
and the book; the newest 10% choose regularization, Elo offset, book alpha and the
play temperature (sampled-quality match, E2.3/E4). The artifact is self-contained
JSON under $PCO_HOME/profiles/<player>/, reproducible from the games + pinned models.
"""

from __future__ import annotations

import json
import time
from collections import Counter
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np

from pco import __version__
from pco.analysis.stockfish import Evaluator
from pco.config import file_component
from pco.decisions.analysis import AnalysisConfig, DecisionBuilder
from pco.decisions.cache import AnalysisCache
from pco.decisions.episodes import player_episodes
from pco.evaluation.metrics import per_example, summarize
from pco.evaluation.predictors import Book, EloOffset, GenericPrior
from pco.evaluation.quality import MoveScorer, quality_matching_temperature, quality_sweep
from pco.evaluation.splits import SplitSpec, chronological_split
from pco.personal.drift import behavior_drift
from pco.personal.features import PERSONAL_FEATURE_VERSION, FeatureSpec
from pco.personal.predictor import DEFAULT_SPEC, ELO_FIT_DECISIONS, HALF_LIVES, Residual
from pco.priors.base import HumanPrior

PROFILE_FORMAT = 2  # 2: feature groups + recency half-life
PHONE_TWIN_FORMAT = "you-vs-you-twin/1"  # the file the phone app opens (mobile/www/app.js)
TEMPERATURES = (0.5, 0.6, 0.7, 0.8, 0.9, 1.0)


@dataclass
class PersonalProfile:
    player: str
    created_at: str
    pco_version: str
    profile_format: int
    feature_version: int
    feature_groups: list[str]
    feature_names: list[str]
    prior_model: str
    engine_id: str
    analysis_config: dict[str, Any]
    elo: int  # the player's most recent rating: conditions the prior in play
    elo_offset: int
    weights: list[float]
    reg_lambda: float
    half_life_games: float | None
    book_alpha: float
    book: dict[str, dict[str, int]]  # position key -> the player's move counts
    play_temperature: float
    data: dict[str, Any] = field(default_factory=dict)
    validation: dict[str, Any] = field(default_factory=dict)
    # approximate covariance of `weights` (observations need clear evidence); older format-2
    # profiles lack it
    weight_cov: list[list[float]] | None = None

    @property
    def w(self) -> np.ndarray:
        return np.array(self.weights)

    @property
    def spec(self) -> FeatureSpec:
        return FeatureSpec(tuple(self.feature_groups))

    def phone_twin(self, ratings: dict[str, int] | None = None) -> dict[str, Any]:
        """What the phone app needs to play this Twin offline (`mobile/`), nothing more:
        no validation statistics, no covariance. The book holds the player's own positions."""
        ratings = ratings or {}
        return {
            "format": PHONE_TWIN_FORMAT,
            "player": self.player,
            "created_at": self.created_at,
            "games": self.data.get("games", {}),
            "last_game": self.data.get("last_game"),
            "prior_model": self.prior_model,
            "engine_id": self.engine_id,
            "elo": ratings.get("current", self.elo),
            **(
                {
                    "tempo_ratings": {
                        key: rating for key, rating in ratings.items() if key != "current"
                    }
                }
                if ratings
                else {}
            ),
            "elo_offset": self.elo_offset,
            "feature_groups": self.feature_groups,
            "weights": self.weights,
            "analysis_config": self.analysis_config,
            "book_alpha": self.book_alpha,
            "book": self.book,
            "play_temperature": self.play_temperature,
        }

    def save(self, root: Path) -> Path:
        directory = profile_dir(root, self.player)
        directory.mkdir(parents=True, exist_ok=True)
        stamp = self.created_at.replace(":", "").replace("-", "")
        path = directory / f"profile-{stamp}.json"
        path.write_text(json.dumps(asdict(self)), encoding="utf-8")
        return path

    @classmethod
    def load(cls, path: Path) -> PersonalProfile:
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("profile_format") != PROFILE_FORMAT:
            raise ValueError(f"{path}: unsupported profile format {data.get('profile_format')}")
        stale = (
            data.get("feature_version") != PERSONAL_FEATURE_VERSION
            or data.get("feature_names") != FeatureSpec(tuple(data.get("feature_groups", ()))).names
        )
        if stale:
            raise ValueError(f"{path}: built with other features; retrain with `pco train`")
        return cls(**data)

    @classmethod
    def latest(cls, root: Path, player: str) -> PersonalProfile:
        files = sorted(profile_dir(root, player).glob("profile-*.json"))
        if not files:
            raise FileNotFoundError(f"no profile for {player!r}; run `pco train {player}`")
        return cls.load(files[-1])


def profile_dir(root: Path, player: str) -> Path:
    """The one folder under `root` that holds a player's profiles."""
    return root / file_component(player)


def train_profile(
    conn,
    player: str,
    prior: HumanPrior,
    make_evaluator: Callable[[], Evaluator],
    cache: AnalysisCache,
    config: AnalysisConfig | None = None,
    workers: int = 1,
    progress: bool = False,
    spec: FeatureSpec | None = None,
    half_lives: tuple[float | None, ...] = HALF_LIVES,
    previous: PersonalProfile | None = None,
    recent_games: int | None = None,
    report: Callable[[str, str, float | None], None] | None = None,
) -> PersonalProfile:
    """Train a profile; `previous` (the player's last profile) warm-starts the Elo search.

    `recent_games` keeps only the player's N most recent dated games (fast training on
    current behavior); None uses the whole history. `report(stage, detail, fraction)`
    receives the build stages shown by the interface: REMEMBERING (analyzing past
    decisions), FINDING PATTERNS (fitting), COMPARING DECISIONS (validation), RECONSTRUCTING
    YOU (assembly). `fraction` is how far along the stage's countable work is, or None.
    Each stage's duration is saved in `data["stage_seconds"]` (later estimates use it)."""
    stage_seconds: dict[str, float] = {}
    current = {"stage": None, "t": time.perf_counter()}

    def close_stage() -> None:
        if current["stage"] is not None:
            spent = time.perf_counter() - current["t"]
            stage_seconds[current["stage"]] = round(
                stage_seconds.get(current["stage"], 0) + spent, 1
            )

    def say(stage: str, detail: str = "", fraction: float | None = None) -> None:
        if stage != current["stage"]:
            close_stage()
            current["stage"], current["t"] = stage, time.perf_counter()
        if report:
            report(stage, detail, fraction)

    say("REMEMBERING", "READING GAMES")
    # the cache may be shared and long-lived (the app): record only this build's own work
    hits0, misses0 = dict(cache.hits), dict(cache.misses)
    config = config or AnalysisConfig()
    spec = spec or DEFAULT_SPEC
    t0 = time.perf_counter()
    episodes = list(player_episodes(conn, player))
    if recent_games is not None:
        dated = sorted({e.game_index for e in episodes if e.played_at})
        keep = set(dated[-recent_games:])
        episodes = [e for e in episodes if e.game_index in keep]
    split = chronological_split(conn, episodes, SplitSpec(val_frac=0.1, test_frac=0.0))
    if len(split.games["train"]) < 20 or not split.val:
        raise ValueError(f"{player!r} needs at least ~25 dated games to train a profile")
    builder = DecisionBuilder(prior, make_evaluator, cache, config, workers)
    total = len(split.train) + len(split.val)

    def remember(offset: int):
        if report is None:
            return progress
        return lambda done, _n, rate: say(
            "REMEMBERING",
            f"DECISION {offset + done:,} OF {total:,} · {rate:,.0f}/S",
            (offset + done) / total,
        )

    try:
        train = builder.analyze(split.train, remember(0))
        val = builder.analyze(split.val, remember(len(split.train)))
        say("FINDING PATTERNS", f"{len(split.train):,} DECISIONS")
        start = previous.elo_offset if previous is not None else None
        elo = EloOffset(prior, cache, start=start, min_decisions=ELO_FIT_DECISIONS)
        elo.on_offset = lambda o: say("FINDING PATTERNS", f"RATING {o:+d}")
        residual = Residual(
            elo,
            analyze=lambda _eps: train,
            spec=spec,
            half_lives=half_lives,
            progress=lambda d, n: say("FINDING PATTERNS", f"FIT {d} OF {n}", d / n),
        )
        model = Book(residual)
        model.fit(split.train, val)
        say("COMPARING DECISIONS", f"{len(val):,} RECENT DECISIONS")
        choice = [a for a in val if a.engine is not None]
        scorer = MoveScorer(builder.evaluators[0], cache, config)
        sweep = quality_sweep(
            model.predict(choice),
            choice,
            scorer,
            TEMPERATURES,
            samples=2,
            progress=lambda d, n: say("COMPARING DECISIONS", f"TEMPERATURE {d} OF {n}", d / n),
        )
        play_t = quality_matching_temperature(sweep)
        (tr_blocks, tr_index), (va_blocks, va_index) = (
            residual.blocks["train"],
            residual.blocks["val"],
        )
        say("RECONSTRUCTING YOU", f"TEMPERATURE {play_t:g}")
        drift = behavior_drift(tr_blocks, tr_index, va_blocks, va_index, spec, residual.lam)
        val_model = summarize(per_example(model.predict(choice), choice))
        val_maia = summarize(per_example(GenericPrior(prior.model_id).predict(choice), choice))
        engine_id = builder.evaluators[0].engine_id
    finally:
        builder.close()
        cache.commit()

    # Deployed book: all dated games (train + val); alpha was chosen with train-only counts.
    book = Book.build_counts([*split.train, *split.val])
    last = max((e for e in episodes if e.played_at), key=lambda e: (e.game_index, e.ply))
    close_stage()
    return PersonalProfile(
        player=player,
        created_at=datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        pco_version=__version__,
        profile_format=PROFILE_FORMAT,
        feature_version=PERSONAL_FEATURE_VERSION,
        feature_groups=list(spec.groups),
        feature_names=spec.names,
        prior_model=prior.model_id,
        engine_id=engine_id,
        analysis_config=asdict(config),
        elo=last.self_elo,
        elo_offset=residual.base.offset,
        weights=[float(v) for v in residual.w],
        weight_cov=[[float(f"{v:.6g}") for v in row] for row in residual.cov],
        reg_lambda=residual.lam,
        half_life_games=residual.half_life,
        book_alpha=model.alpha,
        book={k: dict(Counter(v)) for k, v in book.items()},
        play_temperature=play_t,
        data={
            "split_fingerprint": split.fingerprint(),
            "games": {k: len(v) for k, v in split.games.items()},
            "decisions": {"train": len(split.train), "val": len(split.val)},
            "first_game": split.boundaries.get("train"),
            "last_game": last.played_at,
            "train_seconds": round(time.perf_counter() - t0, 1),
            "stage_seconds": stage_seconds,
            # incremental training: only uncached work costs anything
            "cache": {
                "hits": {k: v - hits0.get(k, 0) for k, v in cache.hits.items()},
                "computed": {k: v - misses0.get(k, 0) for k, v in cache.misses.items()},
            },
        },
        validation={
            "model": val_model,
            "generic_maia": val_maia,
            "quality_sweep": sweep,
            "behavior_drift": drift,
        },
    )
