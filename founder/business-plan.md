# You vs. You · Business plan

**Verdict: Not yet**

- ✓ Each 30-day pass earns ₹115.68 before fixed costs (78% contribution).
- ✓ Year 1 operating profit: ₹6,375.
- ✗ 0 of 100 simulated buyers buy (0%, the bar is 25%).

| key number | |
| --- | ---: |
| Price | ₹149.00 a 30-day pass |
| Profit margin at plan | 78% per 30-day pass |
| Break-even | 0 30-day passs a day |
| Year 1 operating profit | ₹6,375 |
| Startup spend | ₹500 |
| Cash needed before it pays for itself | ₹500 |
| Startup money earned back | month 2 |
| Buyer panel | 0 buy · 100 pass |

## The idea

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

## Summary

**Not yet.** Zero of 100 simulated buyers chose the original subscription, against a 25% bar. One of 20 simulated buyers chose the revised offer. The first drill will be free, and 20 real players will try it before the first sale. [Offer](offer.md) · [Launch plan](launch.md)

Online chess players can review a loss and still miss the decision they keep repeating. You vs. You gives Lichess and Chess.com players rated roughly 800–2000 a Twin built from their own games, then proposes weekly drills that let them replay those decisions against it.

At ₹149 for a 30-day pass, the model projects ₹115.68 in contribution per sale (78%) and zero passes per day to cover recurring fixed costs. Year-one operating profit is projected at ₹6,375 if five passes sell per month after the first month. The startup cash reserve is ₹500, which five sales would cover. [Financial model](cfo.md)

All three board reviewers questioned whether players would feel the difference when facing their Twin, and all three wanted to see players return for a second drill. Habit and lack of need were the panel’s two most common reasons to pass. The board split on whether to ship sharing before the volunteer test. Five of 100 simulated buyers asked for sharing, and it is now live on Android. [Board review](board.md) · [Buyer panel](panel/results.md)

The first test checks whether 12 of 20 volunteers finish a drill, eight return the next week without a reminder, 15 play their Twin within 48 hours of installing, and 15 recognize their Twin in a blind match-up. The buyer panels were simulated and the economics are projections. [Launch plan](launch.md)

This week, draft the call for 20 Lichess volunteers so recruitment can start on December 14. [Recruitment plan](launch.md)

## What the board said

_2026-12-10. Three lenses read `founder/board/brief.md` separately. Memos: `board/offers.md`,
`board/monopoly.md`, `board/product.md`._

### The vote

**3 fund if, 0 pass.** Scores: Offers 4, Monopoly 5, Product 5. **Average 4.7 / 10.**

### Risks more than one member raised

1. **The Twin's edge may not be felt.** All three. The lift over generic Maia is modest and
   measured only on the founder's own games and a few legends. If outside players can't tell
   their Twin from a generic bot of their rating, nothing else matters.
2. **The first session misses the promise.** Offers and Product. A phone-first player can't
   build a Twin (it needs a computer and 1.3–2.1 CPU-core-hours per 1,000 games), so the
   first run is a legend lesson, not "you". Install-to-first-Twin-game is unmeasured.
3. **Free alternatives and incumbents.** Offers and Monopoly. Lichess and Maia are free;
   Chess.com has bots and Game Review and owns the players' histories. Maia-3 is public, so
   the method can be copied.
4. **No proof and no channel.** Offers and Monopoly. No users, testimonials or measured
   acquisition; community posts are not a repeatable channel yet.

### Where they disagree

- **Sharing and following now, or later?** Monopoly sees share links as the only possible
  network effect and wants them shipped *and measured* (new players per shared bot) before
  checkout. Product wants sharing, following and discovery **frozen** until the blind test and
  the first-drill gate pass. The owner asked for sharing next (2026-12-10); the board's
  compromise is to ship it small and count what it brings.
- **What Plus is.** Offers wants Plus rebuilt around one named, measurable outcome with a
  guarantee. Product wants Plus cut to the one or two items the first cohort asks for.

### Conditions (checklist for the rest of the pack)

- [ ] Gate: 12 of 20 volunteers finish the first drill and 8 return the next week unprompted. _(all three)_
- [x] Measure the Twin's lift over generic Maia on outside players' games. The offline benchmark found a significant improvement for 13 of 20 players and a significant decline for none (E11.2). _(Monopoly, Offers)_
- [ ] Blind test: outside players face their Twin and a rating-matched generic bot; most pick which one is them. _(Product)_
- [ ] Measure install-to-first-Twin-game on non-founder volunteers against a target set beforehand. _(Product, Offers)_
- [ ] Give a new player a first real result in their first session. _(Offers)_
- [ ] Once a Twin exists, make the daily drill come from the player's own recurring decisions. _(Product)_
- [x] Check who already sells a personal-style bot. Chessiverse already offers a free personal-style bot, so the trial tests whether drills from your own games are worth returning for. [Competitor scan](competitors.md)
- [ ] Ship share links and count new players per shared bot against a target set in advance. _(Monopoly)_
- [x] Pick Lichess players rated 800–2000 as the first audience. The first 100 builds are a target for community posts and shared links. [Marketing plan](marketing.md)
- [x] Define the 30-day drill pass and model the refund promise. Use the trial to decide which features to keep. [Offer](offer.md) · [Financial model](cfo.md)
- [ ] Sell the ₹149 30-day pass to real buyers before building checkout. _(Offers → `/founder-launch`)_

### The strongest version the board can see

Not "a chess app with a Twin, legends, a market and Plus", but **one promise: "a bot that
plays like you, and a daily drill from your own games"**. A Lichess player types a username;
within one session they face a recognisable version of themselves, and every day after, the
drill is a decision *they* got wrong last week, replayed against their Twin. Legends are the
warm-up for people with no history. Sharing exists because a friend saying "beat my Twin"
is the cheapest way to bring in the next player, and it is measured as a channel, not built
as a social network. This is narrower than what was pitched: discovery, verified listings and
cloud training wait until the gate and the blind test pass.

## The competition

Researched 2026-12-10 from public pages only. Every fact links to its source. Rows are in
`founder/competitors.csv`. If a page could not be reached, this file says so. No prices,
ratings or reviews were filled in by guesswork.

