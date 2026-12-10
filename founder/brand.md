# Brand: You vs. You

_2026-12-10. Inputs: `founder/marketing.md` (positioning and first audience),
`founder/competitors.md`, `founder/panel/results.md`, `docs/DESIGN.md` (the "Mirror"
identity), `PRODUCT.md`._

**Fixed by the owner, not reopened here:** the name stays **You vs. You**, and the look stays
the existing **Mirror** identity in `docs/DESIGN.md`. This file writes the voice, the promise,
the tagline and the copy rules inside it. It proposes no new name, palette, typeface or logo.
So the skill's "ten name candidates" step is skipped; only the checks on the kept name remain.

## 1. The name: checks the owner still has to run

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

## 2. The promise and the tagline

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

## 3. The voice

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

## 4. Copy rules (for the app, the store, posts and replies)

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

## 5. The look: already decided, used as is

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

## 6. The first five touchpoints

| touchpoint | what it says and shows |
| --- | --- |
| **The app's first screen** (the landing, `docs/ACCOUNTS_AND_MARKET.md`: "landing page" means the app's first screen) | Title in Geist Pixel: "SHOW ME YOUR CHESS." Under it, the human voice: "Play against yourself." One action. A sample position labelled as a sample |
| **The release page and store listing** | "You vs. You: play against yourself." The three scenes from the launch plan: a recognisable position, the player's decision, a replay of the alternative. Screenshots from the founder's own games or a labelled demo, never an invented player |
| **The pass confirmation** (after the payment link) | Human voice: "Thirty days against yourself start now." Machine voice underneath: `PASS · 30 DAYS · ENDS 2027-02-10 · NO RENEWAL` (example for a pass bought 2027-01-11; always the real expiry). One line on the money-back promise |
| **The first post** (r/chess, hook 1) | Written as the maker, first person: what it is, how it was measured, the blind test, the GitHub link. No adjectives about the product |
| **The reply to the first complaint** | Thank them, say what happened in one line, say what you will do and by when. If they paid, offer the refund before they ask. Never argue in public; move details to the support address |

Next: `/founder-ops`, then `/founder-launch`.
