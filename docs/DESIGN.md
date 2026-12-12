# You vs. You — Interface Design

Two layers. **Mirror** is the visual identity: paper, two voices, the board. It is the
source of truth and doesn't change. **Twin** is the experience built on it: you are
not playing a program, you are meeting a version of yourself.

> I → MY GAMES → MY TWIN → THE GAME → THE REFLECTION

Rule for every element: it must help the experience of playing yourself. Anything
else is removed.

---

# Identity: "Mirror"

## Principles

1. **One object, one room.** The board is the hero; everything else recedes. No
   cards, no shadows on chrome, no decoration. Structure comes from alignment,
   whitespace and 1px hairlines.
2. **Two voices, never mixed, never explained.**
   - *Human*: Newsreader, warm paper, an ochre accent. Poetic and short: "That was
     unusual.", "It knew you well.", "We're going through them."
   - *Machine*: IBM Plex Mono, cobalt, uppercase, tabular numbers. Clinical:
     `POSITION 008341 · FAMILIARITY 0.04`, `CASTLE -1.43 · Z 23.1`. Chess notation
     keeps its case inside the machine voice (`1.d4`).

   The two often appear together, the human line first and its machine fragment
   underneath. The page never says why.

   Titles are the one place the machine signs its name: they are set in **Geist
   Pixel**. Everything you read beneath them stays human.
3. **Craft lives in the details.** Exact contrast ratios, tabular numerals, motion
   that eases rather than bounces, visible focus rings, and no layout shift.

## Typography

| role | family | size / line | notes |
|---|---|---|---|
| Titles and headlines (home question, "YOU WON.", "SHOW ME YOUR CHESS.", "YOU / 2026", archive years, build status) | Geist Pixel (Square) 500 | clamp(30–46) / 1.14; large clamp(36–68) / 1.04 | −0.035 to −0.05em; titles only |
| Human-voice statements ("That was very you.") | Newsreader 400 | clamp(28–40) | stay serif even when large |
| The two YOUs (ritual) | Newsreader 400 · Geist Pixel 500 | clamp(60–128) | you in the serif; your Twin, the second YOU, in pixels, ink-2 |
| Lede, whispers (human voice) | Newsreader italic 400 | 20–30 | ink-2 |
| Status in game | Newsreader 400 | 30 / 36 | |
| Machine fragments | IBM Plex Mono 400 | 11 / 17 | UPPERCASE, +0.08em, cobalt |
| Navigation, quiet actions | IBM Plex Mono 500 | 10.5–12 | UPPERCASE, +0.14–0.18em |
| Move list, clock | IBM Plex Mono 400 | 12–12.5 | `tabular-nums` |

Fonts are bundled (OFL; `src/pco/play/static/fonts/`), so the app looks the same on
every OS and works offline.

## Color

Light theme **Paper** and dark theme **Graphite**. They follow `prefers-color-scheme`
unless you choose one in Settings → Appearance (remembered on this device and applied
before the first paint).
Ratios are text contrast against `bg` (WCAG AA ≥ 4.5).

| token | Paper | Graphite | use |
|---|---|---|---|
| `bg` | `#F3F0E9` | `#111110` | the room |
| `surface` | `#FAF8F3` | `#191917` | inputs, popovers |
| `ink` | `#191816` (15.6) | `#ECE8E0` (15.5) | primary text |
| `ink-2` | `#4E4A44` (7.7) | `#B3AEA4` (8.6) | secondary text, the second YOU |
| `ink-3` | `#6B665D` (5.0) | `#8F8A80` (5.5) | labels, quiet actions |
| `rule` | `#DCD6CA` | `#2B2A27` | hairlines |
| `machine` | `#2747D9` (6.2) | `#93A6FF` (8.2) | machine voice, the Twin's mark and arrows, focus |
| `human` | `#8A5A12` (5.2) | `#E3AE52` (9.4) | your mark, your arrows, selection, current nav |
| `check` | `#B4331F` (5.4) | `#F07A64` (6.9) | check, destructive actions |
| `sq-light` / `sq-dark` | `#E6E0D2` / `#B3A994` | `#8C8576` / `#5F594E` | board (Paper; see Boards) |

## Rooms

Besides Paper and Graphite there are two softer light rooms, chosen in Settings →
Appearance. Their color is in the room and on its board. The two voices stay apart:
amber is you, cobalt is the machine. Every text color is at least 5:1 on its
background.

| token | Pink | Blue |
|---|---|---|
| `bg` | `#F6EDF0` | `#ECF0F6` |
| `surface` | `#FBF6F8` | `#F6F8FB` |
| `ink` | `#221A1D` (14.8) | `#141821` (15.5) |
| `ink-2` | `#57474D` (7.6) | `#424A5B` (7.8) |
| `ink-3` | `#6C5A61` (5.6) | `#596173` (5.4) |
| `rule` | `#E8D9DF` | `#D5DCE8` |
| `machine` | `#2E46C2` (6.6) | `#2441CC` (6.8) |
| `human` | `#7E5311` (5.8) | `#7E5311` (5.9) |
| `check` | `#AE2E1D` (5.7) | `#AE2E1D` (5.7) |

