# Operations: You vs. You

_2026-12-10. Inputs: `founder/idea.md`, `founder/offer.md`, `founder/numbers.json`,
`docs/APP_LAUNCH_PLAN.md`, `docs/ACCOUNTS_AND_MARKET.md`, `AI_CONTEXTS/HANDOFF.md`. One
person runs all of it: the founder._

## 1. What happens every day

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

## 2. Suppliers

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

## 3. People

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

## 4. Routines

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

## 5. Tools (the smallest stack)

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

## 6. Licences, permits and tax (India, solo founder)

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

## 7. Risk register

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
