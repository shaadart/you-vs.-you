# Accounts, shared bots and onboarding: the plan

_Written 2026-12-07. Status: the screens are being built (iteration 1 below). Nothing in
the cloud exists yet._

The brief asked for six things: Google sign-in through Firebase, a home screen that shows
your Twin, a short landing screen, bots that anyone can share by link and that update
themselves, onboarding by username while you play legends, and later, paid cloud training.
This page describes what gets built, the flaws in the first version of the idea, and how
each one was resolved. The owner's four answers are recorded at the end.

## What the player sees

| Moment | Screen |
|---|---|
| First open | **Landing.** One line, the mirror (`you` over `YOU`), two actions: *Bring your games* and *Try a lesson first*. No tabs and no sign-in wall. |
| Onboarding | **Where do you play?** Chess.com or Lichess, a username, "This is my account". On a computer the Twin starts building at once. On a phone the build goes to the paired computer. Meanwhile the player is offered a legend to play. |
| While it builds | **Home** says the Twin is on its way, with the live estimate, and offers a legend game and today's lesson. |
| Every day after | **Home is your Twin.** The mirror, one line of facts, *Play your Twin*, and a board showing your usual first move as White, taken from your Twin's own book. Today's lesson and a game in progress are one row each. |
| Bots | **Yours** (your Twin and the players you built), **Shared with you** (bots that arrive by link and stay up to date), then **Legends**. Each bot shows its taste: its usual first move and how often it plays it. |
| Sign-in (iteration 2) | *Continue with Google*, and on iOS *Continue with Apple*. It is never required to play. It is needed to share a bot, receive one, or keep your Twin across phones. |

## Flaws in the first idea, and the fixes

| # | The idea | The flaw | The fix |
|---|---|---|---|
| 1 | The Twin is encrypted so that the app can read it and the user cannot. | The key has to ship inside the app, and the code is open source, so anyone can read the key. The Twin is ~1 KB of learned weights plus an opening book made of the player's own moves: it is their own data, and they can already export it. | Protect what matters: a bot in the market belongs to its builder's account, so a copy cannot pose as the original or push updates to people following it. The Twin stays exportable by its owner. On the phone, app-private storage is already encrypted by the OS (Android file-based encryption, iOS Data Protection), so we add no encryption layer of our own. |
| 2 | Anyone can build a bot from someone else's games, and it is public until that person hides it. | That person usually never learns the bot exists, so they cannot hide it. A public bot named after a living player is the impersonation risk the legends avoided. | **Unlisted by default.** Anyone can build any public Lichess player's bot and share it by link. Only the player, once verified, can list a bot of themselves publicly, and they can take down every bot built from their games. Verification uses Lichess's own sign-in (free OAuth). Chess.com has no open sign-in, so Chess.com bots stay self-only, as today. |
| 3 | We keep a database of everyone's recorded games. | It stores data we don't need, in volumes that cost money, and every user's history becomes our liability. | No games are stored on our side. Devices fetch public games straight from Lichess and Chess.com. The cloud holds only finished bots. |
| 4 | Google sign-in everywhere. | Google blocks sign-in inside embedded web views (`disallowed_useragent`). That covers the desktop window and the phone's WebView. On iOS, offering Google sign-in brings App Review guideline 4.8 into play, which Sign in with Apple satisfies. | Phone: native sign-in through a Capacitor Firebase plugin, with Google on Android and Google plus Apple on iOS. The desktop never signs in: it builds, and the phone, already paired, takes the bot and publishes it. Pairing already exists, so the desktop needs no new account code. |
| 5 | Onboarding: type a username, games are fetched, the Twin appears. | Building a Twin needs a computer (about 1.3–2.1 CPU-core-hours per 1,000 games, E11.1). A phone-only player gets nothing until cloud training exists. | Be honest on the phone: the build goes to the paired computer. With no computer, the player gets lessons and legends now, and cloud training says "coming soon, with Plus". Building a small Twin on the phone overnight is worth measuring later (unmeasured, so not promised). |
| 6 | Shared bots update themselves. | A bot that changes under you mid-streak is confusing, and checking for updates on every open could cost reads. | Each shared bot carries a version number. The app checks once per day per device, in one query for all followed bots, and downloads only those whose version changed. A changed bot says so on its row ("Updated 3 Dec"). |
| 7 | Retrieve the Twin every time. | That spends bandwidth on every open. | Download once, keep it on the device, and play offline. Fetch again only when the version changes. |