Choosing Pink or Blue while still on the default Paper board also selects the room's
own board (Blush or Terminal), and the ribbon shows that change. A board you chose
yourself is kept.

## Boards

Every board has a day tone and a night tone, so a board stays itself when the room
goes dark. Settings shows them all as one continuous checkerboard, a ribbon of every
board in a hue journey from neutral through wood, wine, blush, blue, slate and moss to
ink. The chosen one rises out of it on a spring and is named underneath with its
tones. Paper is the default.

| board | day light / dark | night light / dark |
|---|---|---|
| Paper | `#E6E0D2` / `#B3A994` | `#8C8576` / `#5F594E` |
| Walnut | `#E9D5B5` / `#B08A62` | `#9C8467` / `#6E5640` |
| Wine | `#CFCBC2` / `#A33A44` | `#8C8881` / `#8E464C` |
| Blush | `#F6E4EC` / `#E3A3C0` | `#9B8890` / `#7A5466` |
| Terminal | `#DDE4F3` / `#546AA6` | `#7F8AA6` / `#45589A` |
| Slate | `#DDE2E3` / `#8E9DA3` | `#7E888B` / `#535D61` |
| Moss | `#E4E6D1` / `#8E9A6E` | `#7F8669` / `#565E44` |
| Ink | `#ECEAE4` / `#7A7770` | `#8E8B85` / `#5C5A55` |

- **Black pieces keep 3:1 everywhere.** No dark square, day or night, is darker
  than Paper's night tone (relative luminance ≥ 0.10).
- **Wine** starts from `#7D0D17` on `#CFCBC2` stone. Exact `#7D0D17` gives a black
  piece only 1.9:1, so the red keeps its hue (355°) but is softened and lifted to
  the floor.
- **Terminal** is the machine's own blue, so on it the Twin's last move glows cyan
  instead of cobalt.

## The board

cburnett SVG pieces (inline symbols); last move tinted by who made it (ochre you,
cobalt your Twin); check as a soft radial glow; coordinates in mono at 70% of the
opposite square tone. Drag (4px threshold, 30% ghost origin), click (dots for moves,
rings for captures) or type (`/`, SAN or UCI, unique prefixes). Promotion: an
on-board chooser in the order Q, N, R, B. Your move appears on the board at once,
before the server answers.

---

# Experience: "Twin"

## Vocabulary

