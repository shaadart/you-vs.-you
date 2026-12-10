"""Regression tests for security and concurrency fixes across backend, importers, and pairing."""

from __future__ import annotations

import http.client as hc
import json
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import pytest

from pco.importers.http import HttpError, UrllibHttp, _SafeRedirectHandler
from pco.importers.sources import SourceError, chesscom_records, lichess_records
from pco.play.library import Library, LibraryError
from pco.play.server import PlayApp, fetch_avatar, make_server
from pco.play.session import SessionError
from pco.updates import newer_release


class _FakeHttp:
    def __init__(self, responses):
        self.responses = responses
        self.calls: list[str] = []

    def get_json(self, url, headers=None):
        self.calls.append(url)
        return self.responses[url]

    def get_lines(self, url, headers=None):
        self.calls.append(url)
        return iter(self.responses.get(url, []))


def test_http_rejects_non_https_and_strips_auth_on_cross_origin_redirect():
    http = UrllibHttp(retries=0, backoff_s=0)
    with pytest.raises(HttpError, match="HTTPS"):
        http.get_json("file:///etc/passwd")
    with pytest.raises(HttpError, match="HTTPS"):
        http.get_json("http://127.0.0.1:8766/pair")

    handler = _SafeRedirectHandler()
    req = urllib.request.Request(
        "https://lichess.org/api/games/user/alice",
        headers={"Authorization": "Bearer secret-token"},
    )
    with pytest.raises(urllib.error.URLError, match="HTTPS"):
        handler.redirect_request(req, None, 302, "Found", {}, "http://evil.example/steal")

    redirected = handler.redirect_request(
        req, None, 302, "Found", {}, "https://other.example/redirect"
    )
    assert redirected is not None
    assert not any(k.lower() == "authorization" for k in redirected.headers)
    assert not any(k.lower() == "authorization" for k in redirected.unredirected_hdrs)


def test_http_wraps_incomplete_read_into_http_error():
    class _BrokenResp:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            raise hc.IncompleteRead(b"partial")

    http = UrllibHttp(retries=0, opener=lambda req, timeout: _BrokenResp())
    with pytest.raises(HttpError):
        http.get_json("https://api.chess.com/pub/player/alice")


def test_sources_reject_username_traversal_and_untrusted_archive_urls():
    fake = _FakeHttp(
        {
            "https://api.chess.com/pub/player/alice/games/archives": {
                "archives": [
                    "file:///etc/passwd",
                    "http://127.0.0.1:8765/api/home",
                    "https://evil.example/pub/player/alice/games/2026/01",
                    "https://api.chess.com:8443/pub/player/alice/games/2026/01",
                    "https://api.chess.com/pub/player/alice/games/2026/01",
                ]
            },
            "https://api.chess.com/pub/player/alice/games/2026/01": {"games": []},
        }
    )
    with pytest.raises(SourceError):
        list(lichess_records(fake, "../../account"))
    with pytest.raises(SourceError):
        list(chesscom_records(fake, "alice/../bob"))

    list(chesscom_records(fake, "alice"))
    assert fake.calls == [
        "https://api.chess.com/pub/player/alice/games/archives",
        "https://api.chess.com/pub/player/alice/games/2026/01",
    ]


def test_fetch_avatar_rejects_redirect_outside_allowlist():
    class _Resp:
        def __init__(self, final_url, body, ctype="application/json"):
            self._url = final_url
            self._body = body
            self.headers = {"Content-Type": ctype}

        def geturl(self):
            return self._url

        def read(self, n=-1):
            return self._body[:n] if n >= 0 else self._body

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    def opener(req, timeout=20):
        if "api.chess.com" in req.full_url:
            return _Resp(
                req.full_url,
                json.dumps({"avatar": "https://images.chesscom.com/pic.jpg"}).encode(),
            )
        # Simulate redirect to an unexpected internal host
        return _Resp("http://127.0.0.1:8765/secret", b"nope", "image/jpeg")

    with pytest.raises(SessionError, match="unexpected picture host"):
        fetch_avatar("alice", opener)


def test_updates_rejects_dot_segment_release_url():
    fake = _FakeHttp(
        {
            "https://api.github.com/repos/shaadart/you-vs.-you/releases/latest": {
                "tag_name": "v99.0.0",
                "html_url": "https://github.com/shaadart/you-vs.-you/../../other/repo",
            }
        }
    )
    assert newer_release(fake, current="0.1.0") is None


