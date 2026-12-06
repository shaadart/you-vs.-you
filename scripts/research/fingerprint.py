"""Print a player's `pco eval` split fingerprint (70/10/20) without any analysis.
Usage: uv run python scripts/research/fingerprint.py --home DIR PLAYER"""

import argparse

from pco.config import load_settings
from pco.decisions.episodes import player_episodes
from pco.evaluation.splits import chronological_split
from pco.storage.db import connect

ap = argparse.ArgumentParser()
ap.add_argument("player")
ap.add_argument("--home", required=True)
args = ap.parse_args()
conn = connect(load_settings(args.home).db_path)
split = chronological_split(conn, list(player_episodes(conn, args.player)))
print(args.player, split.fingerprint(), split.summary()["games"], split.boundaries, split.excluded)
