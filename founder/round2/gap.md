# The gap, round 2: is a public "play me" profile of an ordinary player unowned?

_Researched 2026-12-10 from public pages only (founder-competitors method). Every fact links to
its source. Where a page could not be read, this file says so. Question asked: does Chessiverse,
Chess.com or Lichess (or anyone found on the way) offer a public profile of a player's personal
bot, a shareable "play me" page, or a player-style profile?_

## Verdict in one paragraph

**Most of the profile idea is already owned; one narrow piece is not, as far as public pages
show.** Public pages of a player's numbers (ratings by speed, game counts) are owned by Lichess
and Chess.com, free. A player's openings are visible for any Lichess user in the Lichess
opening explorer. "Play a bot of any username, including your friend or yourself" is owned three
times over: Chessiverse (build from any public username, first bot free), a free Lichess bot
called TobyAlterEgo that went live on 2026-11-29 and plays "any Lichess username", and Chess
Avatar. A public page where people play *you* exists only for creators: Chessiverse gives
creators a page and a bot "your followers can play", and gates it behind a "creator milestone".
**What no one was found doing:** an ordinary player publishing their own, consented,
curated page that holds a playable reconstruction of them, shows evidence that it really plays
like them, and tells the owner who played it. That is the owner's thesis, and the creator-only
gating at Chessiverse is the clearest public evidence for it. It is narrow, and it is easy to copy.

## The evidence

