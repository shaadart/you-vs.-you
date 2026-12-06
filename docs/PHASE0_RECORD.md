# Phase 0 record: prove the foundation

_Measured 2026-12-06 on commit `cbc16f8` and the public v0.2.5 Linux release._
_Plan: [APP_LAUNCH_PLAN.md](APP_LAUNCH_PLAN.md), phase 0._

## Gate decision

**Engineering on Linux: no blocker.** By hand, a clean Linux install reproduces import, build,
play, reflection, export and deletion end to end. Windows and macOS have passed only the release
CI self-tests. Do one hands-on clean install on each before inviting volunteers who use them.
A cold build costs 1.3–2.1 CPU-core-hours per 1,000 games, depending on the automatic depth
(table below). A Twin reply takes 30–80 ms.

**Rights: unresolved.** Chess.com's user agreement restricts commercial use and model
training on its data, and its wording is not limited to paid products. The Maia-3 weights carry
no explicit license. Every engine component is copyleft (AGPL-3.0 or GPL-3.0). The questions
for counsel are at the end. Which import sources phase 1 volunteers may use is the owner's
call, given question 1.

## What was tested

Machine: one Linux x86-64 desktop with 12 cores. Each run used a new, empty data directory.
The owner's data directory was never opened.

| Check | Result |
|---|---|
| Source install: fresh `git clone`, `uv sync`, `pco setup`, `pco doctor` | Pass. `uv sync` 1 min 50 s, 693 MB environment. `setup` downloaded the model from the `models-v1` release and Stockfish 19 in 1 min 26 s, and both matched their pinned SHA-256. |
| Release download: v0.2.5 `YouVsYou-linux-x64.tar.xz` (216 MB, 578 MB unpacked) | Pass. `SHA256SUMS` matches and `gh attestation verify` exits 0. |
| Release app `--self-test` and `--window-test` | Pass: exit code 0, 1.3 s each. |
| Test suite and lint at `cbc16f8` | 208 passed. ruff clean. |
| Open GitHub issues and pull requests | None. All bug-hunt findings F1–F5 were fixed in v0.2.3. |

## End to end through the shipped app

[`scripts/phase0.py`](../scripts/phase0.py) starts the release binary without a window and
drives the HTTP API the page uses. Each size passed every step:

1. Import a PGN, with the build starting automatically.
2. Rebuild from the cache.
3. Play a game: random legal moves for the human, and the Twin answers.
4. Open the reflection.
5. Export the game as PGN.
6. Try to import that export again.
7. Forget the Twin.

The exported game carries `[PcoGenerated "true"]`. Importing it again stores nothing. After
"forget", the home reports no Twin.

**Fixtures.** The games are synthetic, made by
[`scripts/synth_games.py`](../scripts/synth_games.py). It samples Maia-3 for fictional players
(Elo 1350–1650, 5+0), so no real person's games are involved, and the same seed regenerates
identical files. The moves look human, but no personal style is present. These runs measure
cost and correctness, not how faithful the Twin is.

## Cost per build and play latency

All on the release app, with Auto depth and the default number of workers. CPU time is summed
over the app and its Stockfish workers. Peak memory is RSS summed over the process tree,
which counts shared pages more than once. Raw results:
[`docs/phase0/`](phase0/).

| Games | Decisions | Auto depth | Cold build | Cold CPU | Cached rebuild | Peak memory |
|---|---|---|---|---|---|---|
| 80 | 3,349 | Thorough | 134 s | 608 core-s | 5.1 s | 1.29 GB |
| 400 | 17,442 | Balanced | 365 s | 2,118 core-s | 16.4 s | 1.48 GB |
| 800 | 34,822 | Quick | 596 s | 3,821 core-s | 28.8 s | 1.68 GB |

A cold build costs 0.11–0.18 CPU-core-seconds per decision. Most of the time goes to the
"Remembering" (engine analysis) stage. Before a build starts, the app's estimate was too high:
1.34× the actual time at 80 games, 1.83× at 400 and 1.69× at 800. "Finding patterns" was
overestimated the most, by 3.6–3.8× at 400 and 800 games. These are synthetic games, so check
this against real histories before retuning `STAGE_COST`. During a build, the measured pace
replaces the estimate (D44/D45).

| Play (release app) | 80 games | 400 games | 800 games |
|---|---|---|---|
| Twin reply, client-side median / p95 | 80 / 93 ms | 41 / 44 ms | 32 / 43 ms |
| Your move plus the Twin's whisper analysis, median / p95 | 81 / 216 ms | 43 / 270 ms | 34 / 196 ms |
| Reflection after the game | 1.1 s | 1.1 s | 1.7 s |

Launch to link: 0.2 s. Launching on a home that already has a Twin, then playing the Twin's
first move: 1.03 s in 3 of 3 runs, with the operating system's file cache warm.

## Reference output for later ports

[`docs/phase0/reference400.json`](phase0/reference400.json) holds the full move distribution
of the 400-game synthetic Twin on five fixed positions, from
[`scripts/phase0_reference.py`](../scripts/phase0_reference.py). The positions cover the start,
Black to move, castling available, en passant available and promotion.

- **How it was made.** Source at `cbc16f8` ran on the profile the v0.2.5 binary built. The
  analysis cache was deleted first, because a port starts without one.