## The cloud (iteration 2): Firebase, kept near ₹0

- **Auth:** Firebase Authentication with Google and Apple. Social sign-in is free on the
  standard Firebase Auth tier.
- **Bots live in Firestore, not Cloud Storage.** Cloud Storage now needs the paid Blaze plan;
  Firestore keeps a free tier on Spark. A Twin compresses to about 380 bytes per game (gzip:
  Morphy 211 games 79 KB, Capablanca 597 games 266 KB, Tal 2,000 games 763 KB), so one bot is
  one to three documents of at most 900 KB each (Firestore's limit is 1 MiB per document).
- **No SDK in the page.** The app talks to Firestore over its REST API with the signed-in
  user's ID token: a few hundred lines of `fetch`, nothing heavy in the bundle, and it works
  under the page's `script-src 'self'` policy.
- **Documents:**
  - `bots/{id}`: owner uid, display name, source (`lichess:name`, `chesscom:name` or `file`),
    `subject_verified`, `listed`, version, updated, games, rating, signature, part count.
  - `bots/{id}/parts/{n}`: gzip bytes.
  - `users/{uid}`: linked Lichess name (verified), followed bot ids.
  - Security rules: only the owner writes a bot. Anyone with the id reads an unlisted bot.
    The verified subject can set `listed = false` or delete any bot whose source is their
    account.
- **Cost check before launch.** Read Firebase's pricing page then, because quotas change. The
  design keeps reads at about one per followed bot per device per day, and bytes moved only
  on a real update.
- **Later, cheaper still:** the opening book could be rebuilt on the phone from the same
  public games, leaving about 1 KB per bot in the cloud. That needs a JavaScript port of the
  episode filters and a parity test, so it waits until the number of bots makes it worth it.

## What the owner provides

1. A Firebase project (Google account), with Google and Apple sign-in enabled.
2. An Apple Developer account for Sign in with Apple and the App Store. It is needed for the
   store anyway.
3. A Lichess OAuth app is not needed: Lichess allows public PKCE clients without
   registration.
4. Counsel on Chess.com terms §4.D before any Chess.com bot is shared beyond its owner
   (already open from phase 0).

## Firebase setup

Sign-in is wired for Android (iteration 2). iOS waits for an Apple Developer account. The
project's app configs stay out of git (owner's choice, 2026-12-10).

1. `npx firebase-tools login --reauth` (needs a browser).
2. Create the project and its database (Spark, the free plan):
   `firebase projects:create PROJECT --display-name "You vs You"` (no period: Google refuses
   it), then `firebase firestore:databases:create "(default)" --location asia-south1 --project PROJECT`.
   Create the database before the first rules deploy: a deploy creates a missing one in `nam5`
   (US), and a database never moves. The live project is `you-vs-you-chess` (`you-vs-you` was
   taken). Its database is in `nam5` for that reason, created 2026-12-10.
3. **Console, once:** Authentication → Get started → Sign-in method → Google → Enable. This
   creates the web OAuth client that Android sign-in needs.
4. Register the Android app and its signing keys, then fetch its config:
   `firebase apps:create android "You vs. You" --package-name io.github.shaadart.youvsyou --project PROJECT`,
   `firebase apps:android:sha:create APP_ID SHA1 --project PROJECT` (and the SHA-256), then
   `firebase apps:sdkconfig android APP_ID --project PROJECT --out mobile/android/app/google-services.json`.
   The debug key is `~/.android/debug.keystore`. A release key adds its own SHA-1 later.
