# Marketing: You vs. You

_2026-12-10. Evidence: `founder/panel/results.md` (100 buyers), `founder/panel-offer/results.md`
(20-buyer re-test of the new offer), `founder/competitors.md`, `founder/offer.md`,
`founder/pricing.md`, `founder/numbers.json`. Panel quotes below are research, never ad
copy._

## 1. Who to reach first

No segment bought in the 100-buyer panel (0% everywhere), so the buy rate cannot pick the
audience. Three things the panel did show, counted from the answers:

| behaviour | said they would try the free app (keyword count in their reason) | notes |
| --- | ---: | --- |
| Tries every new chess app | 12 of 12 | but "drop most within a week" |
| Data nerd | 8 of 10 | the **only buyer** in the re-test (P004) was a data nerd |
| Coach-led | 7 of 8 | small group; they follow the coach, so reach the coach |
| Course buyer | 8 of 12 | "never finish" |
| Already pays for Chess.com | 14 of 22 | anchored on Game Review |
| Plays for fun, not study | 9 of 16 | will not do drills |
| Free-only Lichess loyalist | 11 of 20 | will use free, 13 of 20 passed on price |

In all, 69 of 100 said they would try the free app. By price, the working adults, casual
players and club players all put the indifference point near $3; the students near $2
(`founder/pricing.md`).

**First audience: Lichess players rated about 800–2000 who like numbers about their own
play** (the data nerds and app-triers), reached where they already talk about their games.
Lichess because a Twin can be built from any public Lichess account, the app is free and open
source like Lichess itself, and a Lichess player can be verified to list their own bot.
Chess.com players come second, and only for their own Twin (Chess.com terms).

**Assumption (owner not asked):** the first 100 users are free players. The goal of the
first month is 100 people who build a Twin, from which the 20 gate volunteers and the first
paid passes come. India and the US are both in, through the same English-language
communities.

## 2. Positioning

Three versions:

1. **Against Game Review (recommended).** *For online players rated 800 to 2000 who keep losing
   to the same kind of decision, You vs. You is the free chess app that builds your Twin from
   your own games and replays the decisions you keep repeating, unlike Game Review, which
   looks at one game at a time.*
   Evidence: "Chess.com already has bots and Game Review" came up in 27 objections, and the
   re-test's most repeated flip was "show me a repeated mistake Game Review missed".
2. **Against "I know my own mistakes".** *For players who think they know their mistakes, You
   vs. You shows the ones they made again last week, played back by their Twin.*
   Evidence: 27 objections said some form of "why play myself, I know my mistakes". Strong
   hook, weaker as a category line.
3. **Privacy and open source.** *The chess Twin that is built on your own computer, works
   offline and is open source, unlike Chessiverse's cloud account.*
   Evidence is **weak**: only 7 objections mentioned uploading and 4 flips mentioned privacy.
   This is the real structural difference from Chessiverse (competitors.md), so it stays as a
   supporting line, never the headline.

Never say "the only app that builds a bot of you": Chessiverse ships that free
(competitors.md). Never say it "makes you better": nothing measured shows that yet. What can
be said, because it is measured (E11.2): on 20 Lichess players from 20 countries, out of
book, the Twin predicted the player's moves significantly better than a generic human-like opponent
at the player's rating for 13 of 20, and significantly worse for none.

## 3. Channels

