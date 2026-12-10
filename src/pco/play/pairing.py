"""Pair a phone with this computer over the local network, so the phone can ask for a bot
to be built here and take it home.

Off until you start it (+ → Pair a phone), and only for a while. It is a second listener,
separate from the page's: it answers build, job, bot, and practice requests. The archive,
settings and forgetting are never reachable from the
network. A 6-letter code shown on this screen is exchanged once for a token; ten wrong codes
burn it. Plain HTTP on the LAN: the token is readable by anyone on the same
Wi-Fi who is watching, which is why the listener is short-lived and opt-in.
"""

from __future__ import annotations

import hmac
import io
import json
import logging
import re
import secrets
import socket
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

import segno

from pco.play.jobs import JobBusy
from pco.play.library import LibraryError
from pco.play.session import SessionError

log = logging.getLogger(__name__)

# The phone's camera reads this and the app opens already pairing (an app link: the fragment
# never reaches the web server). mobile/android AndroidManifest claims /pair; hosting/ serves it.
PAIR_URL = "https://you-vs-you-chess.web.app/pair#a={address}&c={code}"


def pair_qr(address: str, code: str) -> str:
    """The pairing link as an inline SVG QR code, drawn in currentColor."""
    out = io.BytesIO()
    segno.make(PAIR_URL.format(address=address, code=code), error="m").save(
        out, kind="svg", xmldecl=False, svgns=True, border=2, scale=1, omitsize=True
    )
    return out.getvalue().decode().replace('stroke="#000"', 'stroke="currentColor"')


ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L: read off a screen, typed on a phone
LIFETIME_S = 30 * 60
MAX_ATTEMPTS = 10
MAX_BODY = 4096
PORT = 8766  # a fixed port is easier to allow in a firewall; another is used if it is taken
_NAME = re.compile(r"^[A-Za-z0-9_-]{2,30}$")