The opponent is **you** or **your Twin**: "Current You", "Older You", "Blitz You",
"You · 2024". It is never called an AI, bot, engine or computer in any screen (a
test enforces this on the page's visible text and its copy functions). The
machine voice may name components (`maia3-5m`, Stockfish) only under Settings →
Advanced.

## Navigation

The name sits top left: **you vs. you**, in mono, with the second "you" in Geist
Pixel. That second you is your Twin, so the name shows the idea before you read
anything else.

Three destinations, mono, top right: **PLAY · YOUR STYLE · SETTINGS**. The current
one is underlined in ochre. Routes are hash-based (`#/meet/year-2024`, `#/style`), so
the browser's back button works. There is no Archive tab: your years live on the
home, and old `#/archive` links land there.

## Screens

| screen | what it holds | what it leaves out |
|---|---|---|
| **Home** | Shows instead of telling. Left: "What do you want to do with yourself?" · `PLAY YOURSELF` · **you, by year**: one small tile per year, oldest to newest. Each tile shows the year in pixels, a hairline whose length is how much you played, and your first move as White that year. The current year has an amber dot. Hovering lights the bar amber and shows a small play mark; a click meets that year's you. Years with too few games stay faint. Under that, **the summary line moves**: real facts about you, one after another (games · years · built, your moves remembered, your opening this year, your rating, your busiest year, your versions, your last game). Each stays as long as it takes to read: 5.2 s plus 55 ms per character. The line has weight: a heavily damped spring lifts it away as it fades, and the next one rises from below on a slightly under-damped spring (ζ ≈ 0.72), landing with one soft overshoot. Hovering or focusing it holds the line still; with reduced motion it doesn't move at all. Right: a real position from your recent games that you have faced often ("You've been here 19 times. Your move."). Answer it, and it shows what you usually play there ("Usually O-O: 11 of 19") and what your Twin would play, as two arrows, with the distribution underneath in the machine voice. First visit (no games): "Play against yourself." and the starting position: your first move is compared with players near 1500 ("About 41% of players near 1500 would play e4 too. Yours will learn which one you would play.") → `SHOW ME YOUR CHESS`. Games but no Twin: `BUILD YOUR TWIN` with its estimate (`ROUGHLY 30 MIN · THE FIRST TIME`). | dashboards, feature lists, explanations |
| **Meet** (the ritual) | `YOU` ↓ `YOU` ↓ `PLAY`. Below, which version of yourself: Current You, Older You (your oldest year), Bullet/Blitz/Rapid You (a year chosen on the home shows up here too). One machine line states what the version is (`OPENINGS + STRENGTH · 2021 · STYLE · 2026 · RATING 592 …`). Side: White · Black · Either. On PLAY the second YOU rises into the first and the board appears. | difficulty sliders, Elo inputs |
| **Game** | The board. Above: ■ Your Twin + its version. Below: ● You + typed-move input. Beside: the state in one serif sentence, elapsed time, at most one whisper. `MOVES` (collapsed), `←` `→` (look back at earlier moves: "An earlier position."; nothing can be played there, and a new move returns you to the present), `RESIGN` (two-step), `FLIP`. | evaluation bars, probabilities, metrics |
| **Reflection** | Disclosed one line at a time: `YOU WON.` / `Barely.` → "That was very you." + `MATCH 0.90 · YOU USUALLY 0.82 · 34 DECISIONS` → "You and your Twin parted ways 4 times." + `30 OF 34 DECISIONS IDENTICAL` → `SEE THE DIFFERENCE` · `REPLAY` · `MEET ANOTHER VERSION` · `DONE`. | a move-by-move engine report |
| **See the difference** | One divergence at a time on the board: your move as an ochre arrow, your Twin's as cobalt. "You chose 18.Bf4." / "Your Twin would have chosen 18.Rd1." / "Both were plausible." / "In this position, you have played Rd1 12 times, and Bf4 twice." (or, in a new position, "You have made this kind of move 73 times before."). | |
| **Replay** | The game, step by step (`← →`, clickable moves). | |
| **Your style** (the portrait) | Two voices that never overlap: a small italic serif *you* in amber, then `YOU / 2026` in pixels beneath it. You, then your reconstruction, both readable. Then counts in mono, and observations: one sentence each, its evidence underneath (`CASTLE -1.43 · Z 23.1`). Opening facts from your own counts. One honest line: "A reconstruction from your moves. It imitates what you did, not who you are." | personality scores, radar charts |
| **Settings** | Sources (accounts, last import, look for new games, add a source) · Your Twin (built when, from how many games, new games since, rebuild with its cost: `ABOUT 1 H 10 MIN · EVERY GAME IS READ AGAIN AT THE NEW DEPTH`; while work runs, the live line instead) · Analysis depth (Auto chooses by game count, or select Quick, Balanced or Thorough) · Hardware (parallel analyses) · Appearance (theme: System / Light / Dark / Blue / Pink; board: eight, chosen from the ribbon) · During games (whispers, sound) · Privacy · Data (sizes, Forget your Twin, Forget everything, both confirmed by typing FORGET) · Advanced (temperature, player, model facts, last game PGN). | |
| **Import** | `SHOW ME YOUR CHESS.` · Chess.com · Lichess · PGN → a username or a file → `BRING THEM`. | |
| **Build** | No progress bar; three answers. *What is happening:* "Looking for your games." → "9,499 games found." / "We're going through them." *How far along:* every stage listed: finished ones with their time (`24:50`), the current one with its count (`DECISION 26,404 OF 66,011 · 52/S`, `FIT 7 OF 25`, `TEMPERATURE 3 OF 6`), the ones to come faint. *How long:* "About 25 minutes left." and where the number comes from (`ELAPSED 3:12 · FROM THE PACE SO FAR`). First build: "The first time is the slowest. After this, only new games are read." Always: "You can leave this page. It keeps going, and it will be here when you come back." | percentages, spinners, invented precision |

## Time and continuity

- **Time left is computed, never invented.** The current stage uses its own measured
  pace once a little of it is done. Before that, and for the stages still to come,
  the plan is used: your last build's stage times (when it was a cached rebuild at
  the same depth), or this machine's pace from its last full build, or, on a machine
  with no history, the presets' measured speeds, shown as "roughly". With no basis,
  no number ("ESTIMATING").
- **Words stay coarse.** "Less than a minute", "About 4 minutes", then steps of 5
  minutes, then hours. An estimate never looks more exact than it is.
- **Work is never lost by navigating.** Background work lives on the server. Starting
  it again while it runs joins the same job (`"joined": true`), never a second one
  and never a refusal. A quiet indicator in the top bar follows you everywhere
  (`REMEMBERING · ABOUT 25 MIN`, a slowly breathing cobalt dot), and Home and
  Settings show the same live line. When it finishes elsewhere, the indicator turns
  ochre: `YOUR TWIN IS READY`.
- **Expectations before the wait.** Every button that starts work shows its cost
  first, and why (`THE FIRST TIME`, `1,200 NEW DECISIONS TO READ`, `EVERY GAME IS
  READ AGAIN AT THE NEW DEPTH`).

## Progressive disclosure

During the game, at most three whispers, never closer than 8 plies apart, each
grounded in data:

| whisper | when | machine fragment |
|---|---|---|
| New territory. | the first position you face that you have never faced in that version's games | `POSITION 224622 · SEEN 0×` |
| That was unusual. | your move had < 5% of the probability of your Twin's top choice | `POSITION 351814 · FAMILIARITY 0.04` |
| That position looks familiar. | after ply 16, a position you have faced ≥ 3 times | `POSITION 008341 · SEEN 12×` |