def test_library_pgn_case_mismatch_and_bool_prefs(tmp_path):
    from pco.config import load_settings

    settings = load_settings(home=tmp_path)
    lib = Library(settings)
    for bad in ({"workers": True}, {"temperature": True}, {"temperature": False}):
        with pytest.raises(LibraryError):
            lib.set_prefs(bad)

    pgn = (
        '[Event "Test"]\n[Site "Local"]\n[Date "2026.01.01"]\n[Round "1"]\n'
        '[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0\n'
    )
    res = lib.import_games(lambda *a, **k: None, None, "pgn", username="alice", pgn_text=pgn)
    assert res["player"] == "Alice"
    assert res["found"] == 1


def test_server_and_pairing_reject_negative_content_length_and_bad_types(tmp_path):
    from fakes import FakeEvaluator, FakePrior

    from pco.config import load_settings
    from pco.decisions.cache import AnalysisCache

    settings = load_settings(home=tmp_path)
    app = PlayApp(Library(settings), FakePrior(), FakeEvaluator(), AnalysisCache(tmp_path / "c.db"))
    srv = make_server(app, port=0, launch_token="one-shot-token")
    port = srv.server_address[1]
    import threading

    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        # Launch token works strictly once even under concurrency
        def redeem():
            conn = hc.HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("GET", "/?t=one-shot-token")
            r = conn.getresponse()
            r.read()
            cookie = r.getheader("Set-Cookie")
            conn.close()
            return r.status, cookie

        with ThreadPoolExecutor(max_workers=4) as ex:
            results = list(ex.map(lambda _: redeem(), range(4)))
        statuses = [s for s, _ in results]
        assert statuses.count(302) == 1
        assert statuses.count(403) == 3
        cookie = next(c for s, c in results if s == 302).split(";")[0]

        def post_raw(path, raw_headers, body=b"{}"):
            conn = hc.HTTPConnection("127.0.0.1", port, timeout=5)
            conn.putrequest("POST", path, skip_accept_encoding=True)
            for k, v in raw_headers.items():
                conn.putheader(k, v)
            conn.endheaders()
            if body:
                conn.send(body)
            r = conn.getresponse()
            out = (r.status, json.loads(r.read()))
            conn.close()
            return out

        # Negative Content-Length rejected with 400
        status, _ = post_raw(
            "/api/settings",
            {"Content-Type": "application/json", "Cookie": cookie, "Content-Length": "-1"},
            b"",
        )
        assert status == 400

        # Malformed JSON field types return 409 (not 500)
        for path, payload in (
            ("/api/new", {"temperature": []}),
            ("/api/glimpse", {"id": None, "uci": "e2e4"}),
            ("/api/import", {"source": "lichess", "as_player": 123}),
        ):
            data = json.dumps(payload).encode()
            status, _ = post_raw(
                path,
                {
                    "Content-Type": "application/json",
                    "Cookie": cookie,
                    "Content-Length": str(len(data)),
                },
                data,
            )
            assert status == 409, (path, payload, status)

        # LAN pairing hardening: Origin blocked, non-JSON blocked, Content-Length -1 blocked
        app.pairing.start(port=0)
        pport = app.pairing.server.server_address[1]

        def lan_raw(path, raw_headers, body=b""):
            conn = hc.HTTPConnection("127.0.0.1", pport, timeout=5)
            conn.putrequest("POST", path, skip_accept_encoding=True)
            for k, v in raw_headers.items():
                conn.putheader(k, v)
            conn.endheaders()
            if body:
                conn.send(body)
            r = conn.getresponse()
            out = (r.status, json.loads(r.read()))
            conn.close()
            return out

        body = b'{"code":"ABCDEF"}'
        assert (
            lan_raw(
                "/pair",
                {
                    "Content-Type": "application/json",
                    "Origin": "https://evil.example",
                    "Content-Length": str(len(body)),
                },
                body,
            )[0]
            == 403
        )
        assert (
            lan_raw(
                "/pair",
                {"Content-Type": "text/plain", "Content-Length": str(len(body))},
                body,
            )[0]
            == 415
        )
        assert (
            lan_raw(
                "/pair",
                {"Content-Type": "application/json", "Content-Length": "-1"},
                b"",
            )[0]
            == 400
        )
    finally:
        app.close()
        srv.shutdown()
        srv.server_close()
