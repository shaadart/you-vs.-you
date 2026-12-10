# Launch plan: You vs. You

_2026-12-10. Inputs: `founder/offer.md`, `founder/pricing.md`, `founder/cfo.md`,
`founder/marketing.md`, `founder/brand.md`, `founder/ops.md`, `founder/board.md`,
`docs/APP_LAUNCH_PLAN.md`. Owner of every task: the founder (solo)._

**Assumption (owner not asked):** launch day is **Monday 2027-01-11**. That is the earliest
date that leaves two weeks to build the blind test and the first drill, and two weeks for the
volunteer gate. It moves if the gate fails. "Launch" means the public free release post and
the founding sale opening; the Play Store production listing comes later (section 2).

## 1. Test before you spend: the founding sale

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

## 2. The countdown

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

## 3. Launch day run sheet (Monday 2027-01-11, times in IST)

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

## 4. The first 30 days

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