After the game the reflection reveals itself line by line (900 ms, then 700 ms;
instant under reduced motion), and "See the difference" opens the details.

The reflection's words come from numbers computed on your game:
- *Barely / Cleanly*: your worst evaluation during the game (≤ −1.00 is "Barely").
- *You were better, once*: a loss after having been ≥ +1.50.
- *Very you / mostly you / not quite you*: the share of your moves among the Twin's
  three likeliest, against the same share on your own recent real games
  (validation top-3). "You weren't quite yourself." replaces "It knew you well."
  when that share is low.
- *Both were plausible*: both moves had ≥ 10% probability or are within 0.50 pawns.

## Versions

"Current You" is the trained Twin. Other versions are honest approximations and say
so in the machine voice: that period's **openings** (a book built from its games)
and **strength** (its median rating) with the **current style** (the learned
weights). Years need ≥ 150 games; time-control versions use the past year of that
time control.

## Motion

Screens rise 6px and fade in (420 ms). Pieces move in 180 ms. Whispers fade in and
out over 900 ms and leave after 7 s or your next move. The Twin's reply waits
250 ms + 750 ms × (1 − p) so confident moves come fast. Sound is an optional
synthesized wooden tap. Everything is off under `prefers-reduced-motion`.

## Desktop and mobile

- **Desktop:** content centered; the game is the board (up to 720px) plus a quiet
  280px column whose controls sit at the bottom. Text screens are one 760px column
  that starts low on the page.
- **Below 860px:** the board is full width with the two strips; status, whisper and
  controls follow underneath. No card stacks; the navigation tightens to mono
  labels.

## Accessibility

- Keyboard: every control is reachable, with a 2px cobalt focus ring. `/` type a move ·
  `N` meet yourself again · `F` flip · `← →` earlier moves in a game, replays and differences ·
  `Esc` clear · `?` shortcuts.
- The game status and whispers are `aria-live="polite"`; the board has
  `role="img"` with a text description.
- Color is never the only signal: your mark is a circle and the Twin's a square;
  every arrow and highlight is paired with text.

## Third-party assets

| asset | author | license |
|---|---|---|
| Pieces ("cburnett") | Colin M.L. Burnett (via lichess-org/lila) | GPLv2+ |
| Newsreader | The Newsreader Project Authors | SIL OFL 1.1 (`static/fonts/OFL-Newsreader.txt`) |
| IBM Plex Mono | IBM Corp. | SIL OFL 1.1 (`static/fonts/OFL-IBMPlexMono.txt`) |
| Geist Pixel (Square) | Vercel, with basement.studio (npm `geist` 1.8.2) | SIL OFL 1.1 (`static/fonts/OFL-GeistPixel.txt`) |

---

# The shared app (December 2026)

One page for the desktop and the phone: `src/pco/play/static/app/`, served by `pco play`
at `/app/` (`/` redirects; the previous page stays at `/classic` for one release) and
assembled into the Capacitor app by `mobile/build.mjs`. Mirror is unchanged: the same
tokens, rooms, boards, type and two voices. What changed is the structure.

## Places

**Today · Bots · + · You.** On the desktop they sit top right, the + as a small ink
square. On the phone they are a bottom bar (hidden during a game and while a lesson's
answer is up).

- **Today** opens your Twin once you have one (or one is on its way); otherwise the lesson.
  - **Home (your Twin):** the date line, the mirror (`you` in ochre serif over `YOU` in
    pixels), one machine line (`RATING · GAMES · UP TO`), one ink action (*Play your Twin*,
    or *Return to your game*), then one row: *Today's lesson*. On the right, the starting
    position with your usual first move as an ochre arrow, from your Twin's own book ("As
    White, you open 1.e4." / `1.e4 IN 65% OF YOUR GAMES AS WHITE`). On the phone: mirror,
    facts, action, board, row.
  - **While your Twin builds** (a job this page started for you): the pixel `YOU` is faint,
    "Your Twin is on its way. About 25 minutes left.", *Play <legend of the day> meanwhile*,
    and the rows *See how it's going* and *Today's lesson*.
  - **The lesson** (`#/today/lesson`): five positions from a legend's games (or, with a
    Twin, from your own most-visited positions). Guess the move. The legend rotates by day;
    the picker under the title changes it.
  - **Landing** (a first open: no Twin, no lesson played, not yet dismissed): the mirror,
    "Play against yourself.", *Bring your games* and *Try a lesson first*, and one fact line.
    No navigation.
  - **Start** (`#/start`): "Where do you play?" (Chess.com or Lichess), a username, "This
    is my account", *Find my games*. On a computer the build starts and Home shows it; on a
    phone with no pairing it goes to + to pair first.
