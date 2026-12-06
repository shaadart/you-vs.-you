"""Mean test NLL / top-1 per history size for several variants (players with all of them).
Usage: uv run python scripts/research/curve.py DIR v1,v2,... --players p1,p2"""

import argparse
from pathlib import Path

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("dir")
ap.add_argument("variants")
ap.add_argument("--players", required=True)
ap.add_argument("--sizes", default="25,50,100,200,500")
args = ap.parse_args()
d, variants = Path(args.dir), args.variants.split(",")
print("N     players  " + "  ".join(f"{v:>16s}" for v in variants) + "   (NLL / top1)")
for n in map(int, args.sizes.split(",")):
    rows = []
    for p in args.players.split(","):
        files = [d / f"{p}__{n}__{v}.npz" for v in variants]
        if all(f.exists() for f in files):
            rows.append([np.load(f) for f in files])
    if rows:
        cells = []
        for i in range(len(variants)):
            nll = np.mean([r[i]["nll"].mean() for r in rows])
            top1 = np.mean([r[i]["top1"].mean() for r in rows])
            cells.append(f"{nll:.4f} / {top1:.3f}")
        print(f"{n:<5d} {len(rows):7d}  " + "  ".join(f"{c:>16s}" for c in cells))