def lan_address() -> str:
    """This computer's address on the local network (no packet is sent)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))  # TEST-NET: routing only
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


class Pairing:
    def __init__(self, app) -> None:
        self.app = app
        self.server: ThreadingHTTPServer | None = None
        self.code: str | None = None
        self.token: str | None = None
        self.attempts = 0
        self.expires = 0.0
        self._timer: threading.Timer | None = None
        self.lock = threading.Lock()

    # ------------------------------------------------------------- the desktop's side
    def view(self) -> dict[str, Any]:
        expired = False
        with self.lock:
            now = time.time()
            server = self.server
            live = server is not None and now < self.expires
            if server is not None and not live:
                expired = True
            code = self.code if live and self.token is None else None
            paired = live and self.token is not None
            port = server.server_address[1] if live and server is not None else None
            seconds_left = max(0, int(self.expires - now)) if live else 0
        if expired:
            return self.stop()
        address = f"{lan_address()}:{port}" if port is not None else None
        return {
            "open": live,
            "code": code,
            "qr": pair_qr(address, code) if code and address else None,
            "paired": paired,
            "address": address,
            "seconds_left": seconds_left,
        }

    def start(self, port: int = PORT) -> dict[str, Any]:
        with self.lock:
            if self._timer is not None:
                self._timer.cancel()
                self._timer = None
            if self.server is None:
                try:
                    self.server = ThreadingHTTPServer(("0.0.0.0", port), _handler(self))
                except OSError:
                    self.server = ThreadingHTTPServer(("0.0.0.0", 0), _handler(self))
                threading.Thread(target=self.server.serve_forever, daemon=True).start()
            self.code = "".join(secrets.choice(ALPHABET) for _ in range(6))
            self.token = None
            self.attempts = 0
            self.expires = time.time() + LIFETIME_S
            bound_port = self.server.server_address[1]
            timer = threading.Timer(LIFETIME_S, self.stop)
            timer.daemon = True
            timer.start()
            self._timer = timer
        log.info("pairing open on port %s", bound_port)
        return self.view()

    def stop(self) -> dict[str, Any]:
        with self.lock:
            server, self.server = self.server, None
            timer, self._timer = self._timer, None
            self.code = self.token = None
            self.expires = 0.0
        if timer is not None:
            timer.cancel()
        if server is not None:
            threading.Thread(
                target=lambda: (server.shutdown(), server.server_close()), daemon=True
            ).start()
            log.info("pairing closed")
        return {"open": False, "code": None, "paired": False, "address": None, "seconds_left": 0}

    # ------------------------------------------------------------- the phone's side
    def redeem(self, code: str) -> str:
        with self.lock:
            if self.server is None or time.time() >= self.expires or self.code is None:
                raise PermissionError("pairing is not open on the computer")
            if not hmac.compare_digest(code.strip().upper(), self.code):
                self.attempts += 1
                if self.attempts >= MAX_ATTEMPTS:  # guessing: the code is burned
                    self.code = None
                    raise PermissionError("too many wrong codes; pair again on the computer")
                raise PermissionError("that code is not the one on the computer")
            self.code = None  # once
            self.token = secrets.token_urlsafe(32)
            return self.token

    def authorized(self, header: str | None) -> bool:
        token = self.token
        given = (header or "").removeprefix("Bearer ").strip()
        return bool(token) and time.time() < self.expires and hmac.compare_digest(given, token)

    def bots(self) -> list[dict[str, Any]]:
        app = self.app
        out = []
        me = app.twin.player
        if app.twin.has_twin:
            p = app.twin.profile
            out.append(
                {
                    "name": me,
                    "kind": "you",
                    "rating": app.twin.rating_for("current"),
                    "games": sum((p.data.get("games") or {}).values()),
                }
            )
        out += [
            {"name": o["name"], "kind": "player", "rating": o["rating"], "games": o["games"]}
            for o in app.others()
        ]
        return out

    def bot_file(self, name: str) -> dict[str, Any]:
        app = self.app
        if name == app.twin.player and app.twin.has_twin:
            return app.twin.phone_file()
        if name not in [o["name"] for o in app.others()]:
            raise LookupError("there is no such bot here")
        profile = app.library.latest_profile(name)
        if profile is None:
            raise LookupError("there is no such bot here")
        return profile.phone_twin()

    def build(self, body: dict[str, Any]) -> dict[str, Any]:
        source, username = body.get("source"), str(body.get("username") or "").strip()
        if source not in ("chesscom", "lichess") or not _NAME.match(username):
            raise ValueError("a Chess.com or Lichess username, please")
        mine = bool(body.get("mine"))
        if source == "chesscom" and not mine:
            raise ValueError("Chess.com bots are for your own account")
        job, joined = self.app.start_import(
            source, username, None, True, None if mine else username
        )
        return {"job": job.view(), "joined": joined}


def _handler(pairing: Pairing) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        server_version = "pco-pair"
        timeout = 10.0

        def log_message(self, format: str, *args: Any) -> None:
            pass

        def _json(self, status: int, payload: Any) -> None:
            body = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _authorized(self) -> bool:
            if pairing.authorized(self.headers.get("Authorization")):
                return True
            self._json(HTTPStatus.UNAUTHORIZED, {"error": "pair again on the computer"})
            return False

        def do_GET(self) -> None:
            if self.headers.get("Origin"):
                return self._json(
                    HTTPStatus.FORBIDDEN, {"error": "browser requests are not allowed"}
                )
            if not self._authorized():
                return
            try:
                if self.path == "/pair/bots":
                    return self._json(HTTPStatus.OK, {"bots": pairing.bots()})
                if self.path == "/pair/job":
                    return self._json(HTTPStatus.OK, {"job": pairing.app.jobs.view()})
                m = re.fullmatch(r"/pair/bot/([A-Za-z0-9_-]{1,40})", self.path)
                if m:
                    return self._json(HTTPStatus.OK, pairing.bot_file(m.group(1)))
            except LookupError as exc:
                return self._json(HTTPStatus.NOT_FOUND, {"error": str(exc)})
            except Exception:
                log.exception("pairing GET %s failed", self.path)
                return self._json(
                    HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "something went wrong"}
                )
            self._json(HTTPStatus.NOT_FOUND, {"error": "not found"})

        def do_POST(self) -> None:
            if self.headers.get("Origin"):
                return self._json(
                    HTTPStatus.FORBIDDEN, {"error": "browser requests are not allowed"}
                )
            ctype = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
            if ctype != "application/json":
                return self._json(
                    HTTPStatus.UNSUPPORTED_MEDIA_TYPE, {"error": "JSON request required"}
                )
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 <= length <= MAX_BODY:
                    raise ValueError("invalid Content-Length")
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError("body must be a JSON object")
            except (ValueError, UnicodeDecodeError) as exc:
                return self._json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            if self.path == "/pair":
                try:
                    return self._json(
                        HTTPStatus.OK, {"token": pairing.redeem(str(body.get("code", "")))}
                    )
                except PermissionError as exc:
                    return self._json(HTTPStatus.FORBIDDEN, {"error": str(exc)})
            if self.path == "/pair/practice":
                if self._authorized():
                    try:
                        return self._json(HTTPStatus.OK, pairing.app.practice_request(body))
                    except (ValueError, SessionError, LibraryError) as exc:
                        return self._json(HTTPStatus.CONFLICT, {"error": str(exc)})
                    except Exception:
                        log.exception("pairing POST /pair/practice failed")
                        return self._json(
                            HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "something went wrong"}
                        )
                return
            if self.path == "/pair/build" and self._authorized():
                try:
                    return self._json(HTTPStatus.OK, pairing.build(body))
                except (ValueError, SessionError, LibraryError, JobBusy) as exc:
                    return self._json(HTTPStatus.CONFLICT, {"error": str(exc)})
                except Exception:
                    log.exception("pairing POST /pair/build failed")
                    return self._json(
                        HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "something went wrong"}
                    )
            if self.path != "/pair/build":
                self._json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    return Handler