| what | who has it | evidence | owned? |
| --- | --- | --- | --- |
| Public profile with ratings by speed and game counts | Lichess, Chess.com | Lichess's public user API returns `perfs` (bullet, blitz, rapid, classical: games and rating) and win/loss counts for any user without login, e.g. [api/user/ChessTwinBot](https://lichess.org/api/user/ChessTwinBot) (read 2026-12-10). Chess.com publishes member stats through its [Published-Data API](https://www.chess.com/news/view/published-data-api) | **Owned, free** |
| A player's openings, for any user | Lichess | "you can also choose the personal explorer of any other Lichess user" ([Lichess blog, Personal Opening Explorer](https://lichess.org/blog/YXMPxxMAACEAy3g4/announcing-the-personal-opening-explorer)). Anonymous use now needs an account ([Lichess blog](https://lichess.org/@/thibault/blog/the-opening-explorer-now-requires-authentication/FSWh9Zg3)) | **Owned, free** |
| Build a bot from your own or anyone's public username | Chessiverse | "Your first bot is free. All you need is a free Chessiverse account." Bots go to "My Bots"; "The games are private and unrated." No share link or public page is described ([Become a Bot](https://chessiverse.com/your-own-chess-bot), read 2026-12-10). Search snippet of the same site: any public Chess.com or Lichess account works ([Chessiverse](https://chessiverse.com/)) | **Owned**, but private to the builder |
| Play a bot of any Lichess username, free, no install | TobyAlterEgo (Lichess BOT by Yosha Iglesias, account created 2026-11-29) | Its Lichess bio: "Play the AlterEgo of any player, past or present: !Magnus Carlsen, !Judit Polgar age 12, !Paul Morphy, or any Lichess username (!yourfriend). Their real openings, their level." (from Lichess's public [online bots API](https://lichess.org/api/bot/online), read 2026-12-10). Toby is "free, open-source", AGPL v3; Alter Ego plays "their openings and their strength at a given time" ([toby.tribychess.org](https://toby.tribychess.org)) | **Owned, free.** Models openings and strength, no claim of move-by-move style. No consent step and no page for the player. It offers living famous players, which this product rules out |
| Clone from a username, in seconds | Chess Avatar | "Enter your Lichess or Chess.com username", clone "ready in seconds", "No registration required to try"; mentions a "public library" and a profile section without saying how they work; no price shown; operator not named ([chessavatar.net](https://chessavatar.net/), read 2026-12-10; `/library` returned 404) | **Owned**; sharing unknown |
| A public page where people play you | Chessiverse creators only | "Your followers can play you on Chessiverse, see your creator page, and watch the bot's rating evolve in line with your own." ([Creators](https://chessiverse.com/creators)). The creator program gives a custom bot once you "Reach our creator milestone" so "your audience can play against 'you' anytime"; the milestone is not defined ([Creator Program](https://chessiverse.com/creator-program)) | **Owned for creators. Gated for everyone else** |
| An ordinary player's own "play me" bot on a public page | DIY Lichess BOT accounts | `Joan_clone` bio: "I am a bot created as a clone of my playing style, @restible, using 2,000 rapid games." `ChessTwinBot` exists with 16 games played ([online bots API](https://lichess.org/api/bot/online), [api/user/ChessTwinBot](https://lichess.org/api/user/ChessTwinBot)). Running one needs an always-on computer and the bot API ([Lichess blog](https://lichess.org/@/thibault/blog/how-to-create-a-lichess-bot/FuKyvDuB)) | **Not owned as a product.** Exists only for people who can host an engine. Shows the want exists in at least a few ordinary players |
| Chess.com: a bot of a member, or a member's "play me" page | Nobody found | No official feature found. Members ask for it: ["Creating a custom bot from a friend's archived games?"](https://www.chess.com/forum/view/community/creating-a-custom-bot-from-a-friends-archived-games), ["How do I create an engine that plays like me?"](https://www.chess.com/forum/view/general/how-do-i-create-an-engine-that-plays-like-me). Chess.com bots are themed personalities and celebrities ([Chessiverse's comparison page](https://chessiverse.com/compare/best-chess-bot-personalities), a competitor's page; treat with caution) | **Not offered.** Chess.com has the games and could ship it fastest |

Could not read: `lichess.org/player/bots` and `lichess.org/@/ChessTwinBot` (403 to automated
fetch; the public API was used instead). Chessiverse's FAQ (116,000 characters) was read in
full; it does not mention sharing a user-built bot.

## What is truly unowned (and how strong each piece is)

1. **Consent and self-curation.** Every "play anyone" tool found (TobyAlterEgo, Chessiverse,
   Chess Avatar) lets a stranger build a bot of a player without asking. None gives the player a
   page they control and choose to publish. **Unowned. Strength unknown**: no buyer has asked for
   consent in any review found.
2. **Proof it is you, on the page.** None of the tools found shows how closely the bot matches
   the person. This app stores, per build, how often the Twin's first choice was the player's real
   move on their newest held-out games, next to a generic model at their rating
   (`personal/profile.py`, `validation.model` and `validation.generic_maia`; the owner's build:
   56% against 51%). **Unowned, and the most distinctive piece**, because it is computed and
   nobody else displays it. The gap it shows is small (a few points, mostly openings), so it is
   unique but not yet persuasive (`profile-spec.md` section 2).
3. **"You were played" for the owner.** Chessiverse's creator pages show a rating evolving; no
   tool found tells an ordinary player that someone played their bot. **Unowned, and not built
   here either**: no play count exists today.
4. **Being played on a phone, offline, from a link.** The Android app plays a shared Twin
   offline. TobyAlterEgo needs a Lichess session; Chessiverse needs an account. **A small edge,
   Android only, and the app is not in the Play Store yet.**

## What this changes

- **"Play your friend" is no longer a differentiator.** As of 2026-11-29 it is free on Lichess,
  no install, typed in a chat command. Any positioning that says "now you can play your friends"
  loses to `!yourfriend`.
- **"A bot for everyone who will never be famous" is supported by the evidence**, but only in
  its consent form: Chessiverse reserves a public "play me" page for creators past a milestone,
  and ordinary players who want one today run their own Lichess BOT account. The thesis is
  only defensible as *you publish yourself, with proof, and you see who played you*.
- **Copy risk is high.** Chessiverse could open creator pages to all users; Chess.com has every
  member's games; Toby is open source and already does the playing part.

Next: `round2/panel/` tests whether buyers care about the consented, proven, "you were played"
version; `round2/positioning.md` builds only on pieces 1 to 3.