- **Bots**: Yours (your Twin, and players you built), Shared with you (empty until sign-in:
  "When someone sends you their bot, it lands here and stays up to date"), Legends. Each row
  shows the bot's taste: `OPENS 1.e4 65%`, its commonest first move as White. Building
  someone's bot lives in +.
- **+** builds a bot: *Me, on Chess.com* (your own account, ticked), *Anyone on
  Lichess*, *A PGN file* (desktop). On your computer, free; in the cloud, "coming soon,
  comes with Plus". The phone pairs with the computer here.
- **You**: your face, your name, your cards, your style, your years, then Settings (see
  "Your page and your cards").

## The lesson

- The prompt is a question in the human voice: "Capablanca has Black. His move." The
  game it came from is a machine fragment under the board.
- Answers are judged three ways. *His move* (amber), *close* (his bot gives your move at
  least 15%; half amber), *missed* (ink-3). Five bars show the lesson; the current one is
  an outline.
- On the phone the answer rises as a sheet from the bottom: one human line, one quiet
  sub-line, the bot's top three in the machine voice, then Next. Its top edge takes the
  answer's colour. On the desktop it sits in the text column.
- "See what happened" plays the real game on from there, one move at a time.
- The end leads with the score in pixels (`4 / 5`, halves as ½), then "You think like
  Capablanca: 62%." The number is the mean of your last 40 answers to him. A streak counts
  days with a finished lesson, shown top right as a small amber square (outlined when
  today is still open). No XP, hearts or leagues.

## Words

Your reconstruction is still **Your Twin**. Everyone else's is a **bot**: "his bot" for a
legend ("His bot saw it too."), "their bot" for someone you built. A legend's bot is
named for him in the game ("Morphy is thinking."). After the game it is "Morphy's bot",
because it is an imitation, not the man. Whispers speak only of your own games, so none
appear against a bot.

## Faces

Every bot has a face: 32 × 32 pixels in two inks and an accent, after the 1-bit portraits
of early personal computers. The face is the object on its own screen, as the board is in
a game: a hairline frame, no card. Code: `static/app/face.js` (pure), `maker.js` (the
screen), `#/face/you` and `#/face/player:<name>`.

- **Colour.** Eight inks (deep), eight grounds (light), eight accents. Every ink is at
  least 4.5:1 on every ground (`tests/js/face_check.mjs`). "Swap ink and ground" gives a
  night portrait. A face keeps its own colours in every room.
- **Three ways to make one, one face.** *Parts*, *From a photo*, *Draw*. Parts sit in seven
  tabs, the places a person looks: **Looks** (eight starting faces), **Face** (face shape,
  details), **Hair**, **Eyes** (eyes, brows, glasses), **Mouth** (mouth, nose, facial
  hair), **Headwear**, **Wear** (clothes, ears). Every option is drawn on your own face; small
  parts (eyes, brows, glasses, nose, mouth, facial hair, details, ears) are shown close up. On
  the phone the tab row stays under the face while the pictures scroll.
- **For everyone, in as few parts as it takes.** No skin tones: a face is ink on a ground,
  the way a computer draws one, and colour is the person's own choice of ink, ground and
  accent. Hair includes locs, coils, braids, an afro and a buzz; headwear a hijab, a turban,
  a headwrap and a kufi; a long beard; a bindi, a nose ring and a hearing aid.
