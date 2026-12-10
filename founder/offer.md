# The offer: You vs. You

_2026-12-10. Built from `founder/panel/results.md` (100 buyers, 0 bought), the board's
conditions (`founder/board.md`), `founder/competitors.md`, `founder/pricing.md` and the CFO
tool. Method: the Offers lens in the founder-board skill (a summary of the framework in
*$100M Offers*, in our own words)._

## The offer in one line

**The 30-day pass: ₹149 in India or US$2.99 elsewhere, paid once with no auto-renewal. Every
week you get five positions from your own last week's games where you went wrong, replayed
against your Twin. You get your money back if 30 days pass without the drills showing you a
decision you keep repeating.** The Twin, the legends and the blind test stay free.

## 1. The problem list (in the buyers' words, from the 100-buyer panel)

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

## 2. Solutions, scored and trimmed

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

## 3. The stack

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

## 4. Value equation, before and after (1–10)

| element | v1 pitch ($5.99/mo Plus) | this offer | what moved it |
| --- | ---: | ---: | --- |
| Dream outcome | 5 | 6 | the core is named as an outcome (stop one repeated mistake) |
| Perceived likelihood | 2 | 4 | blind test, the measured E11.2 claim, money-back promise |
| Time to result | 3 | 4 | blind test in the first session; first drill in week 1. The one-hour build remains |
| Effort and sacrifice | 3 | 4 | no subscription, half the price; still needs a computer once |

The scores are the moderator's judgement, not measurements. The two weakest elements are
still likelihood (no outside player has finished a drill yet) and effort (the computer).

## 5. Re-test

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

## 6. The next change the re-test asks for

The most repeated flip in the re-test, in 12 of the 19 no's: *show me one repeated mistake
from my own games before I pay* (a sample, a trial week, a demo). Eight of the 19 mention the
phone, often "commute-sized". So the next version should give
**the first drill free**, right after the Twin is built, as the board also asked ("a first
real result in the first session"). Make it playable on the phone once the Twin is paired. That
moves the pass from "pay to find out" to "pay for more of what you just saw". It costs no cash.
Do it before the founding sale, then re-test with real volunteers rather than another
simulated panel.

## Assumptions made without asking the owner

- The guarantee claim rate is 20% (estimate). Real refunds replace it after the first cohort.
- The weekly drill and the blind test are buildable by the founder before 2027-01-11 (the
  launch plan's sale date). If not, the sale moves; the offer does not ship without them.
- Sync is dropped from the paid tier for now; it was in the v1 Plus list.

Next: `/founder-cfo` with the guarantee cost (done in `founder/cfo.md`), then
`/founder-marketing`.
