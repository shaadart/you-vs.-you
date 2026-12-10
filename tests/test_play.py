"""Game session, opponents and the localhost play server."""

import http.client
import json
import math
import random
import re
import threading
import time
from pathlib import Path

import chess
import pytest
from fakes import FakeEvaluator, FakePrior
from homes import make_library, synthetic_pgn_text

from pco.decisions.cache import AnalysisCache
from pco.importers.normalize import NormalizationError, normalize_pgn
from pco.play import pairing
from pco.play.opponent import MoveChoice, OpponentError, PriorOpponent
from pco.play.server import PlayApp, make_server
from pco.play.session import GENERATED_TAG, GameSession, SessionError
from pco.priors.base import MoveDistribution, PriorError


class UniformPrior:
    """Test double: uniform over legal moves. Not a model of anything."""

    model_id = "test-uniform"

    def predict(self, requests):
        out = []
        for r in requests:
            moves = [m.uci() for m in r.board.legal_moves]
            if not moves:
                raise PriorError("no legal moves")
            out.append(MoveDistribution(self.model_id, {m: -math.log(len(moves)) for m in moves}))
        return out


class FailingPrior:
    model_id = "test-failing"

    def predict(self, requests):
        raise PriorError("model exploded")


class ScriptedOpponent:
    label = "scripted"

    def __init__(self, moves):
        self.moves = list(moves)

    def choose_move(self, board):
        return MoveChoice(self.moves.pop(0), 1.0, (), "script", 0.0)


def random_human(session, rng):
    session.play_human(rng.choice(session.legal_moves()))


def play_out(session, rng, max_plies=600):
    while session.over is None and len(session.board.move_stack) < max_plies:
        if session.human_to_move:
            random_human(session, rng)
        else:
            session.play_opponent()


# ------------------------------------------------------------------ session


@pytest.mark.parametrize("color", [chess.WHITE, chess.BLACK])
def test_complete_game_is_legal_and_terminates(color):
    rng = random.Random(1)
    s = GameSession(PriorOpponent(UniformPrior(), 1500, rng=random.Random(2)), color)
    play_out(s, rng)
    assert s.over is not None and s.legal_moves() == []
    replay = chess.Board()
    for move in s.board.move_stack:
        assert move in replay.legal_moves
        replay.push(move)
    assert len(s.san_moves()) == len(s.board.move_stack)


def test_turn_and_legality_are_enforced():
    s = GameSession(ScriptedOpponent(["e7e5"]), chess.WHITE)
    with pytest.raises(SessionError, match="opponent"):
        s.play_opponent()
    for bad in ["e2e5", "zz", "e7e5"]:
        with pytest.raises(SessionError):
            s.play_human(bad)
    s.play_human("e2e4")
    with pytest.raises(SessionError, match="not your move"):
        s.play_human("d2d4")
    assert s.play_opponent().uci == "e7e5"


def test_checkmate_result():
    s = GameSession(ScriptedOpponent(["e7e5", "d8h4"]), chess.WHITE)
    for human, _ in zip(["f2f3", "g2g4"], range(2), strict=True):
        s.play_human(human)
        s.play_opponent()
    assert (s.over.result, s.over.reason) == ("0-1", "checkmate")
    with pytest.raises(SessionError, match="over"):
        s.play_human("a2a3")


def test_claimable_threefold_repetition_ends_game():
    shuffle = ["g8f6", "f6g8"] * 3
    s = GameSession(ScriptedOpponent(shuffle), chess.WHITE)
    for human in ["g1f3", "f3g1"] * 3:
        if s.over:
            break
        s.play_human(human)
        if not s.over:
            s.play_opponent()
    assert s.over is not None and s.over.result == "1/2-1/2"
    assert s.over.reason == "threefold_repetition"


def test_promotion_requires_explicit_piece():
    s = GameSession(
        ScriptedOpponent(["h2g2"]), chess.WHITE, start_fen="8/P6k/8/8/8/8/7r/K7 w - - 0 1"
    )
    assert {"a7a8q", "a7a8n"} <= set(s.legal_moves())
    with pytest.raises(SessionError):
        s.play_human("a7a8")
    s.play_human("a7a8n")
    assert s.board.piece_at(chess.A8) == chess.Piece(chess.KNIGHT, chess.WHITE)