- **Determinism.** Two cache-free runs were byte-identical. With the build's cache present,
  one position differs by up to 9e-6.
- **The test for a port.** A phone or hosted build must reproduce these numbers from the same
  profile file before it can claim to play the same Twin. Boards come from FEN without move
  history.
- **Untested:** whether rebuilding from the fixture gives the same profile.

| File | SHA-256 |
|---|---|
| `synth400.pgn` (seed 400) | `ed85572b6fc1cef17416c7a373e4261223ed9bfdbf9a523aa12c7cff6224e616` |
| `profile-20261206T130959Z.json` (latest, which the Twin loads) | `0d523117c3c7a4c674eddae675e0c3b69839c1b0c476e2a0ad764c2fdb2c3ee2` |
| `reference400.json` | `2587782024efaeaf854fac85630d833bb794490f24c553b6627bb5cc24439462` |

The home holding that profile is kept in the gitignored `.pco/phase0/kept400`, along with
the three fixtures.

## Gaps found

- **No whole-account export.** Only the current game exports, as PGN. The plan's "Settings
  holds import, export and deletion" needs an export of games and Twins. Deletion exists.
- **Misleading message on re-import.** An exported game names the human "You". Importing it
  under the player's own name fails with "'NAME' does not play in these games" rather than the
  generated-game reason. Nothing is stored either way.
- **The app contacts GitHub at launch** to check for updates (on by default, off in Settings).
  Any "nothing leaves your machine" claim must mention this.
- **Only Linux was run here.** The v0.2.5 release workflow built and self-tested Windows and
  both Macs, but no person has opened those windows.

## Rights inventory (primary sources, 2026-12-06)

| Component | License or terms | Source |
|---|---|---|
| You vs. You | AGPL-3.0-only | `pyproject.toml` |
| Maia-3 code | AGPL-3.0 | `CSSLab/maia3` LICENSE at the pinned revision `1e13597` |
| Maia-3 weights (`Maia3-5M`) | **No explicit license.** The Hugging Face card says "CC BY 4.0 (paper); see repo for code/weights license". The repo states only AGPL-3.0. | huggingface.co/UofTCSSLab/Maia3-5M |
| Stockfish 19 | GPL-3.0 | `Copying.txt` |
| python-chess | GPL-3.0+ | package metadata |
| PyQt6, PyQt6-WebEngine (Linux window) | GPL-3.0-only (Riverbank sells a commercial license) | package metadata |
| Qt 6 and Qt WebEngine binaries | LGPL-3.0 | package metadata |
| onnxruntime, pywebview, numpy, QtPy, bottle, protobuf, flatbuffers | MIT, BSD or Apache | package metadata |
| Fonts: Geist Pixel, Newsreader, IBM Plex Mono | SIL OFL 1.1 | `src/pco/play/static/fonts/OFL-*.txt` |
| Lichess database exports | CC0 ("commercial purpose … anything you like") | database.lichess.org |
| Lichess API (`/api/games/user`) | **Not checked.** lichess.org/api and the terms page returned HTTP 403 to the fetcher. | — |
| Chess.com Published-Data API | **Restrictive.** The user agreement (updated 2026-03-25) says accounts are "solely for personal, non-commercial use". §4.D bars using Chess.com data to "develop or enhance chess engines, training models…" without written authorization. | chess.com/legal/user-agreement |

## Questions for counsel

1. Does importing a player's own Chess.com games, at their request, to train their Twin fall
   under §4.D? Do we need Chess.com's written authorization for a free tier, a paid tier, or both?
2. What license covers the Maia-3 weights? Can we redistribute them inside a paid product, or
   should we ask CSSLab for an explicit grant?
3. A hosted worker runs AGPL code for remote users. What does AGPL §13 require us to publish
   (source of the service, the modified worker, the model)?
4. Can GPL-3.0 and AGPL-3.0 code (Stockfish, python-chess, this app) ship through the App Store
   and Google Play under their terms of service?
5. Linux builds use PyQt6 under the GPL. Is that compatible with a paid tier, or do we need
   Riverbank's commercial license?
6. Can Lichess API game exports be used to train a commercial product's per-user models?
   (Only the database dumps were confirmed as CC0.)

## Not measured

- Windows and macOS clean installs by hand, and low-memory or older machines.
- Real players' histories. Earlier work recorded a 2,000-game Quick cold build of 1,843 s on
  older code (HANDOFF, 2026-10-26). That figure was not re-measured here.
- Builds over 800 games, battery use, and disk I/O.
- How well the Twin imitates a player. That is phase 1's blind comparison.

## Reproduce

```sh
S=$(mktemp -d)
uv run pco --home $S/home setup
uv run python scripts/synth_games.py --home $S/home --games 400 --seed 400 --out $S/synth400.pgn
uv run python scripts/phase0.py --app PATH/YouVsYou/YouVsYou --pgn $S/synth400.pgn \
  --home $S/run400 --player synth_you --keep-copy $S/kept400 --out $S/run400.json
ln -s $S/home/assets $S/kept400/assets
rm -f $S/kept400/cache/analysis.sqlite3*   # a port has no cache
uv run python scripts/phase0_reference.py --home $S/kept400 --out $S/reference400.json
```

Run one benchmark at a time on an otherwise idle machine (ARCHITECTURE D48).