- A face is a base (its parts, or a photo's pixels) plus **touches**: what
  the pen painted sits on top and survives a new photo, new parts or a new screen, so a
  Twin's face can be corrected a little at a time.
- **The photo path, all on the device.** Find the face (the browser's `FaceDetector` where
  there is one; else skin after a grey-world white balance, then the subject's brightest
  patch, then its silhouette). The maker frames the head automatically. It leaves room for
  the crown and sides, and follows connected strands on a plain backdrop. If the browser
  only has the colour and silhouette estimate, the maker falls back to the full source
  unless the closer crop removes only the backdrop. A neck or shoulders are optional.
  **Tilt** rotates the photo around the face centre. Two browser eye landmarks provide an
  initial correction. **Fit whole photo** restores the full source even after tilt. Background
  lift is optional. It uses edge and centre palettes. Relight the face
  (one gamma to bring its median to the middle). Then a screen: **Portrait** (default:
  darks solid, one checker shadow, the cut-out's edge as an outline, and the features
  assembled: eyes, brows, nose and mouth found where they must be, by local contrast at
  3× the grid), **Shade** (solid, checker, paper) or **Dots** (error diffusion).
- **Legends** are made by the same path from free photographs
  (`scripts/legend_faces.mjs`: Commons sources, licences, sha256), with `parts` beneath.
- **Measured, not eyeballed.** `node scripts/face_bench.mjs` changes the legends' photos the
  ways real photos differ (dim, bright, under- and overexposed, flat, warm, cool, noise,
  soft, moved, closer, further) and reports how much of the face stays and how far the
  features move, and how well framing finds the face on known placements.
- Storage: `faces.json` beside the library on the desktop, IndexedDB on the phone.
  Forgetting everything forgets faces. Your Chess.com picture comes only from Chess.com's
  image host, at most 2 MB (`fetch_avatar`).
- **Match portraits.** Your side shows the cropped 96 × 96 JPEG if you saved a photo.
  The opponent uses its pixel portrait when available. Empty seats use the same pawn
  artwork as the board, with a human or Twin accent. The full source is used in memory.
  Only your cropped JPEG and the pixel portrait are saved locally, and the JPEG is never
  included in bot export or pairing. **Remove my match photo** leaves the pixel portrait.
  The legends use their existing archival portraits in matches.

## Your page, your posts and your cards

**You** is laid out the way every profile is, so nobody has to learn it, in Mirror's hand:
your `@handle` small at the top, with Private or Public and a share icon at the right; your face in its hairline frame (a tap opens
the maker) beside three counts, *Games*, *Rating* and *Downloads*, each a pixel number over a
mono label (a dash until it is measured: downloads exist only once your page is published);
then your name small (`you` in ochre serif, the name in pixels), your bio in the serif, and up
to five links, each a title underlined in your face's accent with its site in the machine voice.
Then one row, the same on every device, before the tabs: *Play yourself* (the one ink
action), *Edit profile* in a hairline, and Settings as a hairline square. Under the tabs (Posts · Style ·
Played · Saved · Loved) your squares sit three to a row, edge to edge on a phone, with no
heading: a **(+)** square first, then your posts newest first, then the cards your games made.
A card you don't want shown is hidden from its own screen (*Hide from my page*); a line under
the grid says how many are hidden and brings them back.

- **Edit profile** (`#/edit`): your name (the name your games are under shows beneath it), a
  bio of up to 160 characters with *Write it from my games* (your strongest measured lines in
  your own voice), and up to five links with a title each, moved up and down with arrows. A
  link without a scheme gets `https://`; anything but http(s), or an address with a login in
  it, is refused at the field (`cloud.webLink`, checked again by `firestore.rules`).
- **Posts** (`posts.js`, `studio.js`, `#/post`): one 1080 square that is yours. A post is a
  short list of items, not pixels: words (Serif, Pixel or Mono; any size; ink, accent or soft;
  left, centre or right), a finger's lines (a smooth pen in three widths, or a pixel pen that
  paints whole cells as the faces are drawn; ink, accent or ground), stickers cut from your own
  face (*Your face*, *Cut out* with no ground, *Framed* with your handle, *Close up*, *Eyes*),
  the wordmark, a *Rating* stamp with the measured number, and a rule. The ground is one of the
  four colourways, so words stay readable, and every post follows your face when it changes.
  *Your games* starts a post from any measured card (its words, face and bar become items you
  can move) or adds one of your measured lines. Tap to choose, drag to move, pinch or wheel to
  size, double-tap words to change them; Undo and Redo, arrow keys and Delete work too. A new
  thing lands where it covers the least of what is already there. A post left unsaved comes
  back when you return.
- **Guides.** While anything moves or changes size, a grid fades in behind it, faint cobalt
  hairlines: the rule of thirds, the golden section (0.382 and 0.618 of the side), or the
  board's eight squares, chosen with the grid switch by Undo (*Off* hides them). Edges and
  centres snap to its lines and to the middle within 14 px of 1080, and the line snapped to
  shows in ochre. It fades out half a second after the finger lifts; it is never in the picture.
- **Made, then posted, then shared.** The studio has one action, *Post* (or *Save* when
  editing). A post keeps the face and colours it was posted with (`post.face`: three colours
  and the 32 × 32 pixels), so a new accent or a new face never repaints it. Posting opens the
  post itself (`#/view/id`): only there do *Save image* (*Share image* on the phone) and
  *Embed code* appear, with *Edit* and *Delete* below a hairline.