def test_resignation():
    s = GameSession(ScriptedOpponent([]), chess.BLACK)
    s.resign()
    assert (s.over.result, s.over.reason) == ("1-0", "resignation")


def test_opponent_failure_is_surfaced_and_position_unchanged():
    s = GameSession(PriorOpponent(FailingPrior(), 1500), chess.BLACK)
    with pytest.raises(OpponentError, match="model exploded"):
        s.play_opponent()
    assert s.board.move_stack == [] and s.opponent_to_move


def test_generated_pgn_is_marked_and_refused_by_importer():
    s = GameSession(PriorOpponent(UniformPrior(), 1500, rng=random.Random(0)), chess.WHITE)
    play_out(s, random.Random(0))
    pgn = s.to_pgn()
    assert f'[{GENERATED_TAG} "true"]' in pgn and "not personalized" in pgn
    with pytest.raises(NormalizationError, match="not human evidence"):
        normalize_pgn(pgn)


def test_opponent_label_never_claims_personalization():
    opp = PriorOpponent(UniformPrior(), 1800, temperature=0.5)
    assert "not personalized" in opp.label and "1800" in opp.label


# ------------------------------------------------------------------ server


@pytest.fixture(scope="module")
def server(tmp_path_factory):
    """The app over a fresh home: no games, no Twin (the onboarding state)."""
    library = make_library(tmp_path_factory.mktemp("home"))
    cache = AnalysisCache(library.settings.analysis_cache_path)
    app = PlayApp(library, FakePrior(), FakeEvaluator(), cache, rng=random.Random(3))
    srv = make_server(app, port=0)
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    yield srv, app, library.settings.home
    srv.shutdown()
    srv.server_close()
    app.close()


def call(srv, method, path, body=None, headers=None):
    port = srv.server_address[1]
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=30)
    hdrs = {"Host": f"127.0.0.1:{port}"}
    if body is not None:
        hdrs["Content-Type"] = "application/json"
    hdrs.update(headers or {})
    conn.request(method, path, None if body is None else json.dumps(body), hdrs)
    resp = conn.getresponse()
    data = resp.read()
    conn.close()
    ctype = resp.getheader("Content-Type", "")
    return resp.status, json.loads(data) if ctype.startswith("application/json") else data


def wait_job(srv):
    for _ in range(600):
        _, body = call(srv, "GET", "/api/job")
        if body["job"]["status"] != "running":
            return body["job"]
        time.sleep(0.05)
    raise AssertionError("job did not finish")


def test_server_serves_offline_page(server):
    srv, _, _ = server
    assert call(srv, "GET", "/")[0] == 302  # to the shared app, /app/
    status, page = call(srv, "GET", "/classic")
    assert status == 200 and b"<svg" in page
    assert b"http://" not in page.replace(
        b"http://www.w3.org/2000/svg", b""
    )  # no CDN/remote assets


