"""Launch phase 0: drive a real app binary end to end and measure it (docs/APP_LAUNCH_PLAN.md).

Runs the app headless (`--no-window`) on a scratch home, through the same HTTP API the page
uses: import a PGN with build (cold), rebuild (cached), play a game timing every Twin reply,
reflect, export the game, re-import the export (must be rejected), forget the Twin. CPU and
peak memory are sampled from /proc over the app's process tree (Linux only).

Usage: uv run python scripts/phase0.py --app PATH/YouVsYou --pgn GAMES.pgn --home NEW_DIR
       --player synth_you [--plies 40] [--seed 1] [--keep-copy DIR] --out RESULT.json
Never point --home at a real data directory: the run forgets the Twin it builds.
"""

from __future__ import annotations

import argparse
import http.client
import json
import os
import random
import shutil
import statistics
import subprocess
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

TICK = os.sysconf("SC_CLK_TCK")
PAGE = os.sysconf("SC_PAGE_SIZE")


class Tree:
    """CPU seconds and peak RSS of a process and its descendants, sampled every 0.25 s."""

    def __init__(self, pid: int):
        self.pid, self.cpu, self.peak_rss, self.stop = pid, 0.0, 0, False
        threading.Thread(target=self._run, daemon=True).start()

    def _pids(self) -> list[int]:
        out, todo = [], [self.pid]
        while todo:
            p = todo.pop()
            out.append(p)
            try:
                for t in os.listdir(f"/proc/{p}/task"):
                    todo += map(int, Path(f"/proc/{p}/task/{t}/children").read_text().split())
            except OSError:
                pass
        return out

    def _run(self) -> None:
        while not self.stop:
            cpu = rss = 0
            for p in self._pids():
                try:
                    f = Path(f"/proc/{p}/stat").read_text().rsplit(")", 1)[1].split()
                    # utime, stime, plus reaped children for the root (stockfish workers exit)
                    cpu += sum(int(x) for x in f[11:13] + (f[13:15] if p == self.pid else []))
                    rss += int(f[21]) * PAGE
                except (OSError, IndexError):
                    pass
            self.cpu = max(self.cpu, cpu / TICK)  # monotonic despite exiting children
            self.peak_rss = max(self.peak_rss, rss)
            time.sleep(0.25)


class App:
    def __init__(self, binary: Path, home: Path):
        t0 = time.monotonic()
        self.proc = subprocess.Popen(
            [str(binary), "--home", str(home), "--no-window", "--port", "0"],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        self.tree = Tree(self.proc.pid)
        for line in self.proc.stdout:
            if line.startswith("open http://"):
                url = urlparse(line.split()[1])
                break
        else:
            raise RuntimeError("app exited before printing its link")
        threading.Thread(target=lambda: [None for _ in self.proc.stdout], daemon=True).start()
        self.port, self.cookie = url.port, None
        resp, _ = self.call("GET", f"/?{url.query}")
        self.cookie = resp.getheader("Set-Cookie").split(";")[0]
        self.startup_s = time.monotonic() - t0

    def call(self, method: str, path: str, body=None, raw: bool = False):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=3600)
        hdrs = {"Host": f"127.0.0.1:{self.port}", "Origin": f"http://127.0.0.1:{self.port}"}
        if self.cookie:
            hdrs["Cookie"] = self.cookie
        if body is not None:
            hdrs["Content-Type"] = "application/json"
        conn.request(method, path, None if body is None else json.dumps(body), hdrs)
        resp = conn.getresponse()
        data = resp.read()
        conn.close()
        if raw or path.startswith("/?"):
            return resp, data
        out = json.loads(data)
        if resp.status != 200:
            raise RuntimeError(f"{method} {path}: {resp.status} {out}")
        return out

    def job(self, started: dict, must_pass: bool = True) -> dict:
        while (view := self.call("GET", "/api/job")["job"])["status"] == "running":
            time.sleep(0.5)
        if must_pass and view["status"] != "done":
            raise RuntimeError(f"job {view['kind']} {view['status']}: {view['error']}")
        return view

    def close(self) -> None:
        self.proc.terminate()
        self.proc.wait(30)
        self.tree.stop = True


