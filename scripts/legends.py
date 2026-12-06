"""Build the preloaded legend bots (Morphy, Capablanca, Tal) from public PGN collections.

Reproducible and read-only with respect to the owner's data: everything happens in a
scratch home (default `.pco/legends/home`) whose `assets/` links to the installed assets.

    uv run python scripts/legends.py prepare            # PGNs with Elo tags
    uv run python scripts/legends.py build [--pilot 20] # import, train, export each legend

Sources (pgnmentor.com player files, sha256 of the zip as downloaded 2026-12-07):
  Morphy.zip      0fbc42563014f6467a0ce7356d23cfb50ddc6a35b72a4f84b3030240caaaf93e
  Capablanca.zip  feed0a7fd1c9101b02ea6b867110f60223abd27460105507983eb02c6d36067a
  Tal.zip         4fef900575a39450bfe953fd60ede363c2d72994fdf388494374d68708588afd

Pre-Elo games get a fixed historical estimate for the legend (Chessmetrics-style peak
estimates, rounded); an opponent without a rating falls back to the legend's own
(the importer's rule), so no opponent rating is invented. Partial dates (1858.??.??) get
month and day 01: the importer keeps only full dates, and training orders by date.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

import chess.pgn

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / ".pco" / "legends"

# slug: (pgn file, name in the PGN, Elo for games without one)
LEGENDS = {
    "morphy": ("Morphy.pgn", "Morphy, Paul", 2500),
    "capablanca": ("Capablanca.pgn", "Capablanca, Jose Raul", 2650),
    "tal": ("Tal.pgn", "Tal, Mihail", 2600),
}


def prepare(src: Path, out: Path, pilot: int | None) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for slug, (fname, name, elo) in LEGENDS.items():
        kept = 0
        with (
            (src / fname).open(encoding="latin-1") as fin,
            (out / f"{slug}.pgn").open("w", encoding="utf-8") as fout,
        ):
            while (game := chess.pgn.read_game(fin)) is not None:
                h = game.headers
                for side in ("White", "Black"):
                    h[side] = h.get(side, "").strip()
                if name not in (h["White"], h["Black"]):
                    continue
                y, m, d = (h.get("Date", "????.??.??").split(".") + ["??", "??"])[:3]
                if not y.isdigit():
                    continue  # undated: training orders games by date
                h["Date"] = f"{y}.{m if m.isdigit() else '01'}.{d if d.isdigit() else '01'}"
                side = "White" if h["White"] == name else "Black"
                if not h.get(f"{side}Elo", "").strip().isdigit():
                    h[f"{side}Elo"] = str(elo)
                for k in ("WhiteElo", "BlackElo"):
                    if not h.get(k, "").strip().isdigit():
                        del h[k]
                print(game, file=fout, end="\n\n")
                kept += 1
                if pilot and kept >= pilot:
                    break
        print(f"{slug}: {kept} games")


def pco(home: Path, *args: str) -> None:
    cmd = ["uv", "run", "pco", "--home", str(home), *args]
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=ROOT)


def build(home: Path, pgn: Path, out: Path, workers: int, only: list[str]) -> None:
    home.mkdir(parents=True, exist_ok=True)
    assets = home / "assets"
    if not assets.exists():
        assets.symlink_to(Path.home() / ".local/share/pco/assets")
    out.mkdir(parents=True, exist_ok=True)
    for slug, (_, name, _) in LEGENDS.items():
        if only and slug not in only:
            continue
        pco(home, "import", "pgn", str(pgn / f"{slug}.pgn"), "--username", name, "--player", slug)
        pco(home, "train", slug, "--workers", str(workers), "--speed", "lite")
        pco(home, "export-twin", slug, "--out", str(out / f"{slug}.json"))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("step", choices=["prepare", "build"])
    ap.add_argument("--base", type=Path, default=BASE)
    ap.add_argument("--pilot", type=int, help="only the first N games of each legend")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--only", nargs="*", default=[])
    a = ap.parse_args()
    tag = f"pilot{a.pilot}" if a.pilot else "full"
    if a.step == "prepare":
        prepare(a.base / "src", a.base / f"pgn-{tag}", a.pilot)
    else:
        build(
            a.base / f"home-{tag}", a.base / f"pgn-{tag}", a.base / f"out-{tag}", a.workers, a.only
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