def test_onboarding_import_build_play_reflect_forget(server):
    """The whole story over HTTP: no games -> PGN -> Twin -> a game -> reflection."""
    srv, app, home = server
    status, h = call(srv, "GET", "/api/home")
    assert status == 200 and h["player"] is None and not h["has_twin"] and h["games"] == 0
    status, body = call(srv, "POST", "/api/new", {"version": "current"})
    assert status == 409 and "no Twin" in body["error"]

    status, body = call(srv, "POST", "/api/import", {"source": "pgn", "pgn": synthetic_pgn_text()})
    assert status == 200 and body["job"]["status"] == "running"
    first = body["job"]["id"]
    # starting again while it runs joins the same work: nothing is duplicated or refused
    status, again = call(srv, "POST", "/api/build", {})
    assert status == 200 and again["joined"] and again["job"]["id"] == first
    status, again = call(srv, "POST", "/api/import", {"source": "accounts"})
    assert status == 200 and again["joined"] and again["job"]["id"] == first
    job = wait_job(srv)
    assert job["status"] == "done" and job["id"] == first, job
    assert job["result"]["found"] == 60 and job["result"]["player"] == "Me"
    assert job["stages"][0] == "FINDING YOUR GAMES" and job["stages"][-1] == "READY"
    assert set(job["plan"]) >= {"REMEMBERING", "FINDING PATTERNS"} and job["meta"]["first"]
    assert job["meta"]["depth"] == "deep"
    assert job["eta"] is None and set(job["durations"]) >= {"REMEMBERING", "FINDING PATTERNS"}
    _, h = call(srv, "GET", "/api/home")
    assert h["player"] == "Me" and h["has_twin"] and h["games"] == 60
    est = h["estimate"]  # a rebuild now: same depth, nothing new; the first build was cold,
    assert est["basis"] == "calibrated"  # so its times can't describe a rebuild
    assert not est["first"] and not est["rereads"] and est["new_decisions"] == 0
    assert est["seconds"] >= 0 and est["decisions"] > 0
    assert h["years"] == ["2025", "2026"] and h["built_games"] == 60 and h["new_games"] == 0

    status, state = call(srv, "POST", "/api/new", {"version": "current", "color": "black"})
    assert status == 200 and state["version"]["label"] == "Current You"
    _, h = call(srv, "GET", "/api/home")
    assert h["game"] == {"version": "Current You", "plies": 0}
    assert state["opponent_to_move"] and "engine" not in json.dumps(state["version"]).lower()
    rng = random.Random(5)
    for _ in range(6):
        if state["opponent_to_move"]:
            status, state = call(srv, "POST", "/api/opponent", {})
            assert status == 200 and state["last_choice"]["san"]
        status, state = call(srv, "POST", "/api/move", {"uci": rng.choice(state["legal_moves"])})
        assert status == 200 and "whisper" in state
    # Opening or updating Settings mid-game leaves the ongoing session untouched.
    assert call(srv, "GET", "/api/settings")[0] == 200
    assert call(srv, "GET", "/api/home")[1]["game"]["plies"] == len(state["san_moves"])
    assert call(srv, "GET", "/api/state")[1]["fen"] == state["fen"]
    assert len(state["positions"]) == len(state["moves"]) + 1 == len(state["san_moves"]) + 1
    assert state["positions"][-1] == state["fen"] and state["moves"][-1] == state["last_move"]
    status, body = call(srv, "GET", "/api/reflection")
    assert status == 409 and "not over" in body["error"]
    call(srv, "POST", "/api/resign", {})
    assert call(srv, "GET", "/api/home")[1]["game"] is None
    status, r = call(srv, "GET", "/api/reflection")
    assert status == 200 and r["outcome"] == "resigned" and r["version"]["id"] == "current"
    assert list((home / "played").glob("*.pgn"))

    status, phone = call(srv, "GET", "/api/twin.json")  # the phone app's file
    assert status == 200 and phone["format"] == "you-vs-you-twin/1" and phone["player"] == "Me"
    assert len(phone["weights"]) == 23 and phone["book"] and "validation" not in phone
    status, portrait = call(srv, "GET", "/api/twin")
    assert status == 200 and portrait["games"] == 60 and portrait["model"]["has_covariance"]
    status, archive = call(srv, "GET", "/api/archive")
    assert [y["year"] for y in archive["years"]] == ["2026", "2025"]
    assert archive["years"][0]["version"] == "current" and archive["years"][0]["now"]

    status, settings = call(srv, "GET", "/api/settings")
    assert status == 200 and settings["prefs"]["speed"] is None and settings["twin"]["built"]
    assert settings["twin"]["depth"] == settings["estimate"]["depth"] == "deep"
    status, _ = call(srv, "POST", "/api/settings", {"speed": "warp"})
    assert status == 409
    status, body = call(srv, "POST", "/api/settings", {"speed": "standard"})
    assert status == 200 and body["prefs"]["speed"] == "standard"
    assert call(srv, "GET", "/api/settings")[1]["estimate"]["depth"] == "standard"
    status, _ = call(srv, "POST", "/api/build", {})
    assert status == 200
    job = wait_job(srv)
    assert job["status"] == "done" and job["meta"]["depth"] == "standard", job
    assert call(srv, "GET", "/api/settings")[1]["twin"]["depth"] == "standard"
    status, body = call(srv, "POST", "/api/settings", {"speed": None})
    assert status == 200 and body["prefs"]["speed"] is None
    estimate = call(srv, "GET", "/api/settings")[1]["estimate"]
    assert estimate["depth"] == "deep" and estimate["rereads"]

    status, body = call(srv, "POST", "/api/forget", {"what": "twin", "confirm": "yes"})
    assert status == 409 and "FORGET" in body["error"]
    status, h = call(srv, "POST", "/api/forget", {"what": "twin", "confirm": "FORGET"})
    assert status == 200 and h["player"] == "Me" and not h["has_twin"] and h["games"] == 60
    assert call(srv, "GET", "/api/twin.json")[0] == 409
    status, h = call(srv, "POST", "/api/forget", {"what": "everything", "confirm": "FORGET"})
    assert status == 200 and h["player"] is None and h["games"] == 0
    assert not (home / "pco.sqlite3").exists() and not (home / "played").exists()


