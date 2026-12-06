"""Paired comparison of two bench.py variants, per player and pooled across players.

Delta = metric(A) - metric(B) on the same test decisions (lower NLL is better). Per
player: mean with a 95% CI from resampling whole test games. Pooled: the equal-weight
mean of per-player means; its CI resamples games within every player (players fixed).
Usage: uv run python scripts/research/meta.py DIR A B [--players p1,p2|--group dev]
       [--metric nll] [--sizes 25,50]
"""

import argparse
import json
from collections import defaultdict
from pathlib import Path

import numpy as np

COHORTS = [Path(__file__).with_name(n) for n in ("cohort.json", "cohort2.json", "cohort3.json")]


def load(d: Path, player: str, n: int, variant: str):
    path = d / f"{player}__{n}__{variant}.npz"
    return np.load(path) if path.exists() else None


def game_sums(diff: np.ndarray, game: np.ndarray):
    _, inv = np.unique(game, return_inverse=True)
    return np.bincount(inv, weights=diff), np.bincount(inv).astype(float)


def compare(d: Path, a: str, b: str, players, sizes, metric: str, subset: str, n_boot=2000):
    rng = np.random.default_rng(0)
    rows = []
    for n in sizes:
        per = []
        for p in players:
            ea, eb = load(d, p, n, a), load(d, p, n, b)
            if ea is None or eb is None:
                continue
            mask = np.ones(len(ea["nll"]), bool)
            if subset == "oob":
                mask = ~eb["in_book"]
            elif subset == "book":
                mask = eb["in_book"]
            elif subset == "clean":
                mask = eb["clean"]
            diff = (ea[metric] - eb[metric])[mask]
            if len(diff) == 0:
                continue
            sums, counts = game_sums(diff, eb["game"][mask])
            idx = rng.integers(0, len(sums), size=(n_boot, len(sums)))
            boots = sums[idx].sum(1) / counts[idx].sum(1)
            per.append((p, float(diff.mean()), np.percentile(boots, [2.5, 97.5]), boots))
        if not per:
            continue
        pooled = np.mean([x[3] for x in per], axis=0)
        mean = float(np.mean([x[1] for x in per]))
        lo, hi = np.percentile(pooled, [2.5, 97.5])
        better = sum(x[2][1] < 0 for x in per)
        worse = sum(x[2][0] > 0 for x in per)
        rows.append(
            {
                "n": n,
                "players": len(per),
                "pooled": mean,
                "ci95": [float(lo), float(hi)],
                "sig_better": better,
                "sig_worse": worse,
                "per_player": {x[0]: [round(x[1], 5), [round(v, 5) for v in x[2]]] for x in per},
            }
        )
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dir")
    ap.add_argument("a")
    ap.add_argument("b")
    ap.add_argument("--players")
    ap.add_argument(
        "--group",
        help="dev | confirm (cohort.json) | confirm2 (cohort2.json) | world (cohort3.json)",
    )
    ap.add_argument("--metric", default="nll")
    ap.add_argument("--subset", default="all", choices=["all", "oob", "book", "clean"])
    ap.add_argument("--sizes")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()
    d = Path(args.dir)
    found = defaultdict(set)
    for f in d.glob("*.npz"):
        p, n, v = f.stem.split("__")
        found[p].add(int(n))
    if args.players:
        players = args.players.split(",")
    elif args.group:
        players = [r[1] for c in COHORTS for r in json.loads(c.read_text()) if r[0] == args.group]
    else:
        players = sorted(found)
    sizes = (
        [int(x) for x in args.sizes.split(",")]
        if args.sizes
        else sorted({n for p in players for n in found.get(p, ())})
    )
    print(f"{args.a} - {args.b}  [{args.metric}, {args.subset}]")
    for r in compare(d, args.a, args.b, players, sizes, args.metric, args.subset):
        print(
            f"N={r['n']:5d} players={r['players']:2d} pooled {r['pooled']:+.4f}"
            f" [{r['ci95'][0]:+.4f},{r['ci95'][1]:+.4f}]  sig better {r['sig_better']}"
            f" / worse {r['sig_worse']}"
        )
        if args.verbose:
            for p, (m, ci) in r["per_player"].items():
                print(f"    {p:22s} {m:+.4f} [{ci[0]:+.4f},{ci[1]:+.4f}]")


if __name__ == "__main__":
    main()
