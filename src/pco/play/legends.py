"""The preloaded legend bots (Morphy, Capablanca, Tal), bundled with the app.

Each is a full personal profile trained on the legend's public-domain games by
`scripts/legends.py`; the page's guess-the-move positions come from
`scripts/legend_bank.py`. They are read-only and never join the player's library.
"""

from __future__ import annotations

from functools import cache
from importlib.resources import files
from pathlib import Path
from typing import Any

from pco.personal.profile import PersonalProfile

SLUGS = ("morphy", "capablanca", "tal")
NAMES = {"morphy": "Morphy", "capablanca": "Capablanca", "tal": "Tal"}


def _resource(slug: str):
    return files("pco.play").joinpath("legends").joinpath(f"{slug}.json")


def available() -> list[str]:
    return [s for s in SLUGS if _resource(s).is_file()]


@cache
def profile(slug: str) -> PersonalProfile:
    if slug not in SLUGS or not _resource(slug).is_file():
        raise ValueError(f"there is no legend named {slug!r}")
    return PersonalProfile.load(Path(str(_resource(slug))))  # same format checks as a player's


def facts(slug: str) -> dict[str, Any]:
    p = profile(slug)
    first = (p.data.get("first_game") or "")[:4]
    last = (p.data.get("last_game") or "")[:4]
    return {
        "games": sum((p.data.get("games") or {}).values()) or None,
        "period": f"{first}–{last}" if first and last else None,
        "rating": p.elo,
    }


def view(slug: str) -> dict[str, Any]:
    """The game's `version` for a legend: the page names the bot from its id."""
    p = profile(slug)
    return {
        "id": f"bot:{slug}",
        "kind": "legend",
        "label": NAMES[slug],
        "rating": p.elo,
        "games": facts(slug)["games"],
        "basis": f"{NAMES[slug].upper()}'S BOT",
        "period": facts(slug)["period"],
        "signature": None,
    }
