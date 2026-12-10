"""Offline unit tests: configuration, asset verification, distribution utilities."""

import hashlib
import math
import random
from dataclasses import replace
from unittest.mock import Mock

import chess
import onnxruntime as ort
import pytest

from pco.assets import Asset, AssetError, ensure_asset, stockfish_binary
from pco.config import load_settings
from pco.priors.base import MoveDistribution, PriorError, PriorRequest
from pco.priors.maia3 import Maia3Prior, history_boards


def test_settings_resolution_order(tmp_path):
    env = {"PCO_HOME": str(tmp_path / "envhome"), "PCO_MODEL_THREADS": "2"}
    assert load_settings(env=env).home == tmp_path / "envhome"
    assert load_settings(tmp_path / "arg", env=env).home == tmp_path / "arg"
    s = load_settings(env=env)
    assert s.model_threads == 2
    assert s.db_path.parent == s.assets_dir.parent == s.home


def test_cuda_uses_separate_prior_cache_and_rejects_silent_fallback(tmp_path, monkeypatch):
    model = tmp_path / "maia.onnx"
    model.write_bytes(b"test weights")
    cuda = "CUDAExecutionProvider"
    cpu = "CPUExecutionProvider"
    session = Mock()
    make_session = Mock(return_value=session)
    monkeypatch.setattr(ort, "InferenceSession", make_session)
    monkeypatch.setattr(ort, "get_available_providers", lambda: [cpu])
    monkeypatch.setattr(ort, "preload_dlls", Mock(), raising=False)
    cpu_prior = Maia3Prior(model)
    device = load_settings(env={"PCO_TRAIN_DEVICE": "cuda"}).train_device
    with pytest.raises(PriorError, match="requires onnxruntime-gpu"):
        Maia3Prior(model, device=device)

    monkeypatch.setattr(ort, "get_available_providers", lambda: [cuda, cpu])
    session.get_providers.return_value = [cpu]
    with pytest.raises(PriorError, match="CUDA initialization failed"):
        Maia3Prior(model, device=device)

    session.get_providers.return_value = [cuda, cpu]
    gpu_prior = Maia3Prior(model, device=device)
    assert make_session.call_args.kwargs["providers"] == [(cuda, {"use_tf32": "0"}), cpu]
    session.disable_fallback.assert_called_once()
    request = PriorRequest(chess.Board(), 1500, 1500)
    assert cpu_prior.model_id == gpu_prior.model_id
    assert cpu_prior.input_key(request).startswith("k3|")
    assert gpu_prior.input_key(request) != cpu_prior.input_key(request)


def _local_asset(tmp_path, payload: bytes, sha: str | None = None) -> Asset:
    src = tmp_path / "src.bin"
    src.write_bytes(payload)
    return Asset(
        name="test",
        url=src.as_uri(),
        sha256=sha or hashlib.sha256(payload).hexdigest(),
        relpath="x/test.bin",
    )


def test_ensure_asset_downloads_verifies_and_reuses(tmp_path):
    settings = load_settings(tmp_path / "home", env={})
    asset = _local_asset(tmp_path, b"weights")
    path = ensure_asset(settings, asset)
    assert path.read_bytes() == b"weights"
    (tmp_path / "src.bin").unlink()  # second call must not touch the network/source
    assert ensure_asset(settings, asset, offline=True) == path


def test_ensure_asset_rejects_checksum_mismatch(tmp_path):
    settings = load_settings(tmp_path / "home", env={})
    asset = _local_asset(tmp_path, b"tampered", sha="0" * 64)
    with pytest.raises(AssetError, match="checksum"):
        ensure_asset(settings, asset)
    assert not (settings.assets_dir / asset.relpath).exists()


def test_ensure_asset_offline_missing(tmp_path):
    settings = load_settings(tmp_path / "home", env={})
    with pytest.raises(AssetError, match="pco setup"):
        ensure_asset(settings, _local_asset(tmp_path, b"x"), offline=True)