def measured(app: App, fn):
    """(result, wall seconds, tree CPU seconds) of one step."""
    cpu0, t0 = app.tree.cpu, time.monotonic()
    out = fn()
    time.sleep(0.5)  # one more sample after the step
    return out, round(time.monotonic() - t0, 2), round(app.tree.cpu - cpu0, 1)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--app", type=Path, required=True)
    ap.add_argument("--pgn", type=Path, required=True)
    ap.add_argument("--home", type=Path, required=True)
    ap.add_argument("--player", required=True)
    ap.add_argument("--plies", type=int, default=40, help="human moves to play")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--keep-copy", type=Path, help="copy the home here before forgetting")
    args = ap.parse_args()
    if args.home.exists() and any(args.home.iterdir()):
        raise SystemExit(f"--home must be new or empty: {args.home}")
    rng, r = random.Random(args.seed), {"pgn": str(args.pgn), "cores": os.cpu_count()}
    app = App(args.app, args.home)
    r["startup_s"] = round(app.startup_s, 2)
    try:
        pgn = args.pgn.read_text()
        body = {"source": "pgn", "username": args.player, "pgn": pgn, "build": True}
        view, r["cold_wall_s"], r["cold_cpu_s"] = measured(
            app, lambda: app.job(app.call("POST", "/api/import", body))
        )
        r["cold_job"] = {k: view[k] for k in ("result", "plan", "meta", "durations", "seconds")}
        view, r["cached_wall_s"], r["cached_cpu_s"] = measured(
            app, lambda: app.job(app.call("POST", "/api/build", {}))
        )
        r["cached_job"] = {k: view[k] for k in ("plan", "meta", "durations", "seconds")}
        r["prefs"] = app.call("GET", "/api/settings").get("prefs")

        # play: random legal human moves, timing each Twin reply from the client's side
        state = app.call("POST", "/api/new", {"color": "white"})
        replies, server_ms, human_ms = [], [], []
        for _ in range(args.plies):
            if state["over"]:
                break
            t0 = time.monotonic()
            state = app.call("POST", "/api/move", {"uci": rng.choice(state["legal_moves"])})
            human_ms.append((time.monotonic() - t0) * 1000)  # includes the whisper analysis
            if state["over"]:
                break
            t0 = time.monotonic()
            state = app.call("POST", "/api/opponent", {})
            replies.append((time.monotonic() - t0) * 1000)
            if state["error"]:
                raise RuntimeError(f"opponent error: {state['error']}")
            server_ms.append(state["last_choice"]["latency_ms"])
        if not state["over"]:
            state = app.call("POST", "/api/resign", {})

        def pct(xs, q):
            return round(statistics.quantiles(xs, n=100)[q - 1], 1) if len(xs) > 1 else None

        r["play"] = {
            "twin_replies": len(replies),
            "first_reply_ms": round(replies[0], 1),
            "reply_ms_median": round(statistics.median(replies), 1),
            "reply_ms_p95": pct(replies, 95),
            "server_choice_ms_median": round(statistics.median(server_ms), 1),
            "human_move_ms_median": round(statistics.median(human_ms), 1),
            "human_move_ms_p95": pct(human_ms, 95),
            "result": state["over"],
        }
        reflection, r["reflection_wall_s"], _ = measured(
            app, lambda: app.call("GET", "/api/reflection")
        )
        r["reflection_keys"] = sorted(reflection)
        _, exported = app.call("GET", "/api/pgn", raw=True)
        r["export_has_generated_tag"] = b'[PcoGenerated "true"]' in exported
        again = {"source": "pgn", "username": args.player, "pgn": exported.decode(), "build": False}
        r["export_headers"] = [ln for ln in exported.decode().splitlines() if ln.startswith("[")]
        view = app.job(app.call("POST", "/api/import", again), must_pass=False)
        r["reimport_export"] = {k: view[k] for k in ("status", "error", "result")}
        if args.keep_copy:  # idle app, cache committed: a plain copy is consistent
            shutil.copytree(args.home, args.keep_copy, ignore=shutil.ignore_patterns("*.lock"))
        home = app.call("POST", "/api/forget", {"what": "twin", "confirm": "FORGET"})
        r["after_forget_has_twin"] = home["has_twin"]
        r["peak_tree_rss_mb"] = round(app.tree.peak_rss / 2**20)
    finally:  # partial results are still evidence of where a run stopped
        app.close()
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(r, indent=1))
        print(json.dumps(r, indent=1))


if __name__ == "__main__":
    main()
