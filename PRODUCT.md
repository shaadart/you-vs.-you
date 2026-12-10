# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Chess players with a game history on Chess.com or Lichess who want to face a reconstruction
of their own play (their Twin) and learn from their own decisions. Newcomers without a
history start with lessons from historical legends (Morphy, Capablanca, Tal). They use the
app on a desktop window (Linux, Windows, macOS) and on a phone (Android, iOS via Capacitor),
often a few minutes a day.

## Product Purpose

You vs. You learns one player's move distribution from their own games (Maia-3 prior plus
learned personalization, Stockfish as the evaluator) and lets them play it, compare decisions
and see where they differ from themselves. Success: a player recognizes their own decisions,
replays one, and comes back the next week (APP_LAUNCH_PLAN phase gates).

## Positioning

The opponent is built from your own games, local-first and CPU-only. It is measured against
generic Maia out of book, never claimed beyond what was measured. Bots of other players
(Lichess, legends) use the same mechanism.

## Operating Context

- Desktop: `pco app` / `pco play` builds Twins on the player's computer; about an hour for
  2,000 games.
- Phone: plays bundled legends and Twins offline; builds happen on a paired computer.
- Accounts (Google, Android) and sharing are live on Firebase project `you-vs-you-chess`:
  publish your Twin unlisted, share its link (`hosting/`), follow bots you were sent
  (`docs/ACCOUNTS_AND_MARKET.md`). Finding searches your own bots, opens links and builds a
  Lichess player's bot; strangers' bots are never browsable.
- Business case and brand voice: `founder/` (board, competitors, a simulated buyer panel,
  pricing, offer, numbers, marketing, brand, ops, launch, plan). Promise: "Your Twin plays the
  moves you would play, so you can see the ones you keep making." Tagline: "Play against
  yourself."

## Capabilities and Constraints

- Navigation: Today · Bots · + · You. The first run needs no sign-up.
- Vocabulary: the player's reconstruction is "your Twin", never an AI, bot, engine or
  computer. Everyone else's is a "bot".
- Chess.com: your own account only. Lichess: anyone public. Others' bots stay unlisted.
- Plain ES modules, no framework, no build step. CSP `script-src 'self'`.
- Never show an unmeasured number or claim.

## Brand Commitments

"Mirror" identity (docs/DESIGN.md): two voices, the human voice (Newsreader serif, ochre) and
the machine voice (Plex Mono, cobalt), with Geist Pixel only for titles. The paper board,
five rooms (System, Light, Dark, Blue, Pink) and eight boards. The name is "you vs. you",
with the second "you" in pixels.

## Evidence on Hand

Fidelity results in AI_CONTEXTS/EXPERIMENTS.md (E10–E11), legend validation numbers in
AI_CONTEXTS/HANDOFF.md. No testimonials, user counts or reviews exist. None may be invented.

## Product Principles

1. Show, don't tell: a real position or a real fact beats an explanation.
2. Honest numbers: every figure is computed, every estimate says where it comes from.
3. Your data is yours: games stay on the device. The owner can export or forget everything.
4. One thing per screen: each place has one main action.

## Accessibility & Inclusion

Keyboard for every control, 2px cobalt focus ring, `aria-live` status, colour never the only
signal (your mark is a circle and the Twin's a square), reduced motion respected, text ≥ 5:1
in every room.
