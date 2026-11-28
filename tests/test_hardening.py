"""Regressions for the findings in AI_CONTEXTS/BUG_HUNT_FINDINGS.md."""

import hashlib
import os
import sqlite3
from dataclasses import replace

import pytest

from pco import config
from pco.assets import Asset, AssetError, ensure_asset, is_installed, stockfish_binary
from pco.config import file_component, load_settings
from pco.decisions.cache import AnalysisCache
from pco.importers.normalize import NormalizationError, normalize
from pco.personal.profile import profile_dir
from pco.storage import games as repo
from pco.storage.db import connect


@pytest.mark.parametrize(
    "name", ["/tmp/victim", "..", ".", "../up", "a/b", "nul\0byte", "~taken", "x" * 300]
)
def test_a_player_name_cannot_leave_the_profiles_folder(tmp_path, name):
    folder = profile_dir(tmp_path, name)
    assert folder.parent == tmp_path and folder.name.startswith("~")


@pytest.mark.parametrize("name", ["Me", "shaad_pgn-2", "Carlsen, Magnus", "Zoë  X"])
def test_ordinary_player_names_keep_their_folder(tmp_path, name):
    assert profile_dir(tmp_path, name) == tmp_path / name


@pytest.mark.parametrize("name", ["C:x", "a\\b", ".. ", "J.", "con", "LPT1.txt", "a?b"])
def test_windows_only_hazards_are_replaced(monkeypatch, name):
    monkeypatch.setattr(config.os, "name", "nt")
    assert file_component(name).startswith("~")


def test_forgetting_a_hostile_twin_deletes_nothing_outside(tmp_path):
    from test_app import make_library

    victim = tmp_path / "victim"
    victim.mkdir()
    library = make_library(tmp_path / "home")
    library.settings.profiles_dir.mkdir(parents=True)
    for name in (str(victim), ".."):
        library.forget("twin", name, cache=None)
    assert victim.is_dir() and library.settings.profiles_dir.is_dir()


def _pgn(extra: str) -> str:
    headers = "\n".join(filter(None, ['[White "a"]', '[Black "b"]', extra]))
    return f"{headers}\n\n1. e4 e5 *\n"


def test_out_of_range_numbers_become_unknown():
    huge = "9" * 30
    game = normalize(
        "pgn", _pgn(f'[WhiteElo "{huge}"]\n[BlackElo "-1"]\n[TimeControl "{huge}+{huge}"]')
    )
    assert (game.white_elo, game.black_elo, game.tc_base_s, game.tc_inc_s) == (None,) * 4
    assert repo.insert_game(*_raw_row(), game)


def _raw_row():
    conn = connect(":memory:")
    run = repo.start_run(conn, "pgn", "x")
    return conn, repo.store_raw(conn, "pgn", "x", run)


def test_an_overflowing_clock_rejects_only_that_record():
    text = _pgn("").replace("1. e4", f"1. e4 {{[%clk {'9' * 400}:00:00]}}")
    with pytest.raises(NormalizationError):
        normalize("pgn", text)


@pytest.mark.parametrize(
    ("headers", "played_at"),
    [
        ('[Date "2026.99.99"]', None),
        ('[Date "2026.02.30"]', None),
        ('[UTCDate "2026.01.02"]\n[UTCTime "99:00:00"]', "2026-01-02"),
        ('[UTCDate "2026.01.02"]\n[UTCTime "03:04:05"]', "2026-01-02T03:04:05Z"),
    ],
)
def test_impossible_dates_are_not_stored(headers, played_at):
    assert normalize("pgn", _pgn(headers)).played_at == played_at


@pytest.mark.parametrize(
    ("stored", "cutoff"),
    [(["2026-99-99", "2026-03-01"], "2025-03-01"), (["0001-01-01"], ""), ([], "")],
)
def test_recent_cutoff_survives_dates_already_stored(stored, cutoff):
    from types import SimpleNamespace as NS

    from pco.play.twin import TwinService

    service = NS(games=lambda: [NS(played_at=d) for d in stored])
    assert TwinService._recent_cutoff(service) == cutoff


def _asset(tmp_path, **changes) -> Asset:
    src = tmp_path / "src.bin"
    src.write_bytes(b"weights")
    digest = hashlib.sha256(b"weights").hexdigest()
    return replace(Asset("test", src.as_uri(), digest, "x/test.bin"), **changes)


def test_a_replaced_asset_is_refused_offline_and_repaired_online(tmp_path):
    settings = load_settings(tmp_path / "home", env={})
    asset = _asset(tmp_path)
    path = ensure_asset(settings, asset)
    assert is_installed(settings, asset)
    path.write_bytes(b"swapped")  # same length: the digest must notice
    os.utime(path, ns=(1, 1))  # a coarse file clock could leave the time unchanged
    assert not is_installed(settings, asset)
    with pytest.raises(AssetError, match="damaged"):
        ensure_asset(settings, asset, offline=True)
    assert ensure_asset(settings, asset).read_bytes() == b"weights"


def test_a_replaced_engine_is_never_returned(tmp_path, monkeypatch):
    from pco import assets

    settings = load_settings(tmp_path / "home", env={})
    asset = _asset(tmp_path, archive_member="m", member_sha256="0" * 64)
    path = settings.assets_dir / asset.relpath
    path.parent.mkdir(parents=True)
    path.write_bytes(b"evil")
    monkeypatch.setattr(assets, "stockfish_asset", lambda: asset)
    with pytest.raises(AssetError, match="damaged"):
        stockfish_binary(settings)


def test_a_second_importer_cannot_break_storing_a_raw_game(tmp_path):
    first, second = connect(tmp_path / "g.db"), connect(tmp_path / "g.db")
    run = repo.start_run(first, "pgn", "x")
    first.commit()

    class Interleaved:  # the other importer commits just before our first write
        def execute(self, sql, *params):
            if sql.startswith("INSERT"):
                repo.store_raw(second, "pgn", "same", run)
                second.commit()
            return first.execute(sql, *params)

    raw_id = repo.store_raw(Interleaved(), "pgn", "same", run)
    assert [r[0] for r in first.execute("SELECT id FROM raw_games")] == [raw_id]


def test_a_skipped_cache_commit_releases_the_file_lock(tmp_path):
    path = tmp_path / "c.db"
    cache = AnalysisCache(path, busy_timeout=0.05, best_effort=True)
    other = sqlite3.connect(path, timeout=0.05, isolation_level=None)
    other.execute("BEGIN")
    other.execute("SELECT count(*) FROM engine_cache").fetchone()  # holds a read lock
    cache.put_engine("k", "e", 1, [])
    cache.commit()
    other.execute("COMMIT")
    assert cache.skipped_writes == 1 and not cache.conn.in_transaction
    other.execute("BEGIN IMMEDIATE")  # raised "database is locked" before the rollback
    other.execute("COMMIT")
