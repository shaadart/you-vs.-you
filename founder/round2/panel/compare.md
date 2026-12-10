# Round 2 panel against round 1

_2026-12-10. 20 simulated buyers (`--quick`), seed 461691, new customer profile
(`round2/customer.json`) and new pitch (`round2/pitch.md`) built around the profile and the "be
played" thesis. Full tally: `round2/panel/results.md`. Simulated buyers, not customers: the buy
rate is an upper bound and the quotes are research, never testimonials._

## The headline

| run | pitch | paid item | result |
| --- | --- | --- | --- |
| Round 1 | Twin + Plus | US$5.99 a month | **0 buy · 100 pass** |
| Round 1 re-test (`founder/panel-offer/`) | Twin + blind test | ₹149 / US$2.99 30-day pass | **1 buy · 19 pass** |
| **Round 2** | Twin + **profile, "Play me" link, play count, match number** | **same** ₹149 / US$2.99 pass | **1 buy · 19 pass** |

The paid item was kept identical to the re-test on purpose, so the right comparison is 1 of 20
against 1 of 20. **The profile did not move buying.** The one buyer in each run was a data nerd.

## What moved (keyword counts over all answer fields, 20 answers each run)

| signal | re-test | round 2 |
| --- | ---: | ---: |
| Says they would make or try the free Twin | 11 | 15 |
| Mentions sending the link to a Discord, club or group chat | 0 | 7 |
| Mentions friends playing their Twin (mostly as a flip condition) | 0 | 5 |
| Mentions the phone and computer split | 8 | 4 |
| Cites Chessiverse or a Lichess bot that copies anyone's style | 0 | 6 |
| Says a public page feels exposing, or asks for private by default | 0 | 3 |
| Says a page with no followers would be looked at once | 1 | 3 |

What this says, carefully:

1. **The profile moves free use and sharing intent, not payment, and only weakly.** Seven buyers
   said they would make the Twin and send the link to their group; in the re-test nobody did. But
   the re-test pitch had no link to send, and round 2's cards were dealt group-chat habits and a
   "shares games with friends" behaviour. This is the pitch and the cards echoing back, not a
   measured lift. Only real people can test it (E-R2.1).
2. **The buyer was moved by the match number.** P017: "the hit-rate against a generic bot of my
   rating is exactly the proof I want." The re-test's buyer (P004) also wanted proof "it feels
   like me". The one Twin-only fact is the strongest pull in both runs.
3. **New objections the profile created:** exposure (P006, P010, P018) and "a page nobody follows
   is a page I'd look at once" (P008, P015). Both were predicted by the board.
4. **The pass is still a drill product sold to people who do not want drills.** Pass reasons:
   need 7, habit 5, values 3, convenience 2, price 2. The re-test: need 8, habit 7, convenience 2,
   values 1, price 1. Same shape. A profile cannot sell a drill pass.

## What did not move, and why it might be the cards

- The customer profile changed (new segments: group-chat students, club players, small content
  makers; new behaviours: shares games, private person, coach). Some shifts above are persona
  shifts, not pitch shifts. The Chessiverse and Lichess-bot objection appears only because round 2
  lists it among the objections (it is real: `round2/gap.md`); round 1 did not.
- The pitch promises things not yet built: a count of games played against you and a profile
  page. If they ship, they must match the pitch.

## Price answers

All 20 gave four prices. Typical "expensive" answer: US$2.50 to $5; typical "too expensive":
$4 to $9. Run founder-pricing's `van_westendorp.py` on `round2/panel/answers/` before changing
the price; the data does not argue for one.

## What would flip a no (keyword counts over 17 non-empty answers; one answer can name several)

1. A free sample or first week of drills that finds one repeated mistake the buyer did not know (11 of 17 non-empty answers).
2. Friends in the group actually playing my Twin (4).
3. Working on the phone, no computer step (4).
4. Private by default, a clear promise nothing is public unless I choose it (2).
5. A club or Discord bundle with a group leaderboard (1, P007).

**One sentence:** the profile is a free growth feature, not a paid one; keep the pass about
drills, give the first drill week free, and test the profile only on whether a shared link brings
a second player (`round2/positioning.md`).

**A correction to the pitch buyers saw.** `round2/pitch.md` says the match number is measured on
"recent games it never saw". Those games were held out from learning the moves but did tune the
Twin's settings, and the gap is a few points (the owner: 56% against 51%). The pitch overstated
the proof slightly; the one buyer who bought on it might not have. Future pitches use the wording
in `round2/profile-spec.md`.
