"""Learning-curve benchmark: product training on a player's N most recent games, scored on
a fixed block of their newest games.

For every history size N the model is trained exactly as `pco train` does (newest 10% of
the N games choose Elo offset, regularization, recency and book alpha; the rest fit), so
the score is what a user with N games would get. The test block (newest `--test` games,
duplicates of earlier move sequences dropped) is the same for every N and variant, which
makes paired, game-clustered comparisons valid. Per-example arrays are saved for
`meta.py`. Analysis is cached in the home, so reruns only fit.

Usage: uv run python scripts/research/bench.py --home DIR PLAYER [PLAYER...]
       [--sizes 25,50,100,200,500] [--test 150] [--variants product,maia,...] [--out DIR]
"""

from __future__ import annotations

import argparse
import dataclasses
import json
import pickle
import time
from collections.abc import Callable, Sequence
from pathlib import Path

import numpy as np

from pco.analysis.stockfish import StockfishEvaluator
from pco.assets import MAIA3_5M, ensure_asset, stockfish_binary
from pco.config import load_settings
from pco.decisions.analysis import DecisionBuilder, EpisodeAnalysis
from pco.decisions.cache import AnalysisCache
from pco.decisions.episodes import DecisionEpisode, player_episodes
from pco.evaluation.metrics import per_example
from pco.evaluation.predictors import Book, EloOffset, GenericPrior, position_key
from pco.evaluation.splits import SplitSpec, chronological_split
from pco.personal.features import V1, FeatureSpec
from pco.personal.predictor import Residual
from pco.presets import preset
from pco.priors.maia3 import Maia3Prior
from pco.storage.db import connect

Key = tuple[int, int]  # (game_id, ply)


def by_game(episodes: Sequence[DecisionEpisode]) -> dict[int, list[DecisionEpisode]]:
    out: dict[int, list[DecisionEpisode]] = {}
    for ep in episodes:
        out.setdefault(ep.game_id, []).append(ep)
    return out


def test_and_history(conn, episodes, n_test: int):
    """Newest `n_test` dated games (minus duplicates of earlier games) and the dated
    games before them, oldest first."""
    games = by_game(episodes)
    dated = sorted(
        (g for g, e in games.items() if e[0].played_at), key=lambda g: games[g][0].game_index
    )
    history, test = dated[:-n_test], dated[-n_test:]
    moves = dict(
        conn.execute(
            f"SELECT id, moves_uci FROM games WHERE id IN ({','.join('?' * len(dated))})", dated
        ).fetchall()
    )
    seen = {moves[g] for g in history}
    kept = []
    for g in test:
        if moves[g] not in seen:
            kept.append(g)
        seen.add(moves[g])
    return games, history, kept


class Ctx:
    """What a variant needs: the prior, the cache, analyses by key, game metadata."""

    def __init__(self, prior, cache, analyses: dict[Key, EpisodeAnalysis], meta: dict, extra: dict):
        self.prior, self.cache, self.analyses, self.meta, self.extra = (
            prior,
            cache,
            analyses,
            meta,
            extra,
        )

    def analyze(self, eps: Sequence[DecisionEpisode]) -> list[EpisodeAnalysis]:
        return [self.analyses[(e.game_id, e.ply)] for e in eps]


def product(ctx: Ctx, min_decisions: int = 0, **residual_kw) -> Book:
    base = EloOffset(ctx.prior, ctx.cache, min_decisions=min_decisions)
    return Book(Residual(base, analyze=ctx.analyze, **residual_kw))


class Filtered:
    """Fit `inner` on train/val decisions that pass `keep`; predict everything."""

    def __init__(self, inner, keep: Callable[[DecisionEpisode], bool]):
        self.inner, self.keep, self.name = inner, keep, f"filtered({inner.name})"

    def fit(self, train, val):
        kept_val = [a for a in val if self.keep(a.episode)]
        kept_train = [e for e in train if self.keep(e)]
        if not kept_val or not kept_train:  # nothing left to fit or choose with: no filter
            kept_val, kept_train = val, train
        self.inner.fit(kept_train, kept_val)

    def predict(self, analyses):
        return self.inner.predict(analyses)


