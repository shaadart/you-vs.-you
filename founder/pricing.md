# Pricing: You vs. You

_2026-12-10. Inputs: the 100-buyer panel (`founder/panel/answers/`), `founder/competitors.md`,
`founder/numbers.json`. Curves: `founder/pricing-curve.md` (all answers) and
`founder/pricing-curve-monthly.md` (monthly answers only, from `founder/pricing-monthly.csv`)._

**Read this first.** The panel tested the pitch at US$5.99 a month and **0 of 100 bought**.
Price was the main reason for only 28 of them; habit (31) and "I don't need it" (30) came
first. A lower price alone will not turn this panel into buyers. Price is set here so the
first real test is not lost to the wrong number; the offer (`founder/offer.md`) has to do
the rest.

## 1. What buyers said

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

## 2. What competitors charge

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

## 3. What the business needs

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

## 4. The decision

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

## 5. The panel's price objections, verbatim (for marketing)

1. "Lichess gives me everything for free, so why would I pay $6 a month for drills?" (P055)
2. "A $5.99 sub I would forget to cancel." (P006)
3. "$5.99 a month is also real money when I earn about $9,000 a year." (P016)

These are simulated buyers' words. Use them to choose what to answer. Never quote them as
customers.

## Next

`/founder-offer` builds the pass into an offer and re-tests it on a 20-buyer panel. If the
real ₹149 sale fails, come back here before changing anything else.