**Headline finding:** the core idea ("a bot of you, built from your own games, plus legend
bots") is **already shipped, free, by Chessiverse**. That makes it a direct competitor, not
a future copier. See [The gap](#5-the-gap) below.

### 1. The field, sorted by how directly each competes

| # | Name | Type | Comparable item and price | What it sells | Their line (verbatim) | Rating |
|---|---|---|---|---|---|---|
| 1 | [Chessiverse](https://chessiverse.com/become-a-bot) | Direct | **First bot from your games: free.** Premium is $12.99/mo, or from $7.50/mo billed yearly ([compare page](https://chessiverse.com/compare/best-chess-bots-online)). A [2025 review](https://www.chess.com/blog/vitualis/chessiverse-review-amazing-600-human-like-chess-ai-bots) listed $9.99/mo, $99.99/yr and $299 lifetime | 1000+ human-like bots ([Maia2-based per its Bots 4.0 release](https://news.marketersmedia.com/chessiverse-releases-bots-40-a-complete-rebuild-on-maia2-neural-networks-delivering-the-most-human-like-chess-ai-yet/89192473)). A bot from 100–5,000 of your Chess.com, Lichess or PGN games. 37 legend bots free. Creator bots ([home](https://chessiverse.com/chess-bot)) | "Play Without Stress Against Human-Like Chess Bots" | 4.3 from 12 reviews ([Trustpilot](https://uk.trustpilot.com/review/chessiverse.com)) |
| 2 | Maia Chess ([search snippet of homepage](https://maiachess.com/); page returned 429) | Direct (research, partial) | $0 ([platform free](https://www.maiachess.com/blog/platform-v1)) | Human-like Maia-2/Maia-3 analysis, drills, Hand and Brain. [Lichess bots maia1/5/9](https://lichess.org/blog/X9PUixUAANCqFRSh/introducing-maia-a-human-like-neural-network-chess-engine). A personalization *research project* ([paper](https://arxiv.org/pdf/2008.10086)); no shipped feature found | "allowing bots to mirror your personal play-style from just 20 of your games" | not found |
| 3 | [Create Your Own Chess Bot](https://discuss.streamlit.io/t/create-your-own-chess-bot-app/122488) (Streamlit hobby app, 2026-09-15) | Direct (hobby) | Not stated | Takes any Chess.com username and samples 10 games | "generates a bot that plays in that person's style and rough strength" | none |
| 4 | Chessnut Evo ([2023 prototype post](https://www.chess.com/blog/vitualis/chessnut-evo-prototype-train-a-custom-bot)) | Direct (hardware, unconfirmed) | Board: $649 sale, $899 regular ([Chess House](https://www.chesshouse.com/products/chessnut-evo-human-ai-powered-chess-computer), via search) | Upload your games to build a Leela network in your style. Only confirmed as a 2023 prototype | none | none |
| 5 | [Chess.com Premium](https://www.chess.com/membership) | Indirect | Gold $6.99/mo or $49.99/yr. Platinum $10.99/mo or $79.99/yr. Diamond $16.99/mo or $119.99/yr. US prices from a third-party tracker, [recurdash](https://recurdash.com/subscription-pricing/chess-com), checked 2026-12-03. India price not found | 100+ bot personalities on Gold and up ([support](https://support.chess.com/en/articles/8562418)). [Play Coach](https://www.chess.com/news/view/announcing-play-coach). Game Review. [Monthly themed bots](https://www.chess.com/forum/view/general/new-feature-unlock-exclusive-cosmetics-by-playing-monthly-bots) | "Increase Your Rating 2.7X Faster With Premium!" | 4.8 from 956K ([iOS](https://apps.apple.com/us/app/chess-play-learn/id329218549)). 1.4 from 1,926 ([Trustpilot](https://www.trustpilot.com/review/chess.com)) |
| 6 | [Noctie.ai](https://noctie.ai/) | Indirect | €14/mo or €96/yr on the site. iOS in-app: $13.90/mo, $99.99/yr | One humanlike opponent at your level, game review, puzzles from your mistakes | "A chess AI that plays like a human at your level" | 4.7 from 649 ([iOS](https://apps.apple.com/us/app/noctie-chess/id6444289077)) |
| 7 | [Aimchess](https://aimchess.com) | Indirect | Free tier. Premium $7.99/mo or $57.99/yr. iOS in-app: $9.99/mo, $71.99/yr | Lessons and drills built from your own games. A [2023 post](https://www.chess.com/blog/YChess/i-played-chess-against-myself-you-can-too) described a "Play Against Player" mode for playing yourself; the current site does not mention it | "Learn Chess Your Way" | 3.9 from 197 ([iOS](https://apps.apple.com/us/app/aimchess-learn-chess-online/id1524941307)) |
| 8 | [Fritz 21 (ChessBase)](https://fritz21.chessbase.com/index_en.html) | Indirect | €69.90, one-time | Style engine with legend opponents (Lasker, Tal, Fischer, Karpov, Uhlmann) and personality types. Not stated as built from your games (one vendor page says the style adapts to you) | "Your Personal Chess Trainer" | not found |
| 9 | Lichess ([features](https://lichess.org/features)) | Indirect / substitute | $0; Patron is an optional donation | Free play, analysis, studies. Hosts human-like bots: Maia and [Allie](https://lichess.org/@/yimingz3/blog/play-against-alliethechessbot-yet-another-human-like-chess-bot/woUkVeHy) | Not fetched (about page returned 403) | not found |
| 10 | [Chessly](https://chessly.com) | Indirect | $89.99/yr (marked down from $119.88) | 80+ courses and drills | "The Internet's Chess Teacher" | not found |
| 11 | [DecodeChess](https://decodechess.com/) | Indirect | Not found | Explains engine moves. Has an opponent that adapts to your style | "Chess Analysis, Powered by AI" | not found |
| 12 | [Chessable PRO](https://www.chess.com/blog/Chessable/train-against-bots-the-highly-requested-feature-is-here) | Indirect | Not verified. $11.99/mo appears only on a competitor's page ([chessigma](https://chessigma.com/supercoach)) | Opening courses; play course positions against Chess.com bots | not fetched | not found |
| 13 | Human coach | Substitute | Not researched | Personal review of your habits | — | — |
| 14 | Friends, studies, puzzles, [Pass and Play](https://support.chess.com/en/articles/9859892-how-to-play-against-yourself-on-chess-com) | Substitute | $0 | Free ways to review and practise | — | — |

Dropped or not listed:

- **ChessKid:** built for children, not the 800–2000 adult buyer. Its only price found was an undated $49/yr on a [UK partner page](https://www.chessinschools.co.uk/chesskid).
- **Chess.com "Battle Against The A.I. Bots":** five fictional [2023 bots](https://www.chess.com/news/view/chesscom-ai-bots) with no personal element. They are covered by row 5.

### 2. Price range for the comparable item

- **Basis:** the monthly price of the paid plan closest to Plus, in USD.
  - Chess.com Gold: $6.99
  - Aimchess: $7.99
  - Chess.com Platinum: $10.99
  - Chessiverse: $12.99
  - Noctie (iOS): $13.90
  - Chess.com Diamond: $16.99
- **Low:** $0. Lichess, Maia and Chessiverse's first personal bot are all free. The lowest paid plan is $6.99/mo.
- **Median (paid):** $11.99/mo.
- **High:** $16.99/mo.
- **Yearly plans:** from $49.99 (Chess.com Gold), through $57.99 (Aimchess), $79.99, $89.99 (Chessly), about $90 (Chessiverse) and $99.99 (Noctie), up to $119.99 (Diamond). The median is $89.99.
- **One-time:** Fritz 21 costs €69.90.
- **Planned Plus:** $5.99/mo and $39.99/yr are **below every paid plan found**.
- **Free competition on the core feature:** the item closest to the Twin (Chessiverse's first bot) costs **$0**. Plus therefore cannot charge for "a bot of me." It can only charge for what sits around it.
- **India:** no competitor's rupee price was found. Whether ₹149/mo or ₹999/yr undercuts anyone is **unverified**.

### 3. Positioning map (text)

The two axes that matter to this buyer:

- **X axis: how personal the opponent is.** A generic bot, then a bot matched to your rating, then a bot built from your own games.
- **Y axis: where your games and the bot live.** Their cloud account at the top, your own machine at the bottom.

Prices are in the labels.

```
                           THEIR CLOUD / ACCOUNT
                                   |
  Chess.com Gold-Diamond           |  Noctie ($13.90/mo)        Chessiverse Become-a-Bot
   ($6.99-16.99/mo)                |  Aimchess ($7.99/mo,        (1st bot free; Premium $12.99/mo)
  Chessable, Chessly ($89.99/yr)   |   lessons from your games) Streamlit hobby app (10 games)
  Lichess bots, Allie (free)       |  Maia platform + maia      Chessnut Evo (server-trained,
  DecodeChess                      |   bots (free, Lichess       $649+ board)
                                   |   sign-in)                 Maia personalization (research only)
GENERIC ---------------------------+------------------------------------------------ YOUR OWN GAMES
  Fritz 21 (EUR 69.90 once,        |
   legend/personality styles,      |                            >> You vs. You (free; Plus $5.99/mo):
   local desktop)                  |                               Twin built on your machine,
  Pass and Play, friends (free)    |                               phone offline, open source
                                   |
                           YOUR OWN MACHINE / OFFLINE
```

Most products sit in the top half. Chessiverse already holds the top right, with a free entry
point. You vs. You is the only shipped product found in the bottom right. That position is
defined by **privacy, offline use and open source**, and no review found asks for those (see
section 5).

### 4. What customers complain about, ranked

Caveats:

- The App Store pages did not show a star rating for each review, so 1–3 star reviews could not be read first there.
- Trustpilot (Chess.com) was sorted to show recent reviews.
- A theme is marked **thin** if it rests on fewer than 3 reviews.

1. **Cheating and fair play on Chess.com.** 10 of 22 visible 1–3 star reviews, Nov–Dec 2026 ([Trustpilot](https://www.trustpilot.com/review/chess.com)). For example: "This is full of cheats and AI assisted games." and "The anti-cheating system doesn't work". Bots cannot cheat, but Chessiverse already sells exactly this ("Play Without Stress").
2. **Bots don't play like people.** Several Chess.com forum threads by title: ["Why can't bots play more like people?"](https://www.chess.com/forum/view/community/why-cant-bots-play-more-like-people), ["unrealistic bots"](https://chess.com/forum/view/community/unrealistic-bots), ["Why are bots and people so different?"](https://www.chess.com/forum/view/general/why-are-bots-and-people-so-different), ["Why are bots always easier to play against than people with the same ELO?"](https://www.chess.com/forum/view/general/why-are-bots-always-easier-to-play-against-than-people-with-the-same-elo). One reply recommends Maia on Lichess instead. Even human-like bots draw this complaint: a Chessiverse reviewer saw "some odd moves by some of the bots" ([blog](https://www.chess.com/blog/vitualis/chessiverse-review-amazing-600-human-like-chess-ai-bots)), and a Noctie user said players "might become frustrated if the AI seems stuck at one level" ([iOS](https://apps.apple.com/us/app/noctie-chess/id6444289077)).
3. **Price and paywall.** 4 Chess.com Trustpilot reviews (e.g. "Ban you for anything at all and just ask for money half the time too."). Also the [Chessiverse review](https://www.chess.com/blog/vitualis/chessiverse-review-amazing-600-human-like-chess-ai-bots), where cost is the main drawback ("it might not be an acceptable cost"), and the [Aimchess review](https://www.chess.com/blog/SheldonOfOsaka/aimchess-a-review), which cites the paywall. The Chessiverse and Aimchess parts are thin, one review each.
4. **Account bans and support.** 3 each on Chess.com Trustpilot, e.g. "bans paying users for no reason". This theme does not apply to a bot product.
5. **Post-game analysis is weak.** Chess.com: "the advice an analysis after the game is not good." (Trustpilot). Noctie: "the analysis feature still needs significant improvement" (iOS). **Thin**, 2 reviews.
6. **Repetition and boredom with the same bots.** "boring to play against the same chess bots time and again" (Chessiverse review). **Thin**, 1 review.
7. **No guidance on what to do next.** Aimchess: "Needs direction for user to know what to start with" (iOS). **Thin**, 1 review.
8. **Stability.** Chessiverse: "sometimes a little unstable" (Trustpilot). **Thin**, 1 review.

Demand signal, not a complaint: players keep asking for a bot of themselves.

- ["How do I create an engine that plays like me?"](https://www.chess.com/forum/view/general/how-do-i-create-an-engine-that-plays-like-me)
- ["Creating a custom bot from a friend's archived games?"](https://www.chess.com/forum/view/community/creating-a-custom-bot-from-a-friends-archived-games)
- A Lichess thread on an [AI that mimics a specific player's style](https://lichess.org/forum/general-chess-discussion/ai-that-mimics-specific-players-style)

A reviewer who played Chessiverse's bot of himself found it "trained on my games", and it crushed him ([2025-11-22](https://www.chess.com/blog/vitualis/chessiverse-turned-me-into-an-ai-bot-which-crushed-me-chessnut-go-travel-chess)). The want is real, and Chessiverse is already serving it.

Chessiverse has almost no negative public reviews: 12 on Trustpilot, all 4 or 5 stars, and the profile is unclaimed. No public complaint about its Become-a-Bot feature was found.

### 5. The gap

**On the core product, there is no gap.** "Build a bot of me from my Chess.com/Lichess games"
ships today at [Chessiverse](https://chessiverse.com/become-a-bot):

- It needs about 100 games, and the first bot is free.
- 37 legend bots are free there too.
- It also has creator bots and human-like play, [rebuilt on Maia2](https://news.marketersmedia.com/chessiverse-releases-bots-40-a-complete-rebuild-on-maia2-neural-networks-delivering-the-most-human-like-chess-ai-yet/89192473).

A hobby [Streamlit app](https://discuss.streamlit.io/t/create-your-own-chess-bot-app/122488) does a rough version from any username. "The only app that makes a bot of you" would be a false claim.

What is left is narrow, and each item is only as strong as its evidence:

1. **Private, local, offline, open source.**
   - No company server holds the player's games.
   - The Twin is built on the player's own computer.
   - Twins and legends play on the phone with no connection.
   - The code is open source.

   This is a **real structural difference**. Chessiverse, Noctie and Chess.com are all cloud accounts. But **no review or forum post found asks for it**. Treat it as a hypothesis for `/founder-consumer`, not a proven gap.

2. **Learning from the Twin over time.** Examples: dated "you in March vs you now" comparisons, and drills taken from your Twin's recurring decisions.
   - No competitor advertises dated self-comparison.
   - Chessiverse's FAQ already claims "Train against your own digital twin to identify exploitable patterns" ([FAQ](https://chessiverse.com/blog/faq-training-against-chess-bots-with-chessiverse)).
   - Chessiverse Premium includes "Coach Insights".

   **Possible, unverified.** Complaints 5 and 7 (weak analysis, no direction) point here, but both themes are thin.

3. **Share, follow and discover other players' bots.** The Become-a-Bot page does **not state** whether others can play your bot. It says only that games are "private and unrated" and saved to My Bots. Chessiverse does run creator "VIP" bots. **Unknown, not a confirmed gap.**

4. **Price.** Plus at $5.99/mo and $39.99/yr is below every paid plan found. The free core matches Chessiverse's free first bot. This is a **price position, not a moat**: Chessiverse could match it, and the rupee comparison is unverified.

**Bottom line:** You vs. You enters as the private, open-source, offline alternative to
Chessiverse's Become-a-Bot. It does not enter as the inventor of the category. Before you spend
on marketing, test whether 800–2000 players care about "your games never leave your computer"
and "watch your Twin change". If they do not, there is no gap.

### 6. The threat

- **Chessiverse: already here, not a copier.**
  - It has the Twin feature, legends, creator bots, 1000+ bots, Premium revenue and a 7-day trial.
  - Chessable co-founder David Kramaley is listed as a [strategic advisor and investor](https://chessiverse.com/creators/david-kramaley). A [Chess.com blog](https://www.chess.com/blog/vitualis/chessiverse-review-amazing-600-human-like-chess-ai-bots) calls him a co-founder; the sources conflict.
  - It could add a "local/offline" mode or bot sharing faster than You vs. You can build an audience.
- **Maia team (University of Toronto CSSLab): fastest to close the remaining gap.**
  - They published the [personalization research](https://arxiv.org/pdf/2008.10086). Their homepage promotes "mirror your personal play-style from just 20 of your games".
  - They released Maia-3 as free and open source ([Lichess post](https://lichess.org/@/ashtonanderson/blog/introducing-maia-3-free-and-open-source/vCPPRtX3); the page returned 403, so the title comes from search). It is the same prior this project builds on.
  - Their platform is free, with Lichess sign-in.
  - One release would give every Lichess player a free, open Twin with no install.
- **Chess.com: slowest to start, biggest once it moves.**
  - It already ships monthly personality bots, Play Coach with star coaches and Game Review.
  - It has every member's games and 956K iOS ratings' worth of distribution.
  - Chessable, Kramaley's prior company, was sold to Play Magnus in 2019 ([FIDE](https://www.fide.com/from-flashcards-to-chessable/)). Chessiverse's own profile of him says Chessable is now owned by Play Magnus / Chess.com ([profile](https://chessiverse.com/creators/david-kramaley)).
  - A "Play your Twin" button inside Premium would reach more players in a week than an independent app reaches in years.

**Defensive implication.** Running locally, working offline and being open source are not a
moat. Maia-3 is open source, so anyone can ship those three. Chessiverse already ships the core
Twin. Advantage, if any, comes from:

- shipping the comparison and learning loop first,
- the Lichess share-and-follow graph,
- an India-first price.

Each of these needs real-buyer evidence before it is counted on.

Next steps:

- `/founder-consumer`: turn complaints 1–3 and the "Chessiverse already does this" objection into buyer objections.
- `/founder-pricing`: use $0 / $6.99 / $11.99 / $16.99 per month, and record that no rupee price was found.

## The buyer panel

**0 buy · 100 pass** (0% buy) out of 100 simulated buyers. Seed 916936, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

### By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Club player or amateur coach | 10 | 0% |
| Working adult improver (US, UK, EU) | 40 | 0% |
| Student or early-career player (India, SE Asia, LatAm) | 30 | 0% |
| Casual adult who plays daily blitz for fun | 20 | 0% |

### By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Already pays for Chess.com | 22 | 0% |
| Course buyer | 12 | 0% |
| Plays for fun, not study | 16 | 0% |
| Data nerd | 10 | 0% |
| Free-only Lichess loyalist | 20 | 0% |
| Coach-led | 8 | 0% |
| Tries every new chess app | 12 | 0% |

### By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $42,000 to $69,000 | 33 | 0% |
| under $42,000 | 33 | 0% |
| $69,000 and up | 34 | 0% |

### Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| habit | 31 | "I already pay for Chess.com Diamond and use Game Review after my losses. The free app is fine to try, but $5.99 a month on top of that is not happening." (P001) · "I'd probably download the free app and try the Twin out of curiosity, but I wouldn't pay $6 a month. Chess.com already gives me bots and Game Review, and I buy Chessable courses on sale and never finish them, so I know I'd let a subscription sit unused." (P002) |
| need | 30 | "I'd download the free version to poke at the stats and see where the Twin differs from me, since I like numbers on my own play. But I already export PGNs and read Lichess insights, and I don't need a monthly drill on top of that." (P007) · "I already pay for Chess.com and use Game Review after my losses, so a second subscription for the same thing is hard to justify. The free app sounds fun and I might try my Twin once, but I would not pay monthly for it." (P008) |
| price | 28 | "I earn nothing and I just play blitz on my phone for fun, I never study. The free app might be fun to try with my Discord friends, but I'm not paying a subscription for drills." (P004) · "On $30k a year I do not pay a monthly sub for chess. Lichess already gives me analysis and games free, and I would try the free app and probably stop there." (P006) |
| convenience | 10 | "The Twin has to be built on a computer for about an hour, and I only play on my phone. I'd maybe try the free app, but I wouldn't pay $5.99 for something I can't even set up from my phone." (P021) · "I only play on my phone and the Twin has to be built on a computer for an hour. I already pay for Chess.com and use Game Review after losses, so I would not add a second subscription." (P042) |
| trust | 1 | "I'd probably download the free app out of curiosity, but I wouldn't pay. My coach already gives me homework from my games, and I'm not convinced a bot copying my mistakes makes me better rather than just being a fun gimmick." (P093) |

### Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |

### What would flip a no

- Seeing my friends' Twins in the Discord and the weekly drill actually fixing a habit I keep repeating, for under $3 a month.
- Proof that replaying my own costly decisions actually raised people's rating, like a before and after, plus a free trial month so I can see the weekly drills are good.
- If the free version showed me one clear thing I keep doing wrong in about a minute, on my phone, I might think about paying a one-off price.
- If the Twin could be built on my phone quickly and the paid part was a one-time tiny price, or friends in my Discord were all using it.
- Proof that the Twin spots my recurring mistakes better than Game Review does, shown on my own games for free, or a Plus price low enough to count as an impulse buy.
- A one-time price under about $20 for the weekly drills, or a free trial that showed me one mistake I keep repeating.
- Seeing real, exportable numbers on how the Twin differs from me (opening and phase level), plus proof that the Twin actually matches my moves. Then a cheaper yearly price.
- Proof that the weekly drills from my own games fix my recurring mistakes better than Game Review does, and a free trial month to see it.
- A much lower price, around $1 to $2 a month or a one-time fee. Or proof that it finds my habits better than Game Review does.
- A clear, proven result that the weekly drills from my own games raised ratings for players like me, plus a one-time price on sale, like a Chessable course.
- If it let me drop my Chess.com membership, or if the free version already gave me one drill from my losses that actually fixed a repeating mistake.
- If the free Twin worked on my phone with no hour-long setup, and I could just play it for fun, I'd try it, but I still wouldn't pay monthly.

100 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.

## Pricing

_2026-12-10. Inputs: the 100-buyer panel (`founder/panel/answers/`), `founder/competitors.md`,
`founder/numbers.json`. Curves: `founder/pricing-curve.md` (all answers) and
`founder/pricing-curve-monthly.md` (monthly answers only, from `founder/pricing-monthly.csv`)._

**Read this first.** The panel tested the pitch at US$5.99 a month and **0 of 100 bought**.
Price was the main reason for only 28 of them; habit (31) and "I don't need it" (30) came
first. A lower price alone will not turn this panel into buyers. Price is set here so the
first real test is not lost to the wrong number; the offer (`founder/offer.md`) has to do
the rest.

### 1. What buyers said

Every buyer gave four prices in US$. Two problems in the raw answers:

- **Five buyers answered in yearly or one-time terms, not monthly.** P007, P010, P075 and
  P097 gave $8–10 / $20 / $40 / $70, which reads as a yearly price next to their
  reasons. P092 gave $5 / $12 / $25 / $40 and said a one-time price "under about $20" would
  flip it. Mixed in, they pull the curve up. They are removed in the monthly run.
- **Four buyers were dropped by the tool**: P015, P041, P049 and P067 said **no price is a
  bargain** ($0). All four are free-only or price-first buyers. That is a finding: for this
  group the right price is free, and they belong in the free tier, not the paid test.

| point | all answers (96 used) | monthly only (91 used) |
| --- | ---: | ---: |
| PMC (too cheap below) | $1.42 | $1.04 |
| OPP (least resistance) | $4.05 | $1.52 |
| IPP (bargain = expensive) | $3.01 | $3.00 |
| PME (too expensive above) | $6.02 | $5.96 |
| **acceptable range** | **$1.42 – $6.02** | **$1.04 – $5.96** |
| $5.99 sits | inside, at the top edge | **above the range** |

Medians (both runs): too cheap $1, a bargain $2, getting expensive $5, too expensive $8.

**By segment (monthly answers):**

| segment | used | range | IPP |
| --- | ---: | --- | ---: |
| Working adult improver (US, UK, EU) | 36 | $1.52 – $5.99 | $3.04 |
| Casual daily blitz player | 17 | $1.51 – $6.02 | $3.01 |
| Club player or amateur coach | 9 | $1.51 – $6.00 | $3.01 |
| Student or early-career (India, SE Asia, LatAm) | 29 | **$1.00 – $3.99** | **$2.01** |

The student segment's whole range is lower: its "too expensive" point ($3.99) is below the
adults' indifference point. A rupee price should be set for that segment on its own.

**Assumption (owner not asked):** the panel answered in US$ only. No dated exchange rate is
in the pack, so this file does not convert dollars to rupees. Rupee prices are tested
directly with real buyers.

### 2. What competitors charge

From `founder/competitors.md` (monthly price of the plan nearest to Plus):

| competitor | monthly | yearly | what it includes |
| --- | ---: | ---: | --- |
| Chessiverse | $0 for the first bot from your games; Premium $12.99 | from $7.50/mo billed yearly | the same core: a bot from your games, 37 legend bots free |
| Chess.com Gold | $6.99 | $49.99 | 100+ bots, Game Review |
| Aimchess Premium | $7.99 | $57.99 | lessons and drills from your own games |
| Noctie (iOS) | $13.90 | $99.99 | one humanlike opponent, review, puzzles |
| Lichess, Maia | $0 | $0 | analysis, human-like bots |

Like for like: the Twin itself is **free at Chessiverse**, so it stays free here too. What
can be charged for is what sits around it: fresh weekly drills from the player's own games
and dated comparisons. The nearest paid like-for-like is Aimchess ($7.99) and the cheapest
paid chess plan found is Chess.com Gold ($6.99). No competitor rupee price was found.

### 3. What the business needs

`founder/numbers.json` (₹, the India pass): variable cost is the gateway fee, ₹3.52 a pass
(2% plus 18% GST on the fee; an illustrative rate from `docs/APP_LAUNCH_PLAN.md`, not a
quote). Fixed costs are ₹0 a month (Firebase Spark, free hosting). Results from the CFO
tool:

| price | contribution a pass, before the money-back promise | with the promise (20% claims, estimate) | year 1 operating profit, with the promise, 5 passes a month from month 2 |
| --- | ---: | ---: | ---: |
| ₹99 | ₹95.48 (96%) | ₹76.86 (78%) | ₹4,236 |
| ₹149 | ₹145.48 (98%) | ₹115.68 (78%) | ₹6,375 |
| ₹199 | ₹195.48 (98%) | ₹154.50 (78%) | ₹8,514 |

Gateway fee and refunds are scaled to each price in the "with the promise" columns. With no
fixed costs, any price above about ₹4 covers its own cost. Margin does not constrain the
price here; buyers do. The volume is a target tied to the re-test, not a forecast (see
`founder/cfo.md`). ₹199 is shown for the margin only. No buyer answered in rupees, so where
₹199 sits for Indian buyers is unknown and it is not tested.

### 4. The decision

**The price:**

- **India: ₹149 for a fixed 30-day pass, no auto-renewal.** This is already the planned
  first paid test (`docs/APP_LAUNCH_PLAN.md`). Selling a pass with no auto-renew answers
  the most repeated price objection ("Another subscription", 27 buyers) directly.
- **Everywhere else: US$2.99 for the same 30-day pass.** $2.99 is at the indifference
  point ($3.00) in every segment, inside the acceptable range, and below every paid
  competitor plan found. $5.99 a month is **retired as a launch price**: on the monthly
  curve it is above the range.
- The core stays free: the Twin, the legends, share links.

**The ladder:**

1. **Free**: build your Twin on your computer, play it and the legends on desktop and
   phone, share by link. For the free-only buyers (20 of 100 are Lichess loyalists, 4 named
   no price at all).
2. **30-day pass** (₹149 / $2.99): fresh weekly drills from your latest games, your Twin
   rebuilt, this month compared with last month. Step-up reason: new practice every week
   instead of the same Twin.
3. **Year** (planned at ₹999 / $24.99, not sold yet): the same, for 12 months. Offered only
   to a player who has bought a second pass, so the yearly price is set from real renewal
   evidence, as the launch plan asks. $24.99 is an estimate placed under the
   cheapest competitor yearly plan ($49.99); it is untested.

**The opening offer:** a **founding pass** for the volunteer cohort and the waitlist. ₹149 /
$2.99 for 30 days, and founding buyers keep the price they paid (₹149, or ₹99 if bought in the
₹99 test week, or $2.99) on any pass they buy through
2027-12-31. The founding sale closes **2027-01-31**. No "was" price, no countdown that
resets.

**What to test with real buyers:** two prices, both inside the range.

| market | price A | price B | how |
| --- | --- | --- | --- |
| India | ₹99 | ₹149 | two payment links, alternate them by week to the volunteer cohort; count paid passes and second passes |
| US and elsewhere | $2.99 | $4.99 | same pass, two links, alternate by week |

At this cohort size (20 volunteers) the test picks a direction; it cannot prove a price.
Judge by passes paid and second passes bought, never by clicks.

### 5. The panel's price objections, verbatim (for marketing)

1. "Lichess gives me everything for free, so why would I pay $6 a month for drills?" (P055)
2. "A $5.99 sub I would forget to cancel." (P006)
3. "$5.99 a month is also real money when I earn about $9,000 a year." (P016)

These are simulated buyers' words. Use them to choose what to answer. Never quote them as
customers.

### Next

`/founder-offer` builds the pass into an offer and re-tests it on a 20-buyer panel. If the
real ₹149 sale fails, come back here before changing anything else.

## The offer

_2026-12-10. Built from `founder/panel/results.md` (100 buyers, 0 bought), the board's
conditions (`founder/board.md`), `founder/competitors.md`, `founder/pricing.md` and the CFO
tool. Method: the Offers lens in the founder-board skill (a summary of the framework in
*$100M Offers*, in our own words)._

### The offer in one line

**The 30-day pass: ₹149 in India or US$2.99 elsewhere, paid once with no auto-renewal. Every
week you get five positions from your own last week's games where you went wrong, replayed
against your Twin. You get your money back if 30 days pass without the drills showing you a
decision you keep repeating.** The Twin, the legends and the blind test stay free.

### 1. The problem list (in the buyers' words, from the 100-buyer panel)

Before buying:

1. "Chess.com already has bots and Game Review." (27 objections mention it)
2. "Lichess gives me everything for free." (36)
3. "Why would I want to play against myself? I know my own mistakes." (27)
4. "Will this actually make me better, or is it a gimmick?" (16; "proof" is the top flip
   theme, named by 50 buyers)
5. "Another subscription." (27)
6. "$5.99 a month is a lot where I live." (price was the pass reason for 28)
7. "'Stays on your device' is only a claim until I see it." (P020)
8. "I don't want my games uploaded anywhere." (7)
9. "A paid plan with sync sounds like exactly that [uploading]." (P019)
10. Chessiverse already builds a bot from your games for free (competitors.md; no panel
    buyer knew this, real buyers might).

During:

11. "I have to build it on a computer? I only play on my phone." (34)
12. "An hour of building on my own computer sounds like a hassle." (many)
13. "Does it actually play like me?" (P071, P095)
14. "I don't study, so a weekly drill is wasted on me." (casual blitz players)
15. "I'd be paying for drills I'd probably skip." (course buyers)
16. "I can't tell what the paid part gives me that the free part doesn't." (P051, P052)

After:

17. "I'd use it twice and drop it within a week." (tries-every-app buyers)
18. "A sub I would forget to cancel." (P006)
19. "Playing legends' bots sounds fun but I'd try it once."
20. "What if it doesn't help? Then I've paid for nothing."

### 2. Solutions, scored and trimmed

Value to the buyer and cost to deliver, 1 (low) to 5 (high). Cost is founder time plus
cash; all cash costs are from `founder/numbers.json`.

| # | solution | answers | value | cost | keep? |
| --- | --- | --- | ---: | ---: | --- |
| A | **Free blind test**: face your Twin and a generic opponent of your rating, guess which is you | 3, 4, 13 | 5 | 2 | **keep** (board condition; must ship before the pass is sold) |
| B | **Measured claim in plain words**: on 20 Lichess players from 20 countries, out of book, the Twin predicted each player's moves significantly better than a generic human-like opponent at their rating for 13 of 20, and significantly worse for none (E11.2) | 4 | 4 | 1 | **keep** (it is measured; say exactly that, never "it makes you better") |
| C | **Fixed 30-day pass, no auto-renewal** | 5, 18 | 5 | 1 | **keep** |
| D | **Price ₹149 / $2.99** (pricing.md) | 6 | 4 | 1 | **keep** |
| E | **Weekly drill**: five positions from last week's games where you went wrong, against your Twin | 1, 2, 16 | 4 | 3 | **keep**; this is what the pass sells |
| F | **This month vs last month**, dated | 16 | 3 | 2 | **keep** (data nerds asked for numbers) |
| G | **Money-back promise** (below) | 4, 20 | 4 | 2 | **keep**; costed at a 20% claim rate |
| H | **Privacy you can check**: the app works with the network off; the code is open source | 7, 8, 9 | 3 | 1 | **keep**; sync stays out of the pass |
| I | **Phone-only start**: legends and the daily legend guess on the phone, build later | 11 | 2 | 1 | keep as honest framing; it does not solve 11 |
| J | Build the Twin on the phone or in the cloud | 11, 12 | 5 | 5 | **cut**: not deliverable on ₹0 infra (1.3–2.1 CPU-core-hours per 1,000 games) |
| K | Free trial week of drills | 4, 15, 20 | 5 | 2 | **cut from this version; the re-test says add it next** (see section 6) |
| L | Sync across devices | (none asked) | 1 | 4 | **cut** (it also triggered objection 9) |
| M | Coach endorsement or coach seats | coach-led buyers | 3 | 4 | later (APP_LAUNCH_PLAN: pilot with three clubs first) |
| N | "Beat my Twin" share link | 17 | 3 | 3 | free tier, measured as a channel (marketing.md) |

### 3. The stack

- **The core (the outcome):** *Stop replaying the same mistake.* Each week, five decisions
  from your own last week's games where you went wrong, played again against your Twin,
  which makes the move you would have made.
- **Bonus 1, the blind test (free, for everyone):** kills "is it really me?" and "is it a
  gimmick?" with the player's own evidence, not ours.
- **Bonus 2, this month vs last month:** kills "I can't tell what the paid part gives me".
  Dated, from the player's own games, no invented progress numbers.
- **Bonus 3, nothing to cancel:** the pass ends by itself after 30 days. Kills "another
  subscription" and "a sub I would forget to cancel".
- **The guarantee:** *If in 30 days the drills have not shown you one decision you keep
  repeating, ask and get your money back. You keep your Twin either way.* Cost modelled in
  the CFO tool as a 20% claim rate (an estimate; there is no data): ₹29.80 a pass, which
  takes the contribution from ₹145.48 to ₹115.68 (78%). Refunds go through the same payment
  link; the founder approves each one by hand.
- **Urgency, true only:** the founding sale is open to the volunteer cohort and the waitlist and closes
  **2027-01-31**; founding buyers keep the price they paid (₹149 or ₹99 in India, US$2.99
  elsewhere) on any pass bought through 2027-12-31.
  No countdown timers, no "only N left".
- **The name:** **the 30-day pass** (in the app: "30 days against yourself").

### 4. Value equation, before and after (1–10)

| element | v1 pitch ($5.99/mo Plus) | this offer | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome | 5 | 6 | the core is named as an outcome (stop one repeated mistake) |
| Perceived likelihood | 2 | 4 | blind test, the measured E11.2 claim, money-back promise |
| Time to result | 3 | 4 | blind test in the first session; first drill in week 1. The one-hour build remains |
| Effort and sacrifice | 3 | 4 | no subscription, half the price; still needs a computer once |

The scores are the moderator's judgement, not measurements. The two weakest elements are
still likelihood (no outside player has finished a drill yet) and effort (the computer).

### 5. Re-test

`founder/pitch-v1.md` is the old pitch. The new pitch is `founder/pitch.md`. It also fixes a
wording slip in v1, which called the Twin "a bot"; the player's own reconstruction is always
"your Twin".

Re-test: `panel.py --dir founder/panel-offer init --n 20 --seed 916936`, 20 buyers in 2
waves, results in `founder/panel-offer/results.md`. **Caveat:** with n=20 the same seed
deals different cards from the first 20 of the 100-buyer panel. Both are drawn from the
same `customer.json`, so before and after are comparable as rates, not buyer by buyer. The
re-test sits in its own folder so `founder/panel/results.json` (which the plan's verdict
reads) is untouched.

| | v1 pitch | this offer |
| --- | ---: | ---: |
| buyers | 100 | 20 |
| buy | **0 (0%)** | **1 (5%)** |
| pass reason "price" | 28% | 5% (1 of 20) |
| pass reason "habit" | 31% | 35% (7) |
| pass reason "need" | 30% | 40% (8) |
| pass reason "convenience" (computer build) | 10% | 10% (2) |
| acceptable price range (all answers) | $1.42 – $6.02 | $1.00 – $4.98 |

The one buyer (P004, a data nerd): "Three bucks with a refund promise is a no-brainer for a
stats nerd. I'd build the free Twin first, and if it feels like me I'd pay to see the weekly
mistake drills and the month-vs-month numbers."

**What dropped:** price and "another subscription" almost disappeared as reasons. **What did
not move:** need and habit. Casual players still don't study, Chess.com payers still lean
on Game Review, and phone-only players still cannot start. The offer fixed the price
objection; the remaining "no" is about the market and the product, which the offer cannot
fix by itself. One buyer in 20 is within noise.

### 6. The next change the re-test asks for

The most repeated flip in the re-test, in 12 of the 19 no's: *show me one repeated mistake
from my own games before I pay* (a sample, a trial week, a demo). Eight of the 19 mention the
phone, often "commute-sized". So the next version should give
**the first drill free**, right after the Twin is built, as the board also asked ("a first
real result in the first session"). Make it playable on the phone once the Twin is paired. That
moves the pass from "pay to find out" to "pay for more of what you just saw". It costs no cash.
Do it before the founding sale, then re-test with real volunteers rather than another
simulated panel.

### Assumptions made without asking the owner

- The guarantee claim rate is 20% (estimate). Real refunds replace it after the first cohort.
- The weekly drill and the blind test are buildable by the founder before 2027-01-11 (the
  launch plan's sale date). If not, the sale moves; the offer does not ship without them.
- Sync is dropped from the paid tier for now; it was in the v1 Plus list.

Next: `/founder-cfo` with the guarantee cost (done in `founder/cfo.md`), then
`/founder-marketing`.

## The numbers

_2026-12-10. The CFO's note first; below it, the tool's report, unedited except that the
tool prints "$" and every amount here is in rupees, so "$" was replaced with "₹". Inputs:
`founder/numbers.json`. Sources: `founder/cfo-sources.md`._

### The CFO's note

**Verdict: cheap to start, cheap to stop, and not yet a business.** Each ₹149 pass leaves
₹115.68 after the gateway fee and the expected refunds. Fixed costs are ₹0, so every pass
sold is profit and the most cash at risk is the ₹500 ceiling. What is missing is buyers: the
100-buyer panel bought 0 passes, and the 20-buyer re-test bought 1.

- **The margin:** contribution ₹115.68 a pass (78%). Break-even is 0 passes a day, because
  there are no fixed costs. Profit margin at plan: 78%.
- **The plan volume is a target, not a forecast:** 5 passes a month from January 2027. It
  is 100 new free players a month (marketing's goal is 100 by 2027-01-31; the ramp assumes that
  month repeats) times the re-test's 5% buy rate. Rupee and dollar passes count together
  toward the 5. Simulated buyers lean agreeable, so 5% is an upper bound. At that
  volume year 1 makes **₹6,375** operating profit on ₹8,211 revenue, **₹5,875** after the
  ₹500. The 100-buyer panel's own rate (0%) gives **₹0** revenue and a ₹500 loss, the
  only flagged case.
- **The line to watch: volume.** Price and costs barely move the result; volume moves it
  one for one. Price -10%: ₹5,554. Unit costs +15%: ₹6,100. Volume -20%: ₹5,100. Volume
  at 0: -₹500 (`--volume=0`).
- **Cash:** at most **₹500** before it pays for itself, inside the ceiling. At ₹115.68 a pass,
  5 paid passes earn the ₹500 back (4.3 needed). That is why the founding sale's success
  line in `founder/launch.md` is 5 paid passes.
- **The US$2.99 pass** (Gumroad, 10% + $0.50, same 20% refund estimate; scratch run of the
  same tool): contribution **$1.59 a pass (53%)**; 5 passes a month for 11 months gives **$88**
  operating profit on $165. Fees take far more of a $2.99 pass than of a ₹149 one; this is
  where a higher dollar price ($4.99 in the pricing test) matters.
- **What is not in these numbers:** founder hours (unpriced), electricity, and the owner's
  existing hardware and broadband. Any tax on the sale itself (GST on the ₹149, if the
  founder must register) is not modelled; revenue is shown before tax. Store fees are not
  included because the pass is sold by payment link, not in the Play Store.

#### Three ways to improve the margin (each run in the tool)

1. **Cut refund claims from 20% to 10%** (make the first drill free, so people know what they
   pay for): contribution ₹115.68 to ₹130.58 a pass; year 1 ₹6,375 to ₹7,196.
2. **More passes, the only lever that matters:** 30 passes a month instead of 5
   (`--volume=6`) takes year 1 from ₹6,375 to ₹38,251. That needs roughly 600 new free
   players a month at the 5% rate, so this is a marketing problem.
3. **Price:** ₹199 (fees and refunds scaled) takes the contribution to ₹154.50 and year 1 to
   ₹8,514; ₹99 drops them to ₹76.86 and ₹4,236. The rupee price is untested, so pricing.md
   tests ₹99 against ₹149 first and leaves ₹199 alone.

#### The board's money conditions

- [x] **A guarantee the CFO can afford.** At a 20% claim rate it costs ₹29.80 a pass and the
  pass still leaves 78%. At a 50% claim rate a pass would still leave about ₹71 (arithmetic
  from the same inputs: 149 - 3.52 - 74.50), so the guarantee cannot sink the business. It
  can only shrink a small number.
- [ ] **Sell the ₹149 pass to real buyers before building checkout.** Not met yet:
  `founder/launch.md` schedules it.
- [ ] **Plus rebuilt around one measurable outcome.** Done on paper in `founder/offer.md`;
  not measured.

An accountant should check registration, GST and invoicing for selling a digital pass from
India (and to buyers abroad) before the first payment is taken. This is not financial, tax
or legal advice.

---

## Unit economics: You vs. You: the 30-day pass, India first paid test. All money in INR.

Every number below comes from the input file. Nothing is looked up or guessed.

### One 30-day pass

| line | per 30-day pass |
| --- | ---: |
| Price | ₹149.00 |
| Payment gateway fee, 2% of ₹149 (illustrative rate from docs/APP_LAUNCH_PLAN.md, not a quote) | -₹2.98 |
| 18% GST on the gateway fee (same source) | -₹0.54 |
| Expected refunds under the money-back promise: 20% claim rate (estimate, no data) x ₹149 | -₹29.80 |
| **Contribution** (what each 30-day pass leaves to pay the fixed costs) | **₹115.68** (78%) |

### The margin that matters

Fixed costs: ₹0 a month (Firebase Spark plan (free tier; target ₹0, idea.md) ₹0, Hosting of releases and the web page (GitHub releases, Firebase Hosting free tier; target ₹0) ₹0).

- **Break-even: 0 30-day passs a day.** Below that you lose money every month.
- **Profit margin at your plan** (0 a day): **78%** of every sale, after every cost.

### Year 1, month by month

| month | 30-day passs a day | revenue | profit | cumulative (after ₹500 startup) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | ₹0 | ₹0 | -₹500 |
| 2 | 0 | ₹746 | ₹580 | ₹80 |
| 3 | 0 | ₹746 | ₹580 | ₹659 |
| 4 | 0 | ₹746 | ₹580 | ₹1,239 |
| 5 | 0 | ₹746 | ₹580 | ₹1,818 |
| 6 | 0 | ₹746 | ₹580 | ₹2,398 |
| 7 | 0 | ₹746 | ₹580 | ₹2,977 |
| 8 | 0 | ₹746 | ₹580 | ₹3,557 |
| 9 | 0 | ₹746 | ₹580 | ₹4,136 |
| 10 | 0 | ₹746 | ₹580 | ₹4,716 |
| 11 | 0 | ₹746 | ₹580 | ₹5,296 |
| 12 | 0 | ₹746 | ₹580 | ₹5,875 |

- **Year 1 operating profit: ₹6,375** on ₹8,211 of revenue.
- After the ₹500 startup spend: ₹5,875.
- Startup money earned back: month 2.
- Cash you need before it pays for itself: **₹500**.

### What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | 78% | 0 | ₹6,375 |
| Price -10% | 75% | 0 | ₹5,554 |
| Volume -20% | 78% | 0 | ₹5,100 |
| Unit costs +15% | 74% | 0 | ₹6,100 |

No red flags in these numbers. They are only as good as the inputs: check every cost against a real quote.

## Marketing

_2026-12-10. Evidence: `founder/panel/results.md` (100 buyers), `founder/panel-offer/results.md`
(20-buyer re-test of the new offer), `founder/competitors.md`, `founder/offer.md`,
`founder/pricing.md`, `founder/numbers.json`. Panel quotes below are research, never ad
copy._

### 1. Who to reach first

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

### 2. Positioning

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

### 3. Channels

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

### 4. The ten hooks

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

### 5. Budget and the numbers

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

### 6. The 30-day campaign (launch day 2027-01-11)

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

### Rules for everything above

- No fake reviews, follower counts, testimonials, before/afters or "as seen on".
- Panel quotes are simulated research and never appear in ads.
- Disclose any paid partnership. None is planned.
- Claims: only measured ones, with the measurement named. Not legal advice.

Next: `/founder-brand` (voice, promise and copy rules inside the Mirror identity), then
`/founder-launch`.

## Brand

_2026-12-10. Inputs: `founder/marketing.md` (positioning and first audience),
`founder/competitors.md`, `founder/panel/results.md`, `docs/DESIGN.md` (the "Mirror"
identity), `PRODUCT.md`._

**Fixed by the owner, not reopened here:** the name stays **You vs. You**, and the look stays
the existing **Mirror** identity in `docs/DESIGN.md`. This file writes the voice, the promise,
the tagline and the copy rules inside it. It proposes no new name, palette, typeface or logo.
So the skill's "ten name candidates" step is skipped; only the checks on the kept name remain.

### 1. The name: checks the owner still has to run

"You vs. You" says the product in three words, reads the same aloud and on an icon, and
matches the ritual in the app (the two YOUs, the second in pixels). The risk is that it is a
common phrase: it may be hard to register as a mark and easy for others to use. Public
searches only; a trademark lawyer confirms. Nothing is registered until the owner registers
it. Not legal advice.

| check | where | what to look for |
| --- | --- | --- |
| Trademark, US | [USPTO trademark search](https://tmsearch.uspto.gov/) | "YOU VS YOU", "YOU VS. YOU", "YOU V YOU" in Nice classes **9** (downloadable apps), **41** (games, education, online entertainment), **42** (software as a service) |
| Trademark, India | IP India public search ([ipindia.gov.in](https://ipindia.gov.in), Trade Marks, Public Search) | same marks, same classes |
| Trademark, EU / UK | [EUIPO eSearch](https://euipo.europa.eu/eSearch/) · [UKIPO search](https://www.gov.uk/search-for-trademark) | same marks, same classes |
| Domain | the owner's registrar | the .com and .in for youvsyou and close spellings. Not checked here, because the check would send the project name to a third party; the owner runs it |
| Handles | Instagram, X, YouTube, TikTok, Reddit, Lichess team name | "youvsyou", "youvsyouchess" |
| Confusion | `founder/competitors.md` | No competitor found has a similar name (Chessiverse, Maia, Noctie, Aimchess, Chessly, Fritz). Clear on that list |

### 2. The promise and the tagline

**The one-line promise** (what a player can count on, every time):

> **Your Twin plays the moves you would play, so you can see the ones you keep making.**

It is true today in the measured sense: E11.2 shows the Twin predicts a player's moves significantly
better than a generic opponent of their rating for 13 of 20 players, and significantly worse
for none. It promises seeing. Improvement is not measured yet, so it is not promised.

**Tagline, three options:**

1. **"Play against yourself."** (recommended) Already the site's line and the pitch's first
   line. It says the name back in plain words, works in the human voice, and makes no claim
   that needs proof.
2. **"The move you keep making."** The sharpest answer to "Game Review already shows me my
   mistakes" (marketing.md, positioning 1). Use it as a headline for drills and the pass
   rather than the brand line.
3. **"Show me your chess."** Already the onboarding title ("SHOW ME YOUR CHESS." in Geist
   Pixel). Good as an invitation, weak as a tagline without context.

**Assumption (owner not asked):** the tagline is "Play against yourself." because it is
already live on the site and in the pitch; changing it would cost consistency and gain
little.

### 3. The voice

The voice is the two voices the design already has. The human voice speaks to the player; the
machine voice reports. They never mix in one line and the page never explains them.

| adjective | which voice | do | don't |
| --- | --- | --- | --- |
| **Quiet** | human (Newsreader, ochre) | "That was very you." · "It knew you well." Short, one thought, a full stop | "Wow! Your Twin crushed it!" No exclamation marks, no hype words |
| **Exact** | machine (Plex Mono, cobalt, uppercase) | `POSITION 008341 · FAMILIARITY 0.04` · a number only when it was computed, with what it measures | "95% accurate!" or any number nobody measured; percentages without a sample size in marketing |
| **Personal** | both | speak only of the player's own games: "Five positions you have faced many times." | "Players like you often..." or generic chess advice; nothing about other people's games in whispers |

**Before / after**, one line from the old pitch (`founder/pitch-v1.md`):

- Before: "It learns how you actually play from your own past games and builds your Twin, a
  bot that makes your moves, including your habits and your usual mistakes."
- After: "Your computer reads your past games and builds your Twin. It plays the moves you
  would play, your usual mistakes included."

(The "before" breaks the vocabulary rule below: the player's own Twin is never "a bot".)

### 4. Copy rules (for the app, the store, posts and replies)

1. **The player's own reconstruction is always "your Twin".** Never AI, bot, engine,
   computer or model, in any screen, post or ad. (The app has a test for this on screens.)
2. **Everyone else's is "a bot".** A legend's is "Morphy's bot" after the game; during the
   game "Morphy is thinking." A friend's is "their bot".
3. **Other people's bots are unlisted by default.** Copy never invites people to find or
   browse someone else's bot. Only a verified player lists their own bot publicly.
4. **No living players' bots.** Never named, never shown, never hinted at in posts.
5. **Chess.com: your own account only.** Lichess: any public player, unlisted.
6. **Only measured claims.** Name the measurement (E11.2, 20 players) or leave the number out.
   Never "makes you better", "the only app", "the most accurate".
7. **No invented people.** No testimonials, user counts, reviews, ratings or quotes. Panel
   answers are simulated and never appear as customer words.
8. **Privacy, stated as a plain fact.** "Your games stay on your computer." It is true; say it
   once, plainly. Add "your Twin leaves only if you publish it" where publishing exists.
9. **Prices in full.** "₹149 for 30 days, paid once, no auto-renewal." Never a "was" price.
10. **House style.** Plain words, short sentences, no em dashes, no exclamation marks.

### 5. The look: already decided, used as is

From `docs/DESIGN.md`, cited, not changed:

- **Colour:** paper `bg #F3F0E9`, `ink #191816` (15.6:1), the human ochre `#8A5A12`
  (5.2:1), the machine cobalt `#2747D9` (6.2:1); dark-room values in DESIGN.md. Every text
  colour is at least 5:1 on its room, above WCAG AA (4.5:1). Amber is you, cobalt is the
  machine.
- **Type:** Newsreader (human voice), IBM Plex Mono (machine voice), Geist Pixel (titles
  only). All bundled under the SIL Open Font License in `src/pco/play/static/fonts/`.
- **Wordmark and icon:** the wordmark is "you vs. you" with the second "you" in Geist Pixel;
  the icon is the pawn with a cobalt relief (`site/favicon.svg`). Keep both. At 32px, use the
  pawn alone, never the wordmark.

### 6. The first five touchpoints

| touchpoint | what it says and shows |
| --- | --- |
| **The app's first screen** (the landing, `docs/ACCOUNTS_AND_MARKET.md`: "landing page" means the app's first screen) | Title in Geist Pixel: "SHOW ME YOUR CHESS." Under it, the human voice: "Play against yourself." One action. A sample position labelled as a sample |
| **The release page and store listing** | "You vs. You: play against yourself." The three scenes from the launch plan: a recognisable position, the player's decision, a replay of the alternative. Screenshots from the founder's own games or a labelled demo, never an invented player |
| **The pass confirmation** (after the payment link) | Human voice: "Thirty days against yourself start now." Machine voice underneath: `PASS · 30 DAYS · ENDS 2027-02-10 · NO RENEWAL` (example for a pass bought 2027-01-11; always the real expiry). One line on the money-back promise |
| **The first post** (r/chess, hook 1) | Written as the maker, first person: what it is, how it was measured, the blind test, the GitHub link. No adjectives about the product |
| **The reply to the first complaint** | Thank them, say what happened in one line, say what you will do and by when. If they paid, offer the refund before they ask. Never argue in public; move details to the support address |

Next: `/founder-ops`, then `/founder-launch`.

## Operations

_2026-12-10. Inputs: `founder/idea.md`, `founder/offer.md`, `founder/numbers.json`,
`docs/APP_LAUNCH_PLAN.md`, `docs/ACCOUNTS_AND_MARKET.md`, `AI_CONTEXTS/HANDOFF.md`. One
person runs all of it: the founder._

### 1. What happens every day

The product is software, so "the shop" is the release, the volunteers' drills and the
payment link. Steps marked **(seen)** are ones a player sees.

1. Morning, 15 minutes: read the support address, the Lichess team, Reddit and Discord
   replies. **(seen** when answered**)**
2. Check the payment provider's dashboard for new settled payments. For each one, send the
   pass activation (manual, as the launch plan asks: "confirm settled payments before
   activating access"). **(seen)**
3. Weekly drill day (Mondays): build each pass holder's and volunteer's five positions from
   their newest games on their own computer, or confirm the app did it. **(seen)**
4. Answer questions within 24 hours. Log each one (question, minutes spent) in a plain
   spreadsheet: support minutes are a cost the CFO does not yet count. **(seen)**
5. One post or reply round from the marketing calendar (`founder/marketing.md`). **(seen)**
6. Engineering block: fix the top problem reported that day. Desktop regressions and one
   phone smoke test before any release (`docs/APP_LAUNCH_PLAN.md`).
7. Evening, 5 minutes: record the day's numbers (Twins built, drills finished, passes paid,
   refunds) in the same spreadsheet.

The slow first month is the same list with fewer payments; the founder's hours do not shrink
much, because support and posting are most of it.

### 2. Suppliers

There are no physical inputs. The "suppliers" are the payment route and free tiers.

| input | option | public price | terms | source |
| --- | --- | --- | --- | --- |
| **India payments (the ₹149 pass)** | Razorpay Payment Links | 2% platform fee per successful domestic transaction, 18% GST on that fee; setup ₹0, annual fee ₹0 | needs account activation (KYC); whether an individual without a registered business qualifies is an **open question** | [razorpay.com/pricing](https://razorpay.com/pricing/), checked 2026-12-10. Matches `founder/numbers.json` (₹2.98 + ₹0.54) |
| **International payments (US$2.99)**, option A | Razorpay international cards | up to 3% per transaction plus GST on the fee | international payments need separate activation; **open question** | same page |
| **International payments**, option B | Gumroad (merchant of record: it handles sales tax where it has obligations) | 10% + $0.50 per sale through your own link; 30% on sales from its Discover page | on a $2.99 pass that is $0.80 in fees (27%), arithmetic from the published rate | [gumroad.com/pricing](https://gumroad.com/pricing), checked 2026-12-10 |
| Cloud (sign-in, published Twins) | Firebase Spark | free tier | quotas change: re-read Firebase pricing before launch (`docs/ACCOUNTS_AND_MARKET.md`) | owner's project `you-vs-you-chess` |
| Desktop downloads | GitHub releases | free | existing | repo |
| Android distribution | Google Play | one-time developer registration fee, amount to confirm in the console; a new personal account needs a 14-day closed test with 12 testers | **open question**: is the owner's Play Console account personal and new? | `docs/APP_LAUNCH_PLAN.md` |

**Assumption (owner not asked):** the founding sale offers both prices from day one, because
the pitch already promises US$2.99 outside India and the first-100 channel (Reddit, the
Lichess forum) is mostly outside India. Rupee passes go through Razorpay; dollar passes
through Gumroad, which needs no business activation and handles sales tax where it is the
merchant of record. The CFO note includes a US what-if at Gumroad's fee. If Razorpay is not
activated in time, rupee buyers can also use Gumroad at its higher fee.

No real price differed from `founder/numbers.json`, so the CFO does not need a re-run.

### 3. People

One person. A week in the slow first month (estimate, founder's own planning numbers):

| block | hours a week |
| --- | ---: |
| Support and community replies | 5 |
| Posts (marketing calendar) | 3 |
| Weekly drills and pass activations | 2 |
| Engineering (blind test, first drill free, fixes) | the rest of the founder's time |

There is no wage and no payroll. Founder hours are unpriced in the CFO numbers; if the
founder ever pays someone (a moderator, a tester), that is a new fixed cost and the CFO must
re-run. Payroll rules vary by country; ask an accountant before hiring anyone.

### 4. Routines

**A. Activating a pass (every settled payment)**

1. Open the payment dashboard. Confirm the payment is **settled**, not pending.
2. Note the payer's email, the date and the expiry (date + 30 days) in the spreadsheet.
3. Send the activation and the confirmation text from `founder/brand.md` (touchpoint 3).
4. Put the expiry date in the calendar. Nothing renews by itself.

**B. The weekly drill (Mondays)**

1. For each active pass and volunteer, confirm their newest games were imported.
2. Build the five positions. Check each one opens and replays on desktop and phone.
3. Send the "ready" note. For the volunteer gate weeks, send nothing else: the gate counts
   unprompted returns.
4. Record who finished last week's drill.

**C. A complaint or refund request**

1. Reply within 24 hours. Thank them; say in one line what happened.
2. Refund request under the money-back promise: refund in full, no questions, the same day.
   Log the reason in one line (it is the best product research there is).
3. A bug: say when the fix ships. If it lost their data or charged them wrongly, follow the
   incident routine in `docs/APP_LAUNCH_PLAN.md`: pause the affected rollout, restore the
   known-good build, contact the player.
4. Never argue in public. Move details to the support address.

**D. A release (any day a fix ships)**

1. `uv run pytest -q`, `uv run ruff check . && uv run ruff format --check .`, the JS checks.
2. One phone smoke test on the Pixel 9a.
3. Write the one-page release record: commit, device results, known issues, previous working
   release.
4. Publish. Keep the previous release downloadable for rollback.

**E. Weekly close (Sundays)**

1. Fill in the three Monday numbers (`founder/marketing.md`, section 5).
2. Reconcile payments in the dashboard against activations in the spreadsheet. They must
   match one to one.
3. Note support minutes for the week.

### 5. Tools (the smallest stack)

| job | tool | price | why |
| --- | --- | --- | --- |
| Payments | Razorpay Payment Links | 2% + GST on the fee | already in the plan; no setup fee |
| Records, bookkeeping, support log | a spreadsheet the founder already has | ₹0 | 20 to 100 rows; nothing more is needed yet |
| Support | one email address the founder monitors | ₹0 | the launch plan asks for "one monitored support address" |
| Community | a Lichess team, a Discord server | ₹0 | where the first audience already is |
| Cloud | Firebase Spark | ₹0 | existing |
| Releases | GitHub releases | ₹0 | existing |

No checkout, no subscription system, no CRM. The board said to sell the pass before building
checkout.

### 6. Licences, permits and tax (India, solo founder)

Rules differ by place and change. Confirm each with the authority or a professional before the
first payment. Not legal or tax advice.

- [ ] **Payment provider activation (KYC).** Razorpay's requirements for an individual
  seller. Confirm on Razorpay before the founding sale.
- [ ] **GST registration.** Whether selling a digital pass to buyers in India (and abroad)
  needs GST registration at this volume, and whether "online information and database
  access" rules apply. Ask a chartered accountant; this is the "India-specific quote for
  accounting, invoicing and any applicable filing" the launch plan already asks for.
- [ ] **Income tax.** Pass revenue is the founder's income; record it.
- [ ] **Privacy.** India's Digital Personal Data Protection Act and, for any EU buyer, GDPR. The
  app keeps games on the device, but the pass records emails and payments. A short privacy
  note on the release page saying what is kept and how to delete it.
- [ ] **Chess.com terms §4.D.** Counsel before any Chess.com bot is shared beyond its owner
  (already open, `docs/ACCOUNTS_AND_MARKET.md`).
- [ ] **Model and library licences.** The commercial-rights inventory for Maia-3 weights,
  Stockfish (GPL) and bundled fonts (OFL) from phase 0 of the launch plan, before charging.
- [ ] **Consumer rules for the money-back promise.** State it in full on the payment page:
  what qualifies, how to ask, how fast the refund comes.

### 7. Risk register

| # | risk | how likely | how bad | the plan |
| --- | --- | --- | --- | --- |
| 1 | Nobody pays (the panel says 0 of 100) | high | high | the founding sale is the test; at 0 passes by 2027-01-24, go back to `founder/offer.md` (first drill free) before any spend |
| 2 | Volunteers don't finish the first drill (gate fails) | medium | high | stop marketing; fix the drill; re-run the gate. Launch moves |
| 3 | Payment account not activated in time | medium | medium | apply in the first week (launch countdown); fallback is Gumroad at higher fees |
| 4 | Founder is ill or busy for a week | medium | medium | passes do not auto-renew, so nobody is charged for nothing; post a short notice; extend affected passes by the lost days |
| 5 | A Twin build fails on a volunteer's computer | high | medium | the build log and a one-page troubleshooting note; offer a call; count it in "install to first Twin game" |
| 6 | Chessiverse or Maia ships a local or free Twin with drills | medium | high | keep the open-source, offline and weekly-drill differences honest and measured; do not compete on claims |
| 7 | A public complaint (Reddit thread) | medium | medium | routine C; answer once, factually, refund first |
| 8 | A post is removed as self-promotion | medium | low | read each community's rules first; post as the maker; move to the Lichess team |
| 9 | Firebase free-tier quota changes | low | medium | re-read pricing before launch; publishing is optional, the core works offline |
| 10 | A billing mismatch or a pass activated twice or not at all | low | high | weekly reconciliation (routine E); refund on any doubt |

Next: `/founder-launch`.

## Launch plan

_2026-12-10. Inputs: `founder/offer.md`, `founder/pricing.md`, `founder/cfo.md`,
`founder/marketing.md`, `founder/brand.md`, `founder/ops.md`, `founder/board.md`,
`docs/APP_LAUNCH_PLAN.md`. Owner of every task: the founder (solo)._

**Assumption (owner not asked):** launch day is **Monday 2027-01-11**. That is the earliest
date that leaves two weeks to build the blind test and the first drill, and two weeks for the
volunteer gate. It moves if the gate fails. "Launch" means the public free release post and
the founding sale opening; the Play Store production listing comes later (section 2).

### 1. Test before you spend: the founding sale

The [volunteer trial sheet](volunteer-trial.md) has the recruitment draft, instructions, and result fields.
The app has the free drill and the blind comparison. Mark the gates once volunteers have tried them.

The business has almost nothing to spend (₹500 ceiling, ₹0 infrastructure), so the test is
about buyers, not about protecting a big cost. It runs in two steps, and the second only
starts if the first passes.

**Step 1, the free gate (the soft open).** 20 volunteers, recruited 2026-12-14 to 12-27.

- Success line, written before it runs (from the board): **12 of 20 finish the first drill
  and 8 of 20 return the next week without a reminder.**
- Also set now, before it runs: **15 of 20 play a game against their own Twin within 48 hours
  of installing** (install-to-first-Twin-game, a board condition).
- And the blind test: **15 or more of 20 pick which opponent is them.** It is a two-way guess, so
  10 of 20 is chance; 15 of 20 happens by pure guessing about 2% of the time, 11 of 20 about 41%.

**Step 2, the founding sale.** The 30-day pass, paid up front: ₹149 through a Razorpay payment link in India,
US$2.99 through a Gumroad link elsewhere (`founder/ops.md`), offered to the volunteers and the waitlist from 2027-01-11 to 2027-01-31.

- Success line: **5 paid passes by 2027-01-31**, rupee and dollar passes counted together. Five passes earn back the ₹500 ceiling
  (`founder/cfo.md`: 4.3 needed at ₹115.68 a pass).
- Price test inside it (`founder/pricing.md`): ₹149 in weeks 1 and 3, ₹99 in week 2. At this
  size it shows a direction only.
- Compare with the panels: 0% in the 100-buyer panel, 5% in the 20-buyer re-test. If 100 free
  players arrive (the marketing target) and fewer than 5 pay, real buyers are below even
  the re-test; trust them, and go back to `/founder-offer` (first drill free) or
  `/founder-pricing`.
- Refunds count against the line: a refunded pass is not a paid pass.

### 2. The countdown

Critical path marked **(CP)**: if it slips, launch day moves.

| week | task | deadline |
| --- | --- | --- |
| **Dec 10–13** | Apply for Razorpay activation (KYC); note what an individual seller needs | 2026-12-13 |
| | Ask a chartered accountant for the GST and invoicing answer (`founder/ops.md` section 6) | request sent 2026-12-13 |
| | Draft the volunteer recruitment post (hook 1, `founder/marketing.md`) and the Lichess team page | 2026-12-13 |
| **Dec 14–20** | **(CP)** Build the free blind test: your Twin vs a rating-matched generic opponent, guess which is you | 2026-12-20 |
| | Post the recruitment call on r/chess, r/lichess and the Lichess forum; open the waitlist | 2026-12-15 |
| | **(CP)** 20 volunteers confirmed (Lichess players, 800–2000, a computer to build on) | 2026-12-20 |
| | Privacy note on the release page (what is kept, how to delete) | 2026-12-20 |
| **Dec 21–27** | **(CP)** Build the first-drill flow: five positions from the player's own games, replayed against the Twin; first drill free after the build (offer.md section 6) | 2026-12-24 |
| | Volunteers install and build; record install-to-first-Twin-game for each | 2026-12-27 |
| | Volunteers take the blind test; record the result | 2026-12-27 |
| | Start a Google Play closed test with the volunteers who have Android phones, if the owner's Play account is a new personal one (12 testers for 14 days before production) | 2026-12-21 |
| **Dec 28–Jan 3** | Week-1 drill to volunteers (marketing calendar starts) | 2026-12-28 |
| | Create the payment links (₹149 and ₹99 on Razorpay, US$2.99 on Gumroad). Run one real low-value payment and a refund end to end (launch plan, phase 5) | 2027-01-02 |
| | Payment page text: the price in full, the money-back promise in full, "no auto-renewal" | 2027-01-02 |
| **Jan 4–10** | Week-2 drill; count unprompted returns | 2027-01-10 |
| | **(CP)** Gate decision, from the success lines above. Fail: postpone launch, fix, re-run | 2027-01-10 |
| | Release record for the launch build (commit, device results, known issues, previous build) | 2027-01-10 |
| **Jan 11** | **Launch** (run sheet below) | 2027-01-11 |
| **Jan 31** | Founding sale closes | 2027-01-31 |
| **after Jan 4** | Earliest Play production application, if the closed test started Dec 21 and kept 12 testers for 14 days. Not needed for Jan 11 | when eligible |

Brand items are already done: the name, look, wordmark and icon exist (`founder/brand.md`).
There is no team to hire or train; the SOPs in `founder/ops.md` are for the founder.

### 3. Launch day run sheet (Monday 2027-01-11, times in IST)

| time | what | where |
| --- | --- | --- |
| 08:00 | Re-read the gate record. Go only if it passed | spreadsheet |
| 08:30 | Publish the release (desktop builds, Android APK for testers). Keep the previous build downloadable | GitHub releases |
| 09:00 | Smoke test: clean install, build a Twin from a small public Lichess account, play, first drill, phone pairing | Pixel 9a and laptop |
| 09:30 | Test both payment links once more (open them, do not pay) | Razorpay |
| 10:00 | Founding sale note to volunteers and the waitlist: the pass, the price, the promise, the end date (2027-01-31) | email, Lichess team |
| 18:30 | Launch post, hook 2 (18:30 IST is 08:00 US Eastern in January) | r/chess |
| 19:00 | Same post adapted | Lichess forum |
| 19:30 | Short version | Discord |
| 19:30–23:00 | Reply to every comment. Log every install problem | all |
| 23:00 | Record the day's numbers: downloads by channel, Twins built (reported), passes paid | spreadsheet |

**If something breaks** (from `founder/ops.md`, risk register):

- A build fails for many people: pin a reply with the workaround; pull the release back to the
  previous one if the workaround is not simple.
- The payment link fails: say so in the thread; no one is charged; sale end date extends by
  the lost days.
- A post is removed: do not repost; move the conversation to the Lichess team.
- A data-loss or wrong-charge report: stop the sale, refund, follow the incident routine.

### 4. The first 30 days

**Every Monday, the numbers** (from `founder/marketing.md` and `founder/cfo.md`):

| number | target | trigger to change something |
| --- | --- | --- |
| Free players who built a Twin | 100 by 2027-01-31 | under 50 by 2027-01-25: change the hook and try a new community |
| Paid passes (after refunds) | 5 by 2027-01-31 | 0 by 2027-01-24: go back to the offer |
| Refund requests | under 20% of passes (the CFO's estimate) | above it: read every reason before selling more |
| Volunteers still doing the weekly drill | 8 of 20 | under 8: the product problem comes before any marketing |
| Support minutes a week | logged, no target yet | over 5 hours: write the FAQ before posting more |

**Reviews:**

- **Day 7 (2027-01-18):** Which channel brought players who built a Twin? Which hook? What
  stopped people between download and a built Twin? Any pass sold, at which price?
- **Day 14 (2027-01-25):** Is the paid line reachable? Compare ₹149 and ₹99 weeks. What do
  refund reasons say? Is the first drill free yet, and did it change anything?
- **Day 30 (2027-02-10):** Founding sale result against 5 passes. Did any first-week buyer buy
  a second pass (the only renewal signal)? Decide: keep the pass and build the US$2.99 route,
  rework the offer, or stop charging and keep it free while the product improves. Update
  `founder/numbers.json` with real volumes and refunds, and re-run `/founder-cfo`.

Next: `/founder-plan` compiles everything into the business plan.

_The panel is simulated buyers and the numbers are projections from your inputs. Confirm demand with real customers and costs with real quotes before you spend. Not financial, legal or tax advice._