STYLE = FeatureSpec(("style",))
POOL_LAMBDA = 1e-4
WIDE_LAMBDAS = (10.0, 3.0, 1.0, 0.3, 0.1, 1e-2, 1e-3, 1e-4, 1e-5)


def pool_dir(ctx: Ctx) -> Path:
    return ctx.extra["out"] / "pool"


def save_pool(ctx: Ctx, model) -> None:
    """Keep this player's training decisions (at their own fitted base) for other players'
    population priors."""
    residual = model.base
    blocks = residual.blocks["train"][0] + residual.blocks["val"][0]
    pool_dir(ctx).mkdir(exist_ok=True)
    with open(pool_dir(ctx) / f"{ctx.extra['player']}.pkl", "wb") as f:
        pickle.dump({"blocks": blocks, "elo": ctx.extra["elos"]}, f)


def population(ctx: Ctx, by_rating: bool = False, spec=V1) -> np.ndarray:
    """Residual weights fitted on every *other* pooled player (equal weight per player).
    With `by_rating`, weights are linear in z = (elo - 1500) / 400 and evaluated at the
    target's most recent rating."""
    from pco.personal.model import fit_weights, stack

    others = [
        f
        for f in sorted(pool_dir(ctx).glob("*.pkl"))
        if f.stem != ctx.extra["player"]
        and (not ctx.extra.get("pool_players") or f.stem in ctx.extra["pool_players"])
    ]
    key = (tuple(f.stem for f in others), by_rating, spec)
    cached = ctx.extra.setdefault("pop_cache", {})
    if key not in cached:
        blocks, weights, z = [], [], []
        for f in others:
            data = pickle.loads(f.read_bytes())
            blocks += data["blocks"]
            weights += [1.0 / len(data["blocks"])] * len(data["blocks"])
            z += [(e - 1500) / 400 for e in data["elo"]]
        s = stack(blocks, spec, weights=np.array(weights))
        if by_rating:
            zc = np.array(z)[s.ep_of]
            s.x = np.hstack([s.x, s.x * zc[:, None]])
        cached[key] = fit_weights(s, POOL_LAMBDA)
    w = cached[key]
    if by_rating:
        d = len(w) // 2
        return w[:d] + w[d:] * (ctx.extra["elo_now"] - 1500) / 400
    return w


class LiveInputs:
    """Fit `inner` normally; predict with the inputs live play has (no clock, no time
    control), to measure train/serve skew."""

    def __init__(self, inner):
        self.inner, self.name = inner, f"live({inner.name})"

    def fit(self, train, val):
        self.inner.fit(train, val)

    def predict(self, analyses):
        strip = dict(
            clock_self_s=None,
            clock_oppo_s=None,
            prev_think_s=None,
            time_class=None,
            tc_base_s=None,
            tc_inc_s=None,
        )
        live = [
            dataclasses.replace(a, episode=dataclasses.replace(a.episode, **strip))
            for a in analyses
        ]
        return self.inner.predict(live)


def clean_game(m: dict) -> bool:
    """A game like the ones the twin plays: a human opponent, the standard start, live time."""
    return not (m.get("computer") or m["from_position"] or m["time_class"] == "correspondence")


def scramble(e: DecisionEpisode) -> bool:
    return e.clock_self_s is not None and bool(e.tc_base_s) and e.clock_self_s / e.tc_base_s < 0.05


def filtered(keep: Callable[[Ctx, DecisionEpisode], bool]) -> Callable[[Ctx], object]:
    return lambda ctx: Filtered(product(ctx), lambda e: keep(ctx, e))


