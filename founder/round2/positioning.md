# Positioning and the "why people come" engine, round 2

_2026-12-10. Method: founder-marketing (positioning, channels, numbers to watch). Evidence:
`round2/board.md`, `round2/gap.md`, `round2/panel/` (20 simulated buyers, compared in
`round2/panel/compare.md`), round 1's `founder/marketing.md` and `founder/competitors.md`.
Panel quotes are research, never ad copy. Every target below is a target set in advance, not a
forecast._

## 1. The positioning statement

Three versions were weighed:

1. **The published self (recommended).** *For ordinary online players who will never be famous
   enough to get a bot, You vs. You is the chess Twin you publish yourself: one page with proof it
   plays like you and a "Play me" link your friends can play on their phone, unlike Chessiverse,
   which keeps public "play me" pages for creators.*
2. **The drill.** *For players who keep losing to the same decision, You vs. You replays the ones
   you made again last week, against your Twin, unlike Game Review, which reads one game at a time.*
   (Round 1's line. Still the right line for the paid pass; it did not sell to the panel either way.)
3. **Privacy.** *The chess Twin built on your own computer, open source, offline.* (Round 1 found
   weak pull: 7 of 100 objections. Stays a supporting fact.)

**Recommended: version 1, as the line for the free product and every shared link.** Version 2
stays the line for the pass. Why version 1:

- `round2/gap.md`: Chessiverse gives creators a page where "Your followers can play you", behind a
  "creator milestone". Ordinary players who want this today host their own Lichess BOT account
  (`Joan_clone`). This is the owner's thesis, and it is the one place public evidence supports it.
- `round2/panel/compare.md`: with a link in the pitch, 7 of 20 buyers said they would send it to
  their group. This is weak support: the re-test pitch had no link to send, and round 2's cards
  included group-chat habits. The buyer in both runs wanted proof it is really them.
- It never claims "play your friend" as new: since 2026-11-29 a free Lichess bot (TobyAlterEgo)
  plays "any Lichess username".

**The one-sentence product** (the board's first condition): *Your Twin, on one page you publish,
that people can play.* Test it on five real players before using it anywhere: can they say it back?

## 2. The differentiators, ranked by evidence

| # | differentiator | evidence for | evidence against | status |
| --- | --- | --- | --- | --- |
| 1 | **Proof it is you: the match number.** How often the Twin's first choice was your real move on your newest held-out games, next to a generic opponent at your rating | Stored per build (`validation.model.top1`, `validation.generic_maia.top1`): the owner 56% against 51% generic. E11.2 found the Twin better on NLL for 13 of 20, worse for none. Nobody else found shows any such number (`gap.md`). Both panel buyers named proof | The gap is a few points, mostly from openings; out of book about +0.3 to +0.4 top-1 points (E5); one synthetic player was below generic. The held-out games also tuned it. Not yet tested on strangers | Computed today, not shown yet. Unique and weak |
| 2 | **You publish yourself; nobody else does it for you.** Unlisted, chosen, removable | Every "play anyone" tool found builds bots without the player's say (`gap.md`). 3 of 20 buyers raised exposure; 2 asked for private by default | No buyer or review asked for consent as a reason to come | Built (publish unlisted, `docs/ACCOUNTS_AND_MARKET.md`) |
| 3 | **You see that you were played.** A count of games played against your bot, and how they went | No tool found tells an ordinary player this. All three board lenses made it a condition. 4 panel flips: "friends playing my Twin" | Not built. No count exists today | To build (spec in `profile-spec.md`) |
| 4 | **The link plays on a phone, offline** | Android plays shared Twins offline today | Android only, not in the Play Store yet. Building your own still needs a computer (4 of 20 buyers) | Built, partial |
| 5 | Private, local, open source | Real structural difference (`founder/competitors.md`) | Weak pull in round 1 (7 of 100); Toby is open source too | Supporting fact only |

**Not differentiators, stop leading with them:** "play your friend" (TobyAlterEgo, free), a page
of ratings and openings (Lichess and Chess.com, free), legend bots (Chessiverse has 37 free),
"a bot of you" alone (Chessiverse, first bot free).

## 3. The growth loop

```
You build your Twin (computer)
  -> you publish your page (one tap, unlisted)
  -> you send the link to one group you are already in (Discord, WhatsApp, club)
  -> a friend opens it: sees your match number, your first moves, "Play me"
  -> they play you on their phone (Android) and the game is counted
  -> you see "played 3 times" and come back; you send it again
  -> the friend taps "Make yours" -> builds their own Twin -> publishes -> sends to their group
```

Where it leaks, in order of how much:

1. **"Make yours" needs a computer.** A friend on a phone cannot close the loop. Until a phone
   build exists, the page must say plainly "on your computer" and offer the legends meanwhile.
   This is the biggest leak and the experiments measure it, they do not hide it.
2. **iPhone and desktop visitors cannot play the link yet** (Android only).
3. **No count, no reward.** Without the play count, step 6 does not happen.

The home moment ("what would you play here?", from your own games) is the reason to open the app
on a day nobody played you. It feeds the loop by keeping the owner around to share again.

## 4. The first three experiments

All at ₹0. Each has a counter that exists or is small to add, a target set before it starts and a
plain fail line. Real players only; the founder's own account does not count.

**E-R2.1 · Does a link bring a second player? (the loop)**

- Do: ship the play and view counts (spec in `profile-spec.md`) and a `from` field on new published bots
  (the bot id whose page the builder came from). Recruit 20 real Lichess players rated 800 to
  2000 (the `founder/launch.md` volunteer route). Each publishes and sends their link to one
  group they are in.
- Count: Firestore `bots/{id}.plays` (games finished against the bot by anyone but the owner) and
  the number of new bots whose `from` is one of the 20. Downloads per release asset from the
  GitHub releases API (`download_count`) as a check.
- Pass (set in advance): **at least 10 of the 20 bots are played at least once by someone else
  within 7 days, and at least 3 new Twins are published with `from` set within 14 days.**
- Fail: fewer than 5 of 20 bots played. Read `bots/{id}.views` first: links not opened means the
  ask failed; opened but not played means the install (APK, not in the Play Store) failed. Only
  the first says the profile is not the centre; then go back to round 1's drill line and keep the
  page as a small share card.

**E-R2.2 · Does the home moment bring people back?**

- Do: ship "what would you play here?" on Today, a position from the player's own games, your
  answer, then your Twin's answer and what you played then. Give it to 10 real players who have a
  Twin.
- Count: the app keeps a local count of days answered and shows it in the machine voice on the
  You tab; volunteers send a screenshot on day 7. Nothing leaves the device unless they send it.
- Pass: **at least 6 of 10 answer on 3 or more of 7 days, without a reminder from the founder.**
- Fail: fewer than 3 of 10. Then the home moment is a novelty; do not build the lower profile
  section on top of it.

**E-R2.3 · Do strangers get the match number?**

- Do: show 10 real players (not volunteers from E-R2.1) a published page, the founder's own,
  labelled as his. Ask two questions: "What does this number tell you?" and "Would you want
  yours?"
- Count: answers written down word for word.
- Pass: **at least 7 of 10 restate it correctly in their own words ("how often it played what I
  played"), and at least 5 of 10 say they want theirs.**
- Fail: fewer than 5 of 10 restate it. Then rewrite the line (see `profile-spec.md` copy) and
  test again before any public post leads with it.

Order: E-R2.3 first (a day, no build), then E-R2.1 and E-R2.2 together once the play count and
the home moment ship.

## 5. What NOT to build now

- **Followers, following, a feed, posts, thoughts.** All three board lenses and the owner agree
  for now. A follower count invites comparison with Instagram that a new app loses, and it is
  a number others create only once there is a crowd.
- **The lower section (bots you downloaded, bots you play, favourites).** Keep only "bots you
  play" as a plain list already in Bots. Add the rest after E-R2.2 shows people come back.
- **A public directory, search or ranking of people's pages.** Others' bots stay unlisted
  (owner rule). Pages carry `noindex`.
- **Bots of living famous players, or anything that hints at them.** Owner rule.
- **Cloud building.** It breaks ₹0 infra. Say "on your computer" instead.
- **Global leaderboards or "beat the most Twins" games.** They need listing and invite cheating.
- **iOS, until the Android loop passes E-R2.1.**
- **A paid profile.** The panel bought nothing for the profile; the pass stays about drills, with
  the first drill week free (11 of 17 flip answers asked for a free sample).

## 6. The numbers to watch weekly (once E-R2.1 runs)

| number | source | "change something" level (target set in advance) |
| --- | --- | --- |
| Published bots played by someone else at least once, this week | Firestore `plays` | under half of the bots published that week |
| New Twins with `from` set | Firestore `bots` | zero for two weeks running |
| Owners who opened the app on 3 or more days | volunteer screenshots (E-R2.2) | under 6 of 10 |

Next: `round2/profile-spec.md` (what the page shows), then `/founder-launch` to date the three
experiments.