def test_server_rejects_illegal_and_malformed_requests(server):
    srv, _, _ = server
    status, body = call(srv, "POST", "/api/move", {"uci": "e2e5"})
    assert status == 409 and body["error"]
    status, _ = call(srv, "POST", "/api/new", {"color": "purple"})
    assert status == 409
    status, _ = call(srv, "POST", "/api/new", {"temperature": "high"})
    assert status == 409
    status, _ = call(srv, "POST", "/api/import", {"source": "myspace"})
    assert status == 200 and wait_job(srv)["status"] == "failed"
    status, _ = call(srv, "POST", "/api/nope", {})
    assert status == 404


def test_server_blocks_foreign_host_and_non_json_posts(server):
    srv, _, _ = server
    status, _ = call(srv, "GET", "/api/state", headers={"Host": "evil.example:80"})
    assert status == 403
    status, _ = call(srv, "POST", "/api/resign", headers={"Content-Type": "text/plain"}, body=None)
    assert status == 415


# ------------------------------------------------------------------ real prior


@pytest.mark.assets
def test_maia_opponent_plays_complete_legal_game(maia3_prior):
    s = GameSession(PriorOpponent(maia3_prior, 1500, rng=random.Random(7)), chess.WHITE)
    play_out(s, random.Random(7), max_plies=300)
    choices = [c for c in s.choices if c is not None]
    assert choices and all(0 < c.probability <= 1 for c in choices)
    assert all(c.source.startswith("maia3-5m") for c in choices)


@pytest.mark.assets
def test_maia_sampling_is_reproducible_with_seed(maia3_prior):
    def moves(seed):
        s = GameSession(PriorOpponent(maia3_prior, 1500, rng=random.Random(seed)), chess.WHITE)
        for _ in range(6):
            s.play_human(sorted(s.legal_moves())[0])  # deterministic human
            s.play_opponent()
        return [c.uci for c in s.choices if c]

    assert moves(11) == moves(11)


def test_server_serves_only_bundled_fonts(server):
    srv, _, _ = server
    status, body = call(srv, "GET", "/static/fonts/newsreader.woff2")
    assert status == 200 and body[:4] == b"wOF2"
    for path in (
        "/static/fonts/../index.html",
        "/static/fonts/OFL-Newsreader.txt",
        "/static/fonts/missing.woff2",
        "/static/index.html",
    ):
        assert call(srv, "GET", path)[0] == 404, path


def test_page_uses_no_remote_resources(server):
    srv, _, _ = server
    _, page = call(srv, "GET", "/classic")
    text = page.decode()
    assert "/static/fonts/" in text
    app = Path(__file__).parents[1] / "src/pco/play/static/app"
    shared = [
        p.read_text(encoding="utf-8")
        for p in app.iterdir()
        # cloud.js talks to Firestore only on the phone (publishing, and opening a shared bot),
        # and names the share-link host (hosting/): no page resource comes from either
        if p.suffix in (".html", ".js", ".css") and p.name != "cloud.js"
    ]
    cloud = (app / "cloud.js").read_text(encoding="utf-8")
    assert set(re.findall(r"https://[\w.-]+", cloud)) == {
        "https://firestore.googleapis.com",
        "https://PROJECT.web.app",
    }
    assert "`https://${config.projectId}.web.app/b/${id}`" in cloud
    assert any('url("fonts/' in t for t in shared)
    for t in (text, *shared):
        for remote in ("https://", "fonts.googleapis", "cdn."):
            assert remote not in t