VARIANTS: dict[str, Callable[[Ctx], object]] = {
    "maia": lambda ctx: GenericPrior(ctx.prior.model_id),
    "elo": lambda ctx: EloOffset(ctx.prior, ctx.cache),
    "book_elo": lambda ctx: Book(EloOffset(ctx.prior, ctx.cache)),
    "product": product,
    "f_computer": filtered(lambda c, e: not c.meta[e.game_id].get("computer")),
    "f_position": filtered(lambda c, e: not c.meta[e.game_id]["from_position"]),
    "f_corr": filtered(lambda c, e: c.meta[e.game_id]["time_class"] != "correspondence"),
    "f_unrated": filtered(lambda c, e: c.meta[e.game_id]["rated"] != 0),
    "f_scramble": filtered(lambda c, e: not scramble(e)),
    "f_clean": filtered(lambda c, e: clean_game(c.meta[e.game_id])),
    "f_clean_rated": filtered(
        lambda c, e: clean_game(c.meta[e.game_id]) and c.meta[e.game_id]["rated"] != 0
    ),
    "elofix": lambda ctx: product(ctx, min_decisions=3000),
    "elofix_style": lambda ctx: product(ctx, min_decisions=3000, spec=STYLE),
    "elofix1000": lambda ctx: product(ctx, min_decisions=1000),
    "product_live": lambda ctx: LiveInputs(product(ctx)),
    "product_wide": lambda ctx: product(ctx, lambdas=WIDE_LAMBDAS),
    "pop_fixed": lambda ctx: product(
        ctx, center=population(ctx), lambdas=(1e6,), half_lives=(None,)
    ),
    "pop": lambda ctx: product(ctx, center=population(ctx), lambdas=WIDE_LAMBDAS),
    "popz_fixed": lambda ctx: product(
        ctx, center=population(ctx, True), lambdas=(1e6,), half_lives=(None,)
    ),
    "style": lambda ctx: product(ctx, spec=STYLE),
    "pop_style": lambda ctx: product(
        ctx, spec=STYLE, center=population(ctx, spec=STYLE), lambdas=WIDE_LAMBDAS
    ),
    "popz": lambda ctx: product(ctx, center=population(ctx, True), lambdas=WIDE_LAMBDAS),
}


def run_player(conn, s, player: str, args, out: Path, builder, prior, cache) -> None:
    episodes = list(player_episodes(conn, player))
    games, history, test_games = test_and_history(conn, episodes, args.test)
    sizes = [n for n in args.sizes if n <= len(history)]
    if len(history) not in sizes and args.all:
        sizes.append(len(history))
    need = history[-max(sizes) :] if sizes else []
    eps = [e for g in need + test_games for e in games[g]]
    t0 = time.perf_counter()
    analyses = {(a.episode.game_id, a.episode.ply): a for a in builder.analyze(eps, progress=True)}
    cache.commit()
    print(
        f"{player}: analysis {time.perf_counter() - t0:.0f}s, history {len(history)} games",
        flush=True,
    )
    meta = game_meta(conn, [*need, *test_games])
    ctx = Ctx(prior, cache, analyses, meta, {"player": player, "out": out, **args.extra})
    test_an = [analyses[(e.game_id, e.ply)] for g in test_games for e in games[g]]
    choice = [a for a in test_an if a.engine is not None]
    gid = np.array([a.episode.game_id for a in choice])
    keys = [position_key(a.episode.board()) for a in choice]
    clean = np.array([clean_game(meta[a.episode.game_id]) for a in choice])
    for n in sizes:
        hist = [e for g in history[-n:] for e in games[g]]
        split = chronological_split(conn, hist, SplitSpec(val_frac=0.1, test_frac=0.0))
        val = ctx.analyze(split.val)
        ctx.extra["elo_now"] = split.val[-1].self_elo if split.val else split.train[-1].self_elo
        for name in args.variants:
            path = out / f"{player}__{n}__{name}.npz"
            if path.exists() and not args.force:
                continue
            t = time.perf_counter()
            ctx.extra["n"] = n
            model = VARIANTS[name](ctx)
            same = out / f"{player}__{n}__product.npz"
            if isinstance(model, Filtered) and same.exists():
                if all(model.keep(e) for e in [*split.train, *split.val]):
                    path.write_bytes(same.read_bytes())  # nothing filtered: same model
                    print(f"  N={n:5d} {name:22s} = product (nothing filtered)", flush=True)
                    continue
            model.fit(split.train, val)
            if name == "product" and n == max(sizes):
                ctx.extra["elos"] = [
                    a.episode.self_elo
                    for a in ctx.analyze(split.train) + val
                    if a.engine is not None
                ]
                save_pool(ctx, model)
            ex = per_example(model.predict(choice), choice)
            book = Book.build_counts(split.train)
            in_book = np.array([k in book for k in keys])
            params = getattr(model, "params", lambda: {})()
            np.savez(path, nll=ex["nll"], top1=ex["top1"], game=gid, in_book=in_book, clean=clean)
            (out / f"{player}__{n}__{name}.json").write_text(json.dumps(params, default=str))
            print(
                f"  N={n:5d} {name:22s} nll {ex['nll'].mean():.4f} top1 {ex['top1'].mean():.3f}"
                f"  oob nll {ex['nll'][~in_book].mean():.4f}  {time.perf_counter() - t:.0f}s",
                flush=True,
            )


