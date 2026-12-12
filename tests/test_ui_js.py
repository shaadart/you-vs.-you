"""Run the play page's JavaScript against DOM stubs (skipped when node is not installed)."""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
PAGE = ROOT / "src" / "pco" / "play" / "static" / "index.html"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_page_flows_against_a_fake_server():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "ui_check.js"), str(PAGE)],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "ui checks passed" in out.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_lesson_rules():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "lesson_check.mjs")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "lesson ok" in out.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_faces():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "face_check.mjs")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "face_check ok" in out.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_cards():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "cards_check.mjs")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "cards_check ok" in out.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_posts():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "posts_check.mjs")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "posts_check ok" in out.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_voice():
    out = subprocess.run(
        ["node", str(ROOT / "tests" / "js" / "voice_check.mjs")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert out.returncode == 0, out.stderr + out.stdout
    assert "voice_check ok" in out.stdout