| channel | why it fits | cost | how you know it worked |
| --- | --- | --- | --- |
| **Reddit: r/chess, r/chessbeginners, r/lichess** (founder's own posts, an open-source maker story) | the persona habit "you post your games on r/chess for advice now and then"; competitors.md found players asking for exactly this ("How do I create an engine that plays like me?") | ₹0, founder time | downloads from the release link with a `?ref=reddit` tag on the landing page; Twins built (reported by volunteers) |
| **Lichess forum and a Lichess team** (General Chess Discussion; a "You vs. You" team for volunteers) | Lichess players can be verified, are the free-and-open-source crowd, and a thread already asks for "an AI that mimics a specific player's style" | ₹0 | team members; volunteers who finish the first drill |
| **Chess Discords** (the founder's own, then servers that allow tools) | persona habit "you are in a chess Discord with friends"; the re-test's flips mention a friend showing a drill | ₹0 | invites sent vs players who build |

**First-100-users channel: the founder's own posts on Reddit (r/chess, r/chessbeginners,
r/lichess) and the Lichess forum, inviting Lichess players to the blind test, with a Lichess
team for the volunteers.** Read each community's self-promotion rules before posting and
post as the maker.

**Not doing, and why:**

- **Paid ads.** The most you can pay to win a free player is about ₹5.78 (section 5). No ad
  channel is known to deliver below that, and the cash ceiling is ₹500.
- **Chess YouTubers and streamers.** No budget, and nothing to show them yet: no outside player
  has finished a drill.
- **Chess.com forums.** Chess.com bots stay self-only under its terms, and promotion there is
  restricted. Revisit after counsel on Chess.com terms §4.D (`docs/ACCOUNTS_AND_MARKET.md`).
- **Play Store search.** A new personal developer account needs a 14-day closed test with
  12 testers before production (`docs/APP_LAUNCH_PLAN.md`); see `founder/launch.md`.
- **Listing other people's bots as bait.** Other people's bots are unlisted by default. Only
  a verified player lists their own bot. No living players' bots in any post.

## 4. The ten hooks

Each answers one objection from the panel. Formats: R = Reddit title, L = Lichess forum
title, D = a Discord line, S = the first line of a 30-second screen recording.

| # | hook | format | answers |
| --- | --- | --- | --- |
| 1 | "I built a Twin of myself from my Lichess games. Can you tell which one is me?" | R, L | "is it a gimmick?" |
| 2 | "Game Review shows you the best move. This shows you the move you keep making." | S, R | "Chess.com already has Game Review" |
| 3 | "You know your mistakes. Do you know which one you made again last week?" | S, D | "I know my own mistakes" |
| 4 | "Free and open source. Your games stay on your computer." | R, L | "Lichess is free", "I don't want my games uploaded" |
| 5 | "₹149 once. It ends by itself after 30 days." | D, in-app | "another subscription" |
| 6 | "No study plan. Five positions a week, from your own games." | S, D | "I don't study", "drills I'd skip" |
| 7 | "No computer? Play Morphy, Capablanca and Tal on your phone, offline." | R, D | "I only play on my phone" |
| 8 | "I tested it on 20 Lichess players from 20 countries. For 13 of them it predicted their moves significantly better than a generic human-like opponent of their rating. Significantly worse for none." | R, L | "where is the proof?" |
| 9 | "Lost rating this month? Replay the decisions that cost it." | S, D | the frustrated player (persona habit) |
| 10 | "If the drills don't show you a decision you keep repeating, the ₹149 comes back." | in-app, D | "will it make me better?" |

Every hook uses "your Twin" for the player's own and "Morphy's bot" for a legend. Never "AI",
"engine" or "bot" for the player's own Twin.

## 5. Budget and the numbers

**Budget:** ₹0 on ads. Of the ₹500 ceiling, nothing is spent on marketing; it stays as the
reserve in `founder/cfo.md` (payment-link testing, a refund float). Time is the budget: about
one hour a day of posting and replying, an estimate.

**The most you can pay to win a customer:**

- A pass leaves ₹115.68 (`founder/cfo.md`).
- Purchases per buyer in the first month: 1.0 in the re-test (the one buyer bought once).
- So one paying buyer is worth ₹115.68 in month 1; with no renewal data, nothing more counts.
- A free player becomes a buyer at 5% at best (re-test; 0% in the 100-buyer panel).
- **Most you can pay per free player: ₹115.68 x 5% = about ₹5.78. From the 100-buyer panel: ₹0.**

Set the real limit from the founding sale (`founder/launch.md`); the panel only bounds it.

**Three numbers to watch every Monday:**

| number | target | change something if |
| --- | --- | --- |
| Free players who built a Twin (self-reported by volunteers, plus release downloads tagged by channel) | 100 by 2027-01-31 | under 25 by 2027-01-03: keep the channel and change the hook |
| Gate: volunteers who finish the first drill / return the next week unprompted | 12 of 20 / 8 of 20 | under either line on 2027-01-10: stop marketing, fix the drill |
| Paid founding passes | 5 by 2027-01-31 | 0 by 2027-01-24: go back to `founder/offer.md` (first drill free) |

## 6. The 30-day campaign (launch day 2027-01-11)

Launch day is when the public free release post goes out and the founding sale opens to the
volunteer cohort and the waitlist. It happens only if the gate passed on 2027-01-10. The
recruiting before this (2026-12-14 to 2026-12-27) is in `founder/launch.md`.

| date | day | channel | what goes out |
| --- | --- | --- | --- |
| 2026-12-28 | -14 | Lichess team | Week-1 drill goes to the 20 volunteers. Post: "Your first five positions are ready." |
| 2026-12-29 | -13 | r/chess | Hook 1 as a maker post: the blind test, the GitHub link, an invite to the waitlist |
| 2026-12-30 | -12 | Discord | Hook 3 with a 30-second recording of one drill position (founder's own games, labelled) |
| 2026-12-31 | -11 | none | Reply to every comment; log questions in the FAQ |
| 2027-01-01 | -10 | none | Holiday; no post |
| 2027-01-02 | -9 | Lichess forum | Hook 8 with the E11.2 method in plain words and the cohort's caveats |
| 2027-01-03 | -8 | none | Number check: Twins built so far vs 25 |
| 2027-01-04 | -7 | Lichess team | Week-2 drill is ready. No reminder sent (the gate counts unprompted returns) |
| 2027-01-05 | -6 | r/chessbeginners | Hook 7: legends on the phone, offline, for players without a computer |
| 2027-01-06 | -5 | Discord | Hook 6 |
| 2027-01-07 | -4 | r/lichess | Hook 4: open source, how the Twin is built on your computer, what leaves your computer (your games never do; your Twin only if you choose to publish it) |
| 2027-01-08 | -3 | none | Behind the scenes: write up what the volunteers found hard |
| 2027-01-09 | -2 | Lichess team | Ask volunteers for permission to show one of their positions (labelled, opt-in) |
| 2027-01-10 | -1 | none | **Gate decision.** Pass: go. Fail: postpone launch, post an honest update in the team |
| 2027-01-11 | 0 | r/chess, Lichess forum, Discord | Launch post: hook 2. Free release link. Founding pass link to the cohort and waitlist: ₹149 / $2.99, ends 2027-01-31 |
| 2027-01-12 | 1 | none | Reply to comments all day; fix the top install problem |
| 2027-01-13 | 2 | Discord | Hook 5 |
| 2027-01-14 | 3 | r/chessbeginners | Hook 9 |
| 2027-01-15 | 4 | none | Behind the scenes: how a drill position is picked |
| 2027-01-16 | 5 | Lichess forum | Reply thread: volunteer questions answered (no testimonials, no quotes without permission) |
| 2027-01-17 | 6 | none | Rest |
| 2027-01-18 | 7 | none | Day-7 review (`founder/launch.md`) |
| 2027-01-19 | 8 | Discord | Hook 10 |
| 2027-01-20 | 9 | r/chess | Only if something real is new (a fixed bug, a new legend position). Otherwise none |
| 2027-01-21 | 10 | Lichess team | Week-4 drill for the volunteers |
| 2027-01-22 | 11 | none | Behind the scenes: one honest number from the cohort, with its sample size |
| 2027-01-23 | 12 | Discord | Hook 1 again, to new servers that allow tools |
| 2027-01-24 | 13 | none | Check paid passes vs the 0-by-day-13 trigger |
| 2027-01-25 | 14 | none | Day-14 review |
| 2027-01-26 | 15 | Lichess team, Discord | "Founding sale ends on Sunday 31 January." Stated once, no countdown |
| 2027-01-27 | 16 | none | Plan February from the review |

**When there is nothing new to say:** show a real position from the founder's own games and
what the Twin played; explain one design choice (why the build runs on your computer); share
an honest bug fix. Never post an invented stat or a volunteer's words without written
permission.

## Rules for everything above

- No fake reviews, follower counts, testimonials, before/afters or "as seen on".
- Panel quotes are simulated research and never appear in ads.
- Disclose any paid partnership. None is planned.
- Claims: only measured ones, with the measurement named. Not legal advice.

Next: `/founder-brand` (voice, promise and copy rules inside the Mirror identity), then
`/founder-launch`.