def test_page_never_calls_the_twin_a_machine():
    """Visible words (markup text, outside scripts and styles) say "you", not AI/bot/engine."""
    page = (Path(__file__).parent.parent / "src/pco/play/static/index.html").read_text(
        encoding="utf-8"
    )
    visible = re.sub(r"<(script|style)>.*?</\1>", "", page, flags=re.S)
    visible = re.sub(r"<[^>]+>", " ", visible)
    assert "What do you want to do with yourself?" in visible and "SHOW ME YOUR CHESS." in visible
    assert not re.search(r"\b(ai|bot|engine|computer)\b", visible, flags=re.I)


def test_phone_app_reads_the_exported_twin_format():
    """The phone app (mobile/) checks Twin files against the same format and feature count."""
    from pco.personal.features import BASE_FEATURES
    from pco.personal.profile import PHONE_TWIN_FORMAT

    js = (Path(__file__).parents[1] / "mobile" / "src" / "twinfile.js").read_text()
    assert f'TWIN_FORMAT = "{PHONE_TWIN_FORMAT}"' in js
    assert f"t.weights.length !== {len(BASE_FEATURES)}" in js


# ---------------------------------------------------------------- the shared app (static/app)
def test_shared_app_is_served_with_its_files_only(server):
    srv, _, _ = server
    status, page = call(srv, "GET", "/app/")
    assert status == 200 and b'<script type="module" src="main.js">' in page
    assert b"http://" not in page.replace(b"http://www.w3.org/2000/svg", b"")
    for path in (
        "/app/main.js",
        "/app/app.css",
        "/app/legends/morphy.bank.json",
        "/app/fonts/newsreader.woff2",
    ):
        assert call(srv, "GET", path)[0] == 200, path
    for path in (
        "/app/../server.py",
        "/app/legends/../main.js",
        "/app/local.js/../index.html",
        "/app/x.py",
    ):
        assert call(srv, "GET", path)[0] == 404, path


def test_shared_app_page_allows_only_its_own_scripts(server):
    srv, _, _ = server
    port = srv.server_address[1]
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=30)
    conn.request("GET", "/app/", headers={"Host": f"127.0.0.1:{port}"})
    csp = conn.getresponse().getheader("Content-Security-Policy")
    conn.close()
    assert (
        "script-src 'self'" in csp and "unsafe-eval" not in csp and "frame-ancestors 'none'" in csp
    )


def test_lesson_progress_round_trips_and_is_bounded(server):
    srv, _, home = server
    assert call(srv, "GET", "/api/progress") == (200, {"progress": None})
    p = {
        "version": 1,
        "days": ["2026-12-07"],
        "legends": {"tal": {"answers": [1, 0.5], "next": 2, "lessons": 1}},
    }
    assert call(srv, "POST", "/api/progress", {"progress": p}) == (200, {"progress": p})
    assert call(srv, "GET", "/api/progress") == (200, {"progress": p})
    assert json.loads((home / "progress.json").read_text()) == p
    assert call(srv, "POST", "/api/progress", {"progress": [1]})[0] == 409
    assert call(srv, "POST", "/api/progress", {"progress": {"x": "y" * 300_000}})[0] == 409


