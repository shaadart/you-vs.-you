# The board, round 2: the profile and "a bot for everyone who will never be famous"

_2026-12-10. Three lenses read `round2/board/brief.md` separately. Memos: `round2/board/offers.md`,
`round2/board/monopoly.md`, `round2/board/product.md`._

## The vote

**3 fund if, 0 pass.** Scores: Offers 4, Monopoly 3, Product 4. **Average 3.7 / 10**, down from
4.7 in round 1. The board did not reject the direction, but it trusts it less than the last one.
Monopoly said plainly that if shared links bring no second users next round, its vote becomes a pass.

## Risks more than one member raised

1. **The thesis names a wish, not a pain.** All three. "I want to be played and to exist" has
   no evidence behind it yet. Round 1 buyers passed mainly on habit (31) and "don't need it" (30),
   and a profile page answers neither. Lichess and Chess.com already give every player a free
   identity page, and Chessiverse already gives a free bot of you. "A bot for everyone who will
   never be famous" describes Chessiverse's free tier, unless something on the page only this
   product can show.
2. **No loop: nothing brings a second visit or a second user.** All three. Bots are unlisted,
   there is no feed, and no play count exists. A profile spreads only when its owner pastes a link,
   and it never changes between visits. Instagram's counts work because other people create them;
   the counts proposed here (games, rating, first move) are already on Lichess.
3. **Being played is invisible to the person who wants it.** Offers and Product. If a friend plays
   your bot and you never see it, sharing has no reward. A profile with no sign of being played
   tells its owner they are ignored.
4. **The link lands on a phone; the Twin is built on a computer.** Offers and Product. A friend who
   opens a profile on Android cannot build their own there (1.3 to 2.1 CPU-core-hours per 1,000
   games on a desktop). Chessiverse starts from a username in the browser.
5. **Copyable.** Monopoly (Offers implies it). Maia-3 and the personalization research are public.
   The 13-of-20 measured edge is real but a visitor cannot see it on a page.

## Where they disagree

- **What the centre is.** Product: the game is the centre and the profile is only the bot's
  cover, one screen with a "Play me" button; cut the lower section (downloaded, played,
  favourite bots) until a second visit is proven. Offers: the outcome ("being played, beating or
  losing to yourself") is the product and the profile is the receipt. Monopoly: neither matters
  until one small, named community shows the link brings a second user.
- **The home moment.** Product calls "what move would you play here?" the best idea in the new
  direction and wants it first. The other two did not weigh it.
- **What a pass guarantee looks like.** Only Offers asked for one tied to the match number.

## Conditions (checklist for the rest of round 2)

- [ ] Write the product in one sentence and pick one of "play yourself", "be played", "a page about
  you". Show it to five real players; if they cannot repeat it, cut. _(Product)_ → `round2/positioning.md`
- [ ] Lead the profile with a fact only a Twin can produce: the held-out match rate (how often the
  Twin's first choice was your real move on your newest held-out games, against a generic
  model at your rating). Check that strangers understand it. _(all three)_ → `round2/profile-spec.md`. Checked after the vote: the gap is a few points (owner 56% against 51%), mostly from openings, so this number is unique but weak.
- [ ] Count games played against each shared bot and show it to the owner, within ₹0 infra. If it
  cannot be built, say the share loop does not exist. _(all three)_ → `round2/profile-spec.md`
- [ ] Someone who opens a link on a phone plays the bot at once, with one clear next step to make
  their own. _(Offers, Product)_
- [ ] Every profile link invites the visitor to build their own Twin, and that is counted. _(Monopoly)_
- [ ] Ship the home moment ("what would you play here?") and test it with 10 real players before
  building the profile further. _(Product)_
- [ ] Choose one small, countable community (a club, a Discord, a Lichess team) and report the real
  share of it reached before adding profile features. _(Monopoly)_
- [ ] Send real profile links to 20 real players; count who plays, shares and returns within a week.
  Near zero means the profile is not the centre. _(Offers, Monopoly)_
- [ ] Still open from round 1: the blind test, install-to-first-Twin-game, the 12-of-20 first-drill gate.

## The strongest version the board can see

Not "an Instagram profile for chess players", but **a "play me" link that proves it is you**. You
build your Twin; you get one page that is the cover of your bot: your name, the one number nobody
else can show (how often your Twin played your real move on your newest held-out games, next to a generic
opponent of your rating), your usual first moves, and a single button, "Play me". You send it to
one friend or one Discord. They play your Twin on their phone at once, and you see that they did
and how it went. Their next step is "now make yours". The home screen gives you a reason to open
the app on a day nobody played you: a position from your own games, "what would you play here?",
with your Twin's answer revealed. Followers, feeds, favourite lists and posts wait until the play
count shows links bring second users. This is narrower than the owner's brief: the profile becomes
a cover for a game, not a destination, and its headline numbers are created by other people's
plays, not copied from Lichess.