5. Rules: `firebase deploy --only firestore:rules --project PROJECT`. They are tested by
   `tests/js/cloud_check.mjs` in the emulator:
   `firebase emulators:exec --only firestore --project demo-youvsyou 'node tests/js/cloud_check.mjs'`
   (Java 21 or later).
6. CI: `gh secret set GOOGLE_SERVICES_JSON < mobile/android/app/google-services.json`.
7. Restrict the API key in Google Cloud (Credentials) to Android apps with this package name
   and SHA-1.

Without `google-services.json` the Android build stops with a message. The plugin would
otherwise crash the app at launch. `mobile/build.mjs` reads the project id from that file
into `www/cloud.json`, and the page shows the Account block on You only when that file and
the native plugin are both present.

## Iterations

1. **Screens (now):** landing, onboarding, Home with your Twin, Bots (Yours / Shared with
   you / Legends) with each bot's taste. No cloud: "Shared with you" explains how bots will
   arrive and still opens bot files on the phone.
2. **Accounts:** native sign-in on the phone, the `users` document, and publishing your Twin
   from the phone.
3. **Sharing (built 2026-12-10, Android):** see "Sharing and following" below.
4. **Verified players:** Lichess sign-in to claim your account, list your bot, and take down
   others built from your games.
5. **Cloud training with Plus:** after phase 3's paid-demand test (`APP_LAUNCH_PLAN.md`).

## Sharing and following (iteration 3, built 2026-12-10)

- **Share.** You → Account → *Share your Twin* publishes your Twin unlisted (as before), then
  opens the system share sheet with `https://you-vs-you-chess.web.app/b/twin-{uid}`. The line
  above the button says what the link shows: your Google display name, your rating and how
  you open, never your games. *Stop sharing* deletes the bot and its parts.
- **The link.** `hosting/public/` on Firebase Hosting (free on Spark): `b.html` reads the bot's
  public facts anonymously from Firestore and draws its usual first move on a board. On
  Android it offers *Play it in the app* (an `intent://` link that falls back to the releases
  page); elsewhere *Get You vs. You*. A bot that was taken down says so.
- **App links.** The manifest claims `https://you-vs-you-chess.web.app/b/*` with
  `autoVerify`; `hosting/public/.well-known/assetlinks.json` lists the **debug** key's SHA-256.
  A release key must add its own fingerprint there. The page also accepts a pasted link or id
  (Bots → Shared with you).
- **Following.** No account is needed to receive or follow: reads are anonymous. A followed bot
  is downloaded once and kept on the phone (`kv.shared`), so it plays offline. Once a day the
  app asks for every followed bot's version in one `documents:batchGet`; only a changed bot is
  downloaded again, and its row says *Updated dd.mm.yy*. A taken-down bot stays playable and
  says *No longer shared*. *Unfollow* (on its Meet screen) removes it and any game against it.
- **The bot document** gained two optional fields, `opens` ("1.e4") and `opens_share`
  (0–100), so a link shows the bot's taste before anything is downloaded. Rules check both
  (`tests/js/cloud_check.mjs`).
- **Finding** (Bots, one field): narrows your Twin, your bots, followed bots and legends by
  name; a pasted link opens that bot (phone); a Lichess username with no match offers
  *Build NAME's bot*, which opens + on Lichess with the name filled in. It never lists
  strangers' bots: they are unlisted until verified players can list their own (iteration 4).
- **Desktop:** following is not there yet. The desktop never signs in, and following there needs the server to
  store bots; it waits for iteration 2 of this round ("finding").

## Owner's answers (2026-12-07)

1. Protection: stop fake copies; owners can export their own Twin.
2. Others' bots: unlisted by default; only the verified player lists or takes down.
3. "Landing page" means the app's first screen, not a website.
4. Order: screens first, then Firebase once the project exists.