def test_a_legend_can_be_played_without_a_twin_of_your_own(server, monkeypatch):
    from dataclasses import replace

    from pco.play import legends

    srv, app, _ = server
    real = legends.profile
    # the real legend refuses the fake model (a profile only plays with the model it was fit on)
    status, s = call(srv, "POST", "/api/new", {"bot": "tal", "color": "white"})
    assert status == 409 and "retrain" in s["error"]
    monkeypatch.setattr(
        legends,
        "profile",
        lambda slug: replace(real(slug), prior_model="fake-prior@1", engine_id="fake-engine@1"),
    )
    status, h = call(srv, "GET", "/api/home")
    assert set(h["legends"]) == {"morphy", "capablanca", "tal"}
    assert h["legend_facts"]["morphy"]["games"] == 211
    status, s = call(srv, "POST", "/api/new", {"bot": "morphy", "color": "black"})
    assert status == 200, s
    assert s["version"]["id"] == "bot:morphy" and s["version"]["kind"] == "legend"
    status, s = call(srv, "POST", "/api/opponent", {})
    assert status == 200 and len(s["moves"]) == 1
    status, s = call(srv, "POST", "/api/move", {"uci": s["legal_moves"][0]})
    assert status == 200 and s["whisper"] is None  # whispers speak only of your own games
    assert call(srv, "POST", "/api/new", {"bot": "nobody", "color": "white"})[0] == 409


def test_someone_elses_games_need_a_lichess_name(server):
    srv, _, _ = server
    body = {"source": "chesscom", "username": "x", "as_player": "someone"}
    assert call(srv, "POST", "/api/import", body)[0] == 409
    body = {"source": "lichess", "username": "x", "as_player": "../etc"}
    assert call(srv, "POST", "/api/import", body)[0] == 409


def test_someone_elses_bot_is_listed_and_played_but_never_becomes_you(server):
    srv, app, _ = server
    call(srv, "POST", "/api/import", {"source": "pgn", "pgn": synthetic_pgn_text()})
    assert wait_job(srv)["status"] == "done"
    # a friend's games, as their own player (the app does this for a Lichess name)
    friend = synthetic_pgn_text(seed=11).replace('"Me"', '"Friend"')
    app.library.import_games(lambda *a: None, "friend", "pgn", "Friend", friend)
    app.library.build(lambda *a: None, "friend", app.cache)
    _, h = call(srv, "GET", "/api/home")
    assert h["player"] == "Me" and [o["name"] for o in h["others"]] == ["friend"]
    status, s = call(srv, "POST", "/api/new", {"bot": "player:friend", "color": "white"})
    assert status == 200, s
    assert s["version"]["kind"] == "player" and s["version"]["label"] == "friend"
    status, s = call(srv, "POST", "/api/move", {"uci": "e2e4"})
    assert status == 200 and s["whisper"] is None
    assert call(srv, "POST", "/api/new", {"bot": "player:Me", "color": "white"})[0] == 409
    assert call(srv, "POST", "/api/new", {"bot": "player:nobody", "color": "white"})[0] == 409
    _, h = call(srv, "GET", "/api/home")
    assert h["player"] == "Me"


def test_pairing_is_off_until_started_and_exposes_only_bots(server):
    import http.client as hc

    srv, app, _ = server
    call(srv, "POST", "/api/import", {"source": "pgn", "pgn": synthetic_pgn_text()})
    assert wait_job(srv)["status"] == "done"
    assert call(srv, "GET", "/api/pairing")[1]["open"] is False
    view = call(srv, "POST", "/api/pairing", {"open": True})[1]
    # the phone's camera pairs from a QR of the app link; the code rides in the fragment
    assert view["qr"].startswith("<svg") and 'stroke="currentColor"' in view["qr"]
    assert f"#a={view['address']}&c={view['code']}" in pairing.PAIR_URL.format(
        address=view["address"], code=view["code"]
    )
    assert view["open"] and len(view["code"]) == 6
    port = app.pairing.server.server_address[1]

    def lan(method, path, body=None, token=None):
        conn = hc.HTTPConnection("127.0.0.1", port, timeout=10)
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        if body is not None:
            headers["Content-Type"] = "application/json"
        conn.request(method, path, None if body is None else json.dumps(body), headers)
        r = conn.getresponse()
        out = (r.status, json.loads(r.read()))
        conn.close()
        return out

    assert lan("GET", "/pair/bots")[0] == 401  # nothing without the token
    assert lan("POST", "/pair", {"code": "WRONG1"})[0] == 403
    status, body = lan("POST", "/pair", {"code": view["code"].lower()})
    assert status == 200
    token = body["token"]
    assert lan("POST", "/pair", {"code": view["code"]})[0] == 403  # a code works once
    status, body = lan("GET", "/pair/bots", token=token)
    assert status == 200 and body["bots"][0] == {
        "name": "Me",
        "kind": "you",
        "rating": body["bots"][0]["rating"],
        "games": 60,
    }
    status, twin = lan("GET", "/pair/bot/Me", token=token)
    assert status == 200 and twin["format"] == "you-vs-you-twin/1"
    for path in ("/api/home", "/api/settings", "/pair/bot/..%2Fx", "/api/twin.json"):
        assert lan("GET", path, token=token)[0] == 404, path
    assert lan("POST", "/api/forget", {"what": "everything", "confirm": "FORGET"}, token)[0] == 404
    assert (
        lan("POST", "/pair/build", {"source": "chesscom", "username": "someone"}, token)[0] == 409
    )
    call(srv, "POST", "/api/pairing", {"open": False})
    assert app.pairing.server is None


