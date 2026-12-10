# Board brief, round 2: You vs. You

_2026-12-10. This brief stands on its own. Board members cannot see any conversation; everything
they need is here. Facts below come from files in the project's `founder/` folder and from the
app's code. Nothing here is the chair's opinion of the idea._

## The business today (from `founder/idea.md`)

- **What it is:** a chess app that learns how one player plays from their own past games and
  builds a reconstruction of them, called "your Twin", to play against. It also ships bots of
  historical legends (Morphy, Capablanca, Tal). Players can publish their Twin as an unlisted
  bot behind a link, and follow bots they were sent.
- **Who for:** online players rated about 800 to 2000 with a Lichess or Chess.com history.
- **Price:** free for good. Paid test on the table: a 30-day pass, ₹149 in India or US$2.99
  elsewhere, paid once, no auto-renewal (weekly drills from your own games). Not sold to anyone yet.
- **How built:** desktop (Linux, Windows, macOS, open source) builds the Twin on the player's
  own computer, about 1.3 to 2.1 CPU-core-hours per 1,000 games. Android plays Twins and legends
  offline. iOS later. Sharing runs on Firebase's free tier.
- **Constraints (fixed by the owner):** solo founder. Infrastructure ₹0 a month. ₹500 cash
  ceiling for the first month. CPU only. No bots of living famous players. Other people's bots
  are unlisted by default (never browsable). Chess.com: your own account only. Lichess: any
  public player. The player's own reconstruction is always called "your Twin". No invented
  numbers, users, testimonials or reviews. None exist yet.

## What round 1 found (all simulated or desk research; no real customer has been asked)

- **Board, round 1:** 3 "fund if", 0 pass, average 4.7 / 10. Shared risks: the Twin's edge may
  not be felt; the first session (phone, no computer) misses the promise; free incumbents;
  no proof and no channel.
- **Simulated buyer panel:** 0 of 100 bought at US$5.99 a month. Pass reasons: habit 31,
  "don't need it" 30, price 28, convenience 10. 69 of 100 said they would try the free app.
  A 20-buyer re-test of the ₹149 / $2.99 pass: 1 of 20 bought.
- **Competitors:** Chessiverse already sells "Become a bot": a bot built from 100 to 5,000 of
  your Chess.com, Lichess or PGN games, first bot free, Premium $12.99 a month; 37 free legend
  bots; creator bots. Chess.com has 100+ bot personalities, Game Review, Play Coach, monthly
  themed bots, and owns its members' game histories. Lichess is free, hosts human-like bots
  (Maia, Allie) and public player profiles. The Maia team (University of Toronto) published
  personalization research and released Maia-3 open source, which this app builds on.
- **Measured:** on 20 Lichess players, held out and out of book, the Twin predicted the player's
  moves significantly better than a generic human-like model at their rating for 13 of 20, and
  significantly worse for none (experiment E11.2). Nothing measures improvement in rating.

## The owner's new direction (2026-12-10, paraphrased faithfully)

1. **The "You" tab becomes a profile, like an Instagram profile.** A simple, good-looking page
   about you and your chess style, which you curate. You choose to publish it or not. Anyone who
   gets the link sees the profile and can download your bot. Two or three headline numbers that
   "show it's you", the way Instagram shows its counts. The owner is unsure about
   followers/following and does **not** want a follow feed or social feed now. A lower section:
   bots you downloaded, bots you play, favourite bots. Posts and thoughts may come later.
2. **Home:** a "what move would you play here?" moment taken from your own games.
3. **The thesis:** famous players (Magnus, for example) get bots because they are big. Ordinary
   players never will. But ordinary players also want to be played, to play themselves, and to
   have their chess identity exist somewhere. A bot for everyone who will never be famous.
4. **The owner's core question:** how do we make people come, and how do we stand apart from
   Chessiverse, Chess.com and others when players are already settled there?

## What a profile could show today (computed by the app's existing code)

From a built Twin: number of games used, number of own decisions (moves), the years covered,
the latest rating in each speed played (bullet, blitz, rapid, classical), the usual first move
as White and how often (a shared bot page already shows "OPENS 1.e4 IN 62% AS WHITE" style
facts), the player's own move counts in every position they reached (so usual replies as Black
can be read too), and how many "versions" of you exist (by year, by speed). At build time the
app also stores, on the player's newest 10% of games held out, how often the Twin's top choice
matched the player's real move and how often a generic model at their rating did. A shared
bot's public page today shows: first name, rating, games, usual first move on a board, and a
download button. No count of how many people played someone's bot exists yet.

## The question for the board

Score the business with this new direction. Attack two things specifically:

1. The thesis "a bot for everyone who will never be famous". Is wanting to be played, and to
   have a chess identity, a real and strong enough motive to bring people, given free Lichess
   and Chess.com profiles already exist and Chessiverse already offers a free bot of you?
2. The profile page as the product's centre. Does it create a reason to come, a reason to
   share, and a reason to come back, within the fixed constraints?

Name what would kill it, the questions you would ask the founder, and, if you vote "fund if",
the conditions.
