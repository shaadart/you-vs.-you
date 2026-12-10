# You vs. You

- What it is: a chess app that learns how one player actually plays from their own past
  games and builds a bot of them (their "Twin") to play, compare against and learn from;
  it also ships bots of historical legends (Morphy, Capablanca, Tal) and, next, lets
  players share bots by link, follow other people's bots and find bots to play.
- Who it is for: club and online chess players (roughly 800–2000 rated) with a game
  history on Chess.com or Lichess who play a few minutes a day and want to understand
  their own recurring decisions. Newcomers without a history start with legend lessons.
- What it sells, at what price: Free forever (desktop builds the Twin on the player's own
  computer; phone plays Twins and legends offline). Planned "Plus" (from
  docs/APP_LAUNCH_PLAN.md, not yet tested): US$5.99/month or $39.99/year, ₹149/month or
  ₹999/year, for fresh weekly drills, automatic Twin updates, dated comparisons, sync and
  later cloud training. First paid test: a fixed 30-day ₹149 pass.
- Where and how: online, worldwide; first markets India and the US. Desktop app (Linux,
  Windows, macOS, open source on GitHub) plus an Android app (iOS later). Found through
  chess communities (Reddit, Lichess forums, clubs, coaches, chess creators) and shared bot
  links. Delivered as software; no games are stored on the company's servers.
- Budget and constraints: solo founder. Infrastructure target ₹0/month (Firebase Spark free
  tier), ₹500 discretionary cash ceiling for the first month, existing hardware. CPU only,
  no GPUs. Building a Twin takes about 1.3–2.1 CPU-core-hours per 1,000 games, so it runs
  on the player's computer today. No Apple Developer account yet. Chess.com bots stay
  self-only (terms); Lichess bots of anyone public, unlisted by default. No living
  players' bots. No user counts, testimonials or revenue exist yet.