def game_meta(conn, game_ids: Sequence[int]) -> dict[int, dict]:
    """Per-game facts for data-quality filters (raw Lichess/Chess.com fields included)."""
    rows = conn.execute(
        f"SELECT g.id, g.start_fen, g.time_class, g.rated, g.termination,"
        f" g.n_plies, r.kind, r.raw_text FROM games g JOIN raw_games r ON r.id = g.raw_game_id"
        f" WHERE g.id IN ({','.join('?' * len(game_ids))})",
        list(game_ids),
    ).fetchall()
    out = {}
    for gid, fen, tc, rated, term, plies, kind, raw in rows:
        m = {"time_class": tc, "rated": rated, "termination": term, "plies": plies}
        m["from_position"] = not fen.startswith(
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq"
        )
        if kind == "lichess-ndjson":
            rec = json.loads(raw)
            players = rec.get("players", {})
            m["source"] = rec.get("source")
            m["status"] = rec.get("status")
            m["computer"] = rec.get("source") == "ai" or any(
                "aiLevel" in p or (p.get("user") or {}).get("title") == "BOT"
                for p in players.values()
            )
            m["berserk"] = {c: bool(p.get("berserk")) for c, p in players.items()}
        out[gid] = m
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("players", nargs="+")
    ap.add_argument("--home", required=True)
    ap.add_argument("--sizes", default="25,50,100,200,500")
    ap.add_argument("--all", action="store_true", help="also train on the whole history")
    ap.add_argument("--test", type=int, default=150)
    ap.add_argument("--variants", default="maia,elo,book_elo,product")
    ap.add_argument("--speed", default="lite")
    ap.add_argument("--workers", type=int, default=5)
    ap.add_argument("--out", required=True)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--pool", help="players allowed in population priors (default: all saved)")
    args = ap.parse_args()
    args.sizes = [int(x) for x in args.sizes.split(",")]
    args.variants = args.variants.split(",")
    args.extra = {"pool_players": set(args.pool.split(",")) if args.pool else None}
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    s = load_settings(args.home)
    conn = connect(s.db_path)
    prior = Maia3Prior(ensure_asset(s, MAIA3_5M, offline=True), threads=2)
    cache = AnalysisCache(s.analysis_cache_path)
    sf = stockfish_binary(s)
    builder = DecisionBuilder(
        prior, lambda: StockfishEvaluator(sf), cache, preset(args.speed).analysis, args.workers
    )
    try:
        for player in args.players:
            run_player(conn, s, player, args, out, builder, prior, cache)
    finally:
        builder.close()
        cache.commit()


if __name__ == "__main__":
    main()