def test_pairing_closes_after_ten_wrong_codes(server):
    _, app, _ = server
    app.pairing.start(port=0)
    for _ in range(10):
        with pytest.raises(PermissionError):
            app.pairing.redeem("AAAAAA")
    good = app.pairing.code
    assert good is None  # the code is gone; the right one no longer helps
    app.pairing.stop()


def test_faces_round_trip_and_are_bounded(server):
    srv, _, home = server
    assert call(srv, "GET", "/api/faces") == (200, {"faces": {}})
    f = {"you": {"v": 1, "ink": "#191816", "ground": "#F3F0E9", "accent": "#E2412B", "parts": {}}}
    assert call(srv, "POST", "/api/faces", {"faces": f}) == (200, {"faces": f})
    assert call(srv, "GET", "/api/faces") == (200, {"faces": f})
    assert json.loads((home / "faces.json").read_text()) == f
    assert call(srv, "POST", "/api/faces", {"faces": "x"})[0] == 409
    assert call(srv, "POST", "/api/faces", {"faces": {"x": "y" * 200_000}})[0] == 409
    photo = "data:image/jpeg;base64,/9j/AA=="
    f["you"]["photo"] = photo
    assert call(srv, "POST", "/api/faces", {"faces": f}) == (200, {"faces": f})
    assert call(srv, "GET", "/api/faces") == (200, {"faces": f})
    assert (
        call(srv, "POST", "/api/faces", {"faces": {"player:someone": {"photo": photo}}})[0] == 409
    )
    assert (
        call(srv, "POST", "/api/faces", {"faces": {"you": {"photo": "https://host/p.jpg"}}})[0]
        == 409
    )
    assert call(srv, "GET", "/api/faces") == (200, {"faces": f})


def test_avatar_comes_only_from_chesscom_images():
    import io

    from pco.play.server import SessionError, fetch_avatar

    class Resp(io.BytesIO):
        def __init__(self, body, ctype):
            super().__init__(body)
            self.headers = {"Content-Type": ctype}

    def opener_for(avatar, ctype="image/png", body=b"\x89PNG"):
        seen = []

        def opener(req, timeout):
            seen.append(req.full_url)
            if "api.chess.com" in req.full_url:
                return Resp(json.dumps({"avatar": avatar}).encode(), "application/json")
            return Resp(body, ctype)

        return opener, seen

    opener, seen = opener_for("https://images.chesscom.com/uploads/v1/user/1.png")
    assert fetch_avatar("Some.One!", opener) == "data:image/png;base64,iVBORw=="
    assert seen[0].endswith("/player/someone")
    for bad in ("https://evil.example/x.png", "http://images.chesscom.com/x.png", None):
        with pytest.raises(SessionError):
            fetch_avatar("x", opener_for(bad)[0])
    with pytest.raises(SessionError):
        fetch_avatar("x", opener_for("https://images.chesscom.com/x", "text/html")[0])
    big = opener_for("https://images.chesscom.com/x", "image/png", b"0" * (2 * 1024 * 1024 + 1))[0]
    with pytest.raises(SessionError):
        fetch_avatar("x", big)