def test_an_archive_shipped_in_the_app_installs_offline_untouched(tmp_path, monkeypatch):
    import hashlib
    import io
    import os
    import tarfile

    from pco.assets import Asset

    engine = b"\xcf\xfa\xed\xfe universal engine bytes"
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        info = tarfile.TarInfo("stockfish/stockfish-macos-universal")
        info.size = len(engine)
        tar.addfile(info, io.BytesIO(engine))
    shipped = tmp_path / "app" / "archives" / "sf.tar.gz"
    shipped.parent.mkdir(parents=True)
    shipped.write_bytes(buf.getvalue())
    monkeypatch.setenv("PCO_BUNDLED_ASSETS", str(tmp_path / "app"))
    asset = Asset(
        name="sf",
        url="https://example.invalid/releases/sf.tar.gz",  # never fetched
        sha256=hashlib.sha256(buf.getvalue()).hexdigest(),
        relpath="engines/sf/stockfish",
        archive_member="stockfish/stockfish-macos-universal",
    )
    settings = load_settings(tmp_path / "home", env={})
    path = ensure_asset(settings, asset, offline=True)
    assert path == settings.assets_dir / asset.relpath
    assert path.read_bytes() == engine  # byte for byte
    assert os.name == "nt" or os.access(path, os.X_OK)


def test_stockfish_override_must_exist(tmp_path):
    settings = replace(load_settings(tmp_path, env={}), stockfish_path=tmp_path / "nope")
    with pytest.raises(AssetError, match="PCO_STOCKFISH"):
        stockfish_binary(settings)


def _dist(probs: dict[str, float]) -> MoveDistribution:
    return MoveDistribution("test", {m: math.log(p) for m, p in probs.items()})


def test_distribution_top_and_prob():
    d = _dist({"e2e4": 0.5, "d2d4": 0.3, "g1f3": 0.2})
    assert [m for m, _ in d.top(2)] == ["e2e4", "d2d4"]
    assert d.prob("g1f3") == pytest.approx(0.2)
    assert d.prob("a2a3") == 0.0


def test_distribution_sampling_matches_probabilities():
    d = _dist({"a": 0.7, "b": 0.2, "c": 0.1})
    rng = random.Random(0)
    n = 20_000
    counts = {m: 0 for m in "abc"}
    for _ in range(n):
        counts[d.sample(rng)] += 1
    for m, p in [("a", 0.7), ("b", 0.2), ("c", 0.1)]:
        assert counts[m] / n == pytest.approx(p, abs=0.015)
    assert d.sample(rng, temperature=0) == "a"


def test_history_boards_oldest_first_and_bounded():
    board = chess.Board()
    for san in ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7"]:
        board.push_san(san)
    hist = history_boards(board, limit=8)
    assert len(hist) == 8
    assert hist[-1].fen() == board.fen()
    assert all(not b.move_stack for b in hist)
    assert len(history_boards(chess.Board(), limit=8)) == 1


def test_parse_uci_info_lines():
    from pco.analysis.stockfish import MATE_CP, parse_info

    mpv, ev = parse_info("info depth 12 seldepth 18 multipv 2 score cp -37 nodes 9000 pv e7e5 g1f3")
    assert (mpv, ev.uci, ev.cp, ev.mate, ev.depth) == (2, "e7e5", -37, None, 12)
    _, mate_for = parse_info("info depth 5 score mate 3 pv d1h5 g7g6")
    _, mate_against = parse_info("info depth 5 multipv 1 score mate -2 pv a2a3")
    assert (mate_for.cp, mate_for.mate) == (MATE_CP - 3, 3)
    assert (mate_against.cp, mate_against.mate) == (-MATE_CP + 2, -2)
    _, bound = parse_info("info depth 9 score cp 20 lowerbound nodes 10 pv e2e4")
    assert (bound.uci, bound.cp) == ("e2e4", 20)
    assert parse_info("info string NNUE evaluation using nn.nnue") is None
    assert parse_info("info depth 1 currmove e2e4 currmovenumber 1") is None


def test_speed_presets_share_the_model_and_differ_only_in_budget():
    from pco.presets import PRESETS, preset

    assert set(PRESETS) == {"lite", "standard", "deep"}
    nodes = [preset(n).analysis.nodes for n in ("lite", "standard", "deep")]
    assert nodes == sorted(nodes)  # monotone budgets
    assert all(p.est_decisions_per_s > 0 for p in PRESETS.values())
    with pytest.raises(ValueError, match="unknown speed preset"):
        preset("turbo")


def test_quickstart_requires_an_account(tmp_path, capsys):
    from pco.cli import main

    assert main(["--home", str(tmp_path), "quickstart"]) == 2
    assert "--chesscom" in capsys.readouterr().err


def test_doctor_summarizes_local_data(tmp_path, capsys):
    from pathlib import Path

    from pco.cli import _print_data_summary, main

    pgn = Path(__file__).parent / "fixtures" / "games.pgn"
    main(["--home", str(tmp_path), "import", "pgn", str(pgn), "--username", "Alice"])
    capsys.readouterr()
    _print_data_summary(load_settings(tmp_path))
    out = capsys.readouterr().out
    assert "player Alice: 4 games" in out