- **Voice** (`voice.js`, the studio's Voice tab): up to 1:30 of your own voice. *Record* is a
  hairline button with a red dot that turns into a stop square. The waveform always spans the
  whole width: while you speak, bars grow from the left edge to a red line and then scroll,
  newest at the right edge; once the note is whole, all of it is gathered or stretched across
  the width (every peak kept), heard bars in ink, the rest in `--ink-3`, a line at the place it
  has reached (ochre while playing). The waveform is the seek bar: tap or drag anywhere on it
  and play goes on from there. It redraws when the window or the light changes. A note may
  have a **title** (up to 60 characters); it goes on the square in pixels above the words and
  heads the posted view. The words:
  - **Android:** once the note is whole, the phone's own speech recognizer reads it
    (`TranscribePlugin.java`: a 16 kHz copy through a pipe, one segmented session, on the device
    whenever the phone has an on-device recognizer, else the default one asked to prefer
    offline). Any Android 13+ phone with a recognizer, not one maker's.
  - **A computer:** Chrome's recognizer writes along while you speak, but only its local model
    (`processLocally`); one that would send the voice away is never used.
  - **Everywhere, always:** the words are a text box. *Play* at 1×, 0.75× or 0.5× and type or
    correct along. *Put it on the square* adds the waveform (a `wave` item, the note's own
    bars) and the words once; after that they are yours to move and change.
  The sound stays in the device's database (IndexedDB), named by the post; sounds no post
  names are cleared. The posted view shows the title, plays it with the same full-width
  waveform (seekable), shows the words, saves the sound, and the embed becomes one `<figure>`: the picture over an `<audio>`
  player carrying the sound. A voice post's square in your grid wears a small waveform mark.
- On a phone the studio is the whole screen: the square edge to edge and pinned at the top,
  the tools under it, the tab bar gone. The chosen item wears a dashed cobalt hairline, the
  machine's colour, drawn only on the screen, never in the picture.

The old "Your chess, unwrapped" story is gone (`#/wrapped` opens the cards). In its place,
**cards** (`cards.js`, `#/cards`): every measured thing about you as a 1080 × 1080 picture.
*Make it yours* turns the card on screen into a post.
The first card is your name and your line; then one per trait the server measured, strongest
first. The trait's line turns into your own voice ("You often delay castling." becomes "I often
delay castling."), its title stays the name, its evidence stays in the machine voice. Nothing
on a card is written by hand except your own line.

- **Dressed in your face.** Four layouts (*Plate*: the face framed at the top, the words from
  the bottom up; *Quote*: your words large under an ochre quotation mark; *Poster*: the title
  in pixels across the card; *Sticker*: the face large, the title under it) and four colourways
  (*Your colours*: your face's ground and ink; *Night*: swapped; *Bright*: your accent as the
  ground, deepened until text reads at 4.5:1; *Paper*: the app's own). Every card has your
  handle and the wordmark at the foot. New cards take turns through the layouts; each card
  keeps the look you chose, on this device.
- **The studio** shows the card large in a hairline frame; under it the words (every card as
  a small picture), the layout (your card drawn four ways) and the colours. Arrow keys or a
  swipe move through the cards. *Save image* downloads the PNG; on the phone it opens the
  share sheet (Capacitor Filesystem + Share). *Embed code* copies one `<img>` tag with the
  picture inside it and the card's words as its alt text, so it works on any site with no
  other file.
- Measured: `tests/js/cards_check.mjs` checks every server line comes out in the first
  person, every layout keeps its words on the square, and text reads at 4.5:1 on every
  colourway for every face the maker can make. `tests/js/posts_check.mjs` checks what a post
  may keep, that words wrap inside their box, that a card becomes a post line for line, that
  a pixel pen leaves no gaps, and which links are refused.

### Pose and editable portraits

**One pixel renderer.** A new player can start with parts or a straight-on photo. Twin portraits
and the archive portraits share the 32 × 32 composition, ink, ground and accent. The packed grid is 256 bytes
before base64. For the legends, keep the source, checksum and crop alongside the generated
pixels so the same renderer can reproduce each portrait. Use public-domain or CC0 archive
sources and respect the existing restrictions on likenesses. [Morphy source](https://commons.wikimedia.org/wiki/File:Paul_Morphy_1859_photo_portrait.jpg) · [Capablanca source](https://commons.wikimedia.org/wiki/File:M._(Jos%C3%A9_Ra%C3%BAl)_Capablanca,_champion_d%27%C3%A9checs_-_btv1b53045803j.jpg) · [Tal source](https://commons.wikimedia.org/wiki/File:Mikhail_Tal_1973.jpg)

**Roll, yaw and pitch.** Roll is the angle of the line joining the eyes, `atan2(Δy, Δx)`.
Rotating around the crop's face centre levels the eyes before the existing portrait screen.
Yaw (looking sideways) and pitch (looking up or down) change the projected geometry and
which features are visible. A later photo-to-parts fitter could use a small set of canonical
3D anchors and minimize weighted landmark reprojection error, giving obscured or unreliable
features zero weight. Camera calibration matters for full perspective pose. Start with one
front view. If a feature is still uncertain, offer an optional three-quarter view or a manual
part choice. Combine measurements only where the feature is visible and leave ambiguous
parts for the maker to choose. [OpenCV pose estimation](https://docs.opencv.org/4.x/d5/d1f/calib3d_solvePnP.html)

**What the models can supply.** YuNet returns a box, two eye points, a nose tip and two mouth
corners. These can frame a head and estimate roll, with limited information about the eye
or mouth shape and occlusion. MediaPipe Face Landmarker supplies a denser face mesh and a
pose transform to evaluate for fitting. Hair is outside the mesh. If the maker needs an
automatic hair outline, evaluate a hair segmenter separately against the existing part picker.
[OpenCV YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) · [MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) · [MediaPipe Image Segmenter](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter)

**Results on the pinned portraits.** Twelve synthetic 2D rolls gave 0.813 mean pixel
agreement with the original, rising to 0.907 with the known inverse angle. YuNet got 0.420
mean framing IoU across 12 placements, compared with 0.185 for the current fallback. It
found 11 of 12 faces and averaged 2.8 ms per placement in a warm, single-threaded native
ONNX Runtime session. YuNet's roll estimate averaged 7.2° error relative to its own
untilted estimate under the synthetic rotations. This is a development benchmark on three
archive sources. It provides no measurement of real yaw/pitch, occlusion, or results
across different lighting and appearances in new users. The shipped maker uses browser
landmarks where available and a manual tilt control. The desktop browser currently lacks
the phone bundle's ONNX runtime, whose WASM file is 14.2 MiB.

Reproduce the optional detector experiment with the existing Python environment and the
checksum-pinned `face_detection_yunet_2026may.onnx` from OpenCV Zoo:

```sh
node scripts/face_bench.mjs --yunet /path/to/face_detection_yunet_2026may.onnx
```

Before shipping a learned fitter, benchmark real front and three-quarter views with explicit
photo consent, alongside the archive set. Track missed faces, bad crops, visible-feature
error, time on a low-end phone, and how often users keep the first result or correct a part.
Break down misses across lighting, skin tones, hair styles, glasses and occlusions so an
aggregate score cannot hide a consistently poor experience for a group.

### Worldwide portrait tuning

`node scripts/portrait_bench.mjs` replays 35 candidate settings and the prior renderer.
The pinned manifest records the image licence, attribution, original Commons page,
checksum, and whether an image belongs to the tuning set or the holdout. It contains 198
portrait photographs drawn from categories associated with 36 countries across six
regions. These are photographs used as profile-picture inputs. Geographic tags describe
the source categories. The photos stay in the ignored development cache. [Wikimedia Commons portrait categories](https://commons.wikimedia.org/wiki/Category:Portrait_photographs_by_country) · [Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reuse)

The holdout comprised 39 images, selected by a stable hash within each region before any
rendering scores. Each candidate was scored on the other 159 portraits. Each clean image
had the same five simulated changes: dim light, bright exposure, warm light, side lighting
and sensor noise. A score combines 65% same-portrait foreground overlap and 35% agreement
with local dark strokes near the eyes, nose and mouth, with a penalty for very sparse or
very dark output. Each region contributes equally. Foreground overlap uses the Dice score,
which gives no credit for blank background matching. The source crop and landmark windows
come from the same fixed development-only YuNet pass for every candidate. [YuNet model](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet)

The experiment measures the effect of sharpening, fine-mark threshold, shadow coverage and
how much detail is cleared before the simplified features are drawn. It measures rendering
after framing. The score cannot establish whether someone recognizes themself, and the
landmark filter leaves out many heavily obscured or difficult faces. Real expression and
pose coverage require separate labelled data or opt-in comparisons with users. [WFLW landmark study](https://openaccess.thecvf.com/content_cvpr_2018/html/Wu_Look_at_Boundary_CVPR_2018_paper.html)

Iteration 15 had the highest tuning score (0.7486 against 0.7272). It reduces sharpening
and facial clearing, admits fainter strokes, and gives shadows slightly more room. On
the untouched holdout its score rose from 0.7201 to 0.7433. Mean ink coverage was 27.8%
before and 31.8% after. There were no unusually sparse or dark outputs by the benchmark's
threshold. [All iteration scores](avatar-tuning.csv) · [Source manifest](../scripts/portrait_corpus.json)

| Holdout region | Images | Foreground stability, before → after | Facial detail, before → after |
|---|---:|---:|---:|
| Africa | 7 | 0.864 → 0.875 | 0.525 → 0.581 |
| Asia | 9 | 0.866 → 0.880 | 0.582 → 0.618 |
| Europe | 9 | 0.800 → 0.813 | 0.509 → 0.549 |
| North America | 4 | 0.861 → 0.878 | 0.364 → 0.379 |
| Oceania | 4 | 0.810 → 0.825 | 0.507 → 0.539 |
| South America | 6 | 0.816 → 0.835 | 0.540 → 0.594 |
| Equal-region mean | 39 | 0.836 → 0.851 | 0.505 → 0.543 |

Visual review of two held-out examples per region showed denser hair and clothing in several
portraits. Side profiles can still show a spurious second eye, and busy backgrounds can
survive lifting. On the separate three-legend perturbation benchmark, mean exact pixel
agreement decreased from 0.874 to 0.867. The most affected case was added noise on Morphy's
portrait (0.657 to 0.615). The bundled legends use the tuned renderer on the clean archival
sources. The changes use the same browser rendering passes, with no new runtime dependency.

The follow-up hair framing check estimated a head window from each detected face, adding
space above the brow and beside both temples. The crop contained the full window on
198 of 198 source photos, up from 147. Both crops contained all five detected landmarks
on all images. In a synthetic headshot with dark outer hair, lift kept 2,580 of 2,580 known
hair pixels, up from 2,022. This measures framing and one controlled mask. Similar-looking
hair and backgrounds can still blend, especially when the source itself cuts across the hair.
The three-legend stress test held at 0.867 mean pixel agreement overall. Its corrected-roll
cases decreased from 0.905 to 0.886 with the hair-preserving lift.
