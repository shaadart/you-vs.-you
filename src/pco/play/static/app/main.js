// You vs. You: one app for the desktop (`pco play`, talking to the local server) and the
// phone (Capacitor, where api.js answers the same requests on the device). Design spec:
// docs/DESIGN.md. Places: Today (your Twin, or a lesson), Bots, + (build one), You.
import { FILES, START, reducedMotion, el, parseBoard, isWhite, pieceId, afterMove, makeBoard } from "./board.js";
import { n, plural, dmy, fmt2, esc, SPEEDS, whisperCopy, reflectionCopy, bare, times, differenceCopy,
  signature, timeLeft, about, clock, estimateLine, pct, glimpseCopy } from "./words.js";
import * as L from "./lesson.js";
import { LEGENDS, legend } from "./legends.js";
import * as F from "./face.js";
import { openMaker, setAvatar } from "./maker.js";
import * as C from "./cards.js";
import * as P from "./posts.js";
import * as Studio from "./studio.js";
import * as V from "./voice.js";
import { request, platform, readBank, readProgress, writeProgress, openBotFile } from "./api.js";
import * as Cloud from "./cloud.js";

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem("pco." + k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("pco." + k, v); } catch (e) { /* storage unavailable */ } },
};
const PHONE = platform === "phone";
// JSON kept on this device: how often you played each bot, your favourites, your line
const kept = (k, d) => { try { return JSON.parse(store.get(k, "")) ?? d; } catch { return d; } };
const keep = (k, v) => store.set(k, JSON.stringify(v));
document.documentElement.dataset.platform = platform;

let home = null, state = null, reflection = null, versions = [], progress = L.emptyProgress();
const ui = {
  route: null, param: null, selected: null, flipped: false, busy: false, drag: null, promo: null,
  pending: null, anim: null, resignArmed: null, noPace: false, notice: null, overSeen: false,
  version: "current", bot: null, side: store.get("side", "either"), whisperPly: null, whisperTimer: null,
  sound: store.get("sound", "on") === "on", whispers: store.get("whispers", "on") === "on",
  viewPly: null, diffIndex: 0, replayPly: 0, reviewMode: null, source: null, jobTimer: null, fetchedAt: 0,
  forget: null, settings: null, years: [],
  theme: store.get("theme", "system"), board: store.get("board", "paper"),
  lessonSlug: store.get("lesson", null),
};

/* ------------------------------------------------------------ who you are playing */
// A game is against your Twin (a version of you) or a legend's bot ("bot:morphy").
// someone you built from their Lichess games: "player:<name>", named as they are
const botOf = v => (!v || typeof v.id !== "string" ? null
  : v.id.startsWith("bot:") ? legend(v.id.slice(4))
  : /^(player|shared):/.test(v.id) ? { short: v.label, name: v.label, monogram: v.label.slice(0, 1).toUpperCase(), someone: true } : null);
const opponentName = () => { const l = botOf(state && state.version); return l ? l.short : "Your Twin"; };
const opponentRef = () => { const l = botOf(state && state.version); return l ? `${l.short}'s bot` : "Your Twin"; };
const versionName = v => (botOf(v) ? botOf(v).short : v.id === ui.oldest ? "Older You" : v.label);

function statusText() {
  if (!state || !state.game) return "";
  if (ui.viewPly !== null) return "An earlier position.";
  const them = opponentName(), o = state.over;
  if (o) {
    const won = (o.result === "1-0") === (state.human_color === "white");
    return {
      checkmate: won ? "Checkmate. You won." : `Checkmate. ${them} won.`,
      resignation: "You resigned.",
      stalemate: "Stalemate. A draw.",
      insufficient_material: "A draw. Not enough material.",
      threefold_repetition: "A draw by repetition.",
      fivefold_repetition: "A draw by repetition.",
      fifty_moves: "A draw. Fifty quiet moves.",
      seventyfive_moves: "A draw. Seventy-five quiet moves.",
    }[o.reason] || "The game is over.";
  }
  if (state.error && state.opponent_to_move) return `${them} couldn't move.`;
  if (ui.busy || state.opponent_to_move) return `${them} is thinking.`;
  return state.check ? "Your move. You're in check." : "Your move.";
}

/* ------------------------------------------------------------ server */
const hasActiveGame = () => !!(state ? state.game && !state.over : home && home.game);
function syncNav() { /* the game is reached from Today; nothing to retarget */ }
const plyCount = () => ((state && state.moves) || []).length;
function applyGame(r) {
  const before = plyCount();
  if (r.data.state) state = r.data.state;
  else if (r.ok) state = r.data;
  if (plyCount() !== before) ui.viewPly = null;  // a new move is shown where it happens
  ui.fetchedAt = Date.now();
  ui.notice = r.ok ? null : r.data.error;
  ui.pending = null;
  renderGame();
  return r.ok;
}
const api = async (path, body) => applyGame(await request(path, body));
const sleep = ms => new Promise(res => setTimeout(res, ms));
// A beat proportional to uncertainty: confident replies come fast, hesitations feel human.
const paceFor = c => Math.min(1000, 250 + 750 * (1 - c.probability));

/* ------------------------------------------------------------ router */
const SCREENS = ["welcome", "start", "home", "today", "practice", "bots", "link", "cards", "post", "view", "edit", "meet", "game", "reflection", "review", "you", "settings", "new", "build", "setup", "face"];
const NAV = { welcome: "", start: "", home: "today", today: "today", practice: "today", bots: "bots", link: "bots", cards: "you", post: "you", view: "you", edit: "you", meet: "bots", game: "", reflection: "", review: "",
  you: "you", settings: "you", new: "new", build: "new", setup: "", face: "" };
const ALIASES = { "": "today", home: "today", style: "you", twin: "you", import: "new", wrapped: "cards" };
function parseRoute() {
  const h = (window.location && window.location.hash) || "";
  const [raw, param] = h.replace(/^#\/?/, "").split("/");
  const name = raw in ALIASES ? ALIASES[raw] : raw;
  let decoded = null;
  if (param) { try { decoded = decodeURIComponent(param); } catch { decoded = null; } }
  return { name: SCREENS.includes(name) ? name : "today", param: decoded };
}
function go(name, param) {
  const hash = "#/" + (name || "") + (param ? "/" + encodeURIComponent(param) : "");
  if (window.location && window.location.hash !== hash) window.location.hash = hash;
  else show(name || "today", param || null);
}
function show(name, param) {
  // Nothing plays until the model and the engine are on this machine.
  if (home && home.setup && !home.setup.ready && !["setup", "settings", "today"].includes(name)) name = "setup";
  if (ui.route === "post" && name !== "post") {
    if (Studio.dirty()) ui.draft = structuredClone(Studio.current());
    Studio.leave();  // a recording stops, a note stops playing
  }
  if (ui.route === "view" && name !== "view") pvStop();
  ui.route = name; ui.param = param;
  if (name !== "game") ui.drag = null;
  document.body.dataset.route = name;
  delete document.body.dataset.sheet;
  for (const s of SCREENS) $("s-" + s).hidden = s !== name;
  for (const a of document.querySelectorAll("[data-nav]"))
    a.setAttribute("aria-current", a.dataset.nav === NAV[name] ? "page" : "false");
  if (name === "meet" || name === "build") ui.jobAcknowledged = !jobRunning();
  renderPill();
  if (window.scrollTo && name !== "game") window.scrollTo(0, 0);
  (ENTER[name] || (() => {}))(param);
}
window.addEventListener("hashchange", () => { const r = parseRoute(); show(r.name, r.param); });

/* ------------------------------------------------------------ the streak, in the top bar */
function renderStreak() {
  const s = L.streak(progress.days), box = $("streak");
  box.hidden = s.days === 0;
  box.classList.toggle("cold", !s.today);
  $("streak-text").textContent = `${s.days} DAY${s.days === 1 ? "" : "S"}`;
  box.title = s.today ? "Today's lesson is done." : "One lesson today keeps it going.";
}
async function loadProgress() { progress = L.normalize(await readProgress()); renderStreak(); }

/* ------------------------------------------------------------ faces */
// Every bot has a face (face.js): the legends' ship with them, yours and the ones you build
// are kept beside the library, and until you make one a face is drawn from the name.
let faces = {};
async function loadFaces() { const r = await request("/api/faces"); faces = r.ok && r.data.faces && typeof r.data.faces === "object" ? r.data.faces : {}; }
const youName = () => (home && home.player) || "you";
function faceFor(key) {
  const l = key.startsWith("bot:") ? legend(key.slice(4)) : null;
  if (l) return F.normalize(l.face, l.slug);
  const seed = key === "you" ? youName() : key.slice(7);
  return faces[key] ? F.normalize(faces[key], seed) : F.seeded(seed);
}
function faceEl(key, title = "") {
  const s = document.createElement("span"); s.className = "face"; s.innerHTML = F.svg(faceFor(key), { title }); return s;
}

let matchFaces;
function renderMatchFaces(version) {
  const key = botOf(version) ? version.id : "you";
  const you = faces.you, opponent = key.startsWith("bot:") ? legend(key.slice(4))?.face : faces[key];
  const side = state.human_color;
  if (matchFaces?.you === you && matchFaces?.opponent === opponent && matchFaces?.key === key && matchFaces?.side === side) return;
  matchFaces = { you, opponent, key, side };
  const pawn = piece => {
    const svg = el("svg", { viewBox: "0 0 45 45" });
    svg.append(el("use", { href: pieceId(piece), width: 45, height: 45 }));
    return svg;
  };
  const photo = F.portraitPhoto(you?.photo), yourPawn = pawn(side === "black" ? "p" : "P");
  if (photo) {
    const img = document.createElement("img"); img.alt = ""; img.src = photo;
    img.addEventListener("error", () => img.replaceWith(yourPawn), { once: true });
    $("you-mark").replaceChildren(img);
  } else $("you-mark").replaceChildren(yourPawn);
  $("opp-mark").replaceChildren(opponent ? faceEl(key) : pawn(side === "black" ? "P" : "p"));
}

/* ------------------------------------------------------------ today: think like a legend */
const lessonBoard = makeBoard($("lesson-board"));
let lesson = null;  // { slug, bank, items, i, answers: [{uci, judge}], selected, done, seeing }
const banks = {};
async function bank(slug) { return (banks[slug] ||= await readBank(slug)); }
const WEEKDAY = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const today = () => { const d = new Date(); return `${WEEKDAY[d.getDay()]} ${String(d.getDate()).padStart(2, "0")} ${MONTH[d.getMonth()]}`; };

// "You": positions you have faced many times, answered against your own history (the
// desktop's glimpse). Only where there is a Twin and a server to ask.
const YOU = { slug: "you", short: "yourself", place: "", life: "" };
const canGuessYourself = () => !!(home && home.has_twin) && ui.youOk !== false;
const glimpseItem = g => ({ you: true, gid: g.id, fen: g.fen, color: g.orientation, last: g.last_move, seen: g.seen,
  position: g.position, legal: g.legal.map(m => [m.uci, m.san]), move: null, san: null, bot: [], p: 0, ply: 0 });
async function yourPositions(k = L.LESSON_SIZE) {
  const out = [];
  // the position Home asked about comes first
  if (ui.homeGlimpse) { out.push(glimpseItem(ui.homeGlimpse)); ui.homeGlimpse = null; ui.glimpse = undefined; }
  for (let i = 0; i < k * 2 && out.length < k; i++) {
    const r = await request("/api/glimpse");
    if (!r.ok || r.data.mode !== "yours") break;
    const g = r.data;
    if (out.some(x => x.fen === g.fen)) continue;
    out.push(glimpseItem(g));
  }
  return out;
}
let lessonReq = 0;
async function startLesson(slug) {
  const req = ++lessonReq;
  if (slug === "you") {
    const items = canGuessYourself() ? await yourPositions() : [];
    if (req !== lessonReq) return;
    if (!items.length) {  // no position of yours seen often enough yet: back to a legend
      ui.youOk = false; ui.lessonSlug = null;
      return startLesson(L.legendOfDay(LEGENDS.map(l => l.slug)));
    }
    lesson = { slug, bank: items, items, i: 0, answers: [], selected: null, done: false, seeing: null };
  } else {
    const b = await bank(slug).catch(() => []);
    if (req !== lessonReq) return;
    lesson = { slug, bank: b, items: L.nextLesson(b, progress, slug), i: 0, answers: [], selected: null, done: false, seeing: null };
  }
  renderLesson();
}
function lessonEntry() { return lesson && lesson.items[lesson.i]; }
function renderLessonWho() {
  const box = $("lesson-who");
  box.replaceChildren(...[...LEGENDS, ...(canGuessYourself() ? [{ ...YOU, short: "You" }] : [])].map(l => {
    const b = document.createElement("button");
    b.textContent = l.short;
    b.setAttribute("aria-pressed", String(lesson && lesson.slug === l.slug));
    b.addEventListener("click", () => { if (!lesson || lesson.slug !== l.slug) { ui.lessonSlug = l.slug; store.set("lesson", l.slug); startLesson(l.slug); } });
    return b;
  }));
}
function renderLesson() {
  const l = legend(lesson.slug) || YOU, e = lessonEntry(), a = lesson.answers[lesson.i], mine = lesson.slug === "you";
  const s = L.streak(progress.days), first = progress.days.length === 0;
  $("today-date").textContent = today() + (s.days ? ` · STREAK ${s.days}` : "");
  $("today-head").textContent = `Think like ${l.short}.`;
  $("today-lede").textContent = lesson.done ? "" : first && lesson.i === 0 && !a
    ? mine ? "Five positions you have faced many times. Play what you would play." : `Five positions from his games. Find the move he played.`
    : mine ? "Positions you keep reaching. Play what you would play." : PHONE || window.innerWidth <= 860 ? "" : `${l.place}, ${l.life}.`;
  renderLessonWho();
  $("lesson-dots").replaceChildren(...lesson.items.map((_, k) => {
    const li = document.createElement("li"), ans = lesson.answers[k];
    li.className = ans ? ans.judge.kind : k === lesson.i && !lesson.done ? "now" : "";
    if (ans && k === lesson.i && ans.fresh) { li.classList.add("pop"); ans.fresh = false; setTimeout(() => li.classList.remove("pop"), 380); }
    li.setAttribute("aria-label", ans ? { hit: "his move", near: "close", miss: "missed" }[ans.judge.kind] : "to come");
    return li;
  }));
  if (!e) {  // an empty bank: the legend's positions did not load
    $("lesson-prompt").textContent = "These positions could not be opened.";
    return;
  }
  const side = e.color === "white" ? "White" : "Black";
  $("lesson-prompt").textContent = lesson.done ? "" : mine ? `You've been here ${n(e.seen)} times. Your move.` : `${l.short} has ${side}. His move.`;
  $("lesson-game").textContent = mine ? `POSITION ${e.position} · SEEN ${n(e.seen)}×`
    : `${e.event ? e.event.toUpperCase() + " " : ""}${e.year} · VS ${(e.opponent || "?").toUpperCase()} · MOVE ${Math.floor(e.ply / 2) + 1}`;
  const arrows = [];
  if (a && !lesson.seeing) {
    if (a.uci !== e.move) arrows.push({ uci: a.uci, who: "you" });
    arrows.push({ uci: e.move, who: "twin" });
  }
  const seen = lesson.seeing;
  lessonBoard.render({
    pieces: seen ? seen.pieces : parseBoard(e.fen), orientation: e.color,
    last: seen ? seen.last : a ? null : e.last, lastBy: seen ? seen.by : "twin", arrows, anim: seen ? seen.anim : null,
    selected: a ? null : lesson.selected,
    targets: lesson.selected && !a ? e.legal.filter(m => m[0].startsWith(lesson.selected)).map(m => m[0].slice(2, 4)) : [],
  });
  if (seen) seen.anim = null;
  // the answer, in two voices
  const copy = a ? answerCopy(e, a, l) : null;
  $("lesson-answer").classList.toggle("idle", !copy || lesson.done);
  $("lesson-sheet").dataset.state = lesson.done ? "done" : a ? a.judge.kind : "ask";
  if (a && !lesson.done) document.body.dataset.sheet = "1"; else delete document.body.dataset.sheet;
  $("answer-human").textContent = copy && !lesson.done ? copy.human : "";
  $("answer-sub").textContent = copy && !lesson.done ? copy.sub : "";
  $("answer-machine").innerHTML = copy && !lesson.done ? copy.machine : "";
  // the end of the lesson
  $("lesson-done").hidden = !lesson.done;
  $("s-today").classList.toggle("done", lesson.done);
  if (lesson.done) {
    const got = lesson.answers.reduce((t, x) => t + x.judge.credit, 0), m = L.match(progress, lesson.slug), st = L.streak(progress.days);
    $("done-score").innerHTML = `${String(got).replace(".5", "½")}<span class="of"> / ${lesson.items.length}</span>`;
    $("done-like").textContent = m == null ? "A beginning." : mine ? `You were yourself ${Math.round(m * 100)}% of the time.` : `You think like ${l.short}: ${Math.round(m * 100)}%.`;
    $("done-machine").textContent = `MATCH ${m == null ? "—" : m.toFixed(2)} · LAST ${(progress.legends[lesson.slug] || {}).answers?.length || 0} ANSWERS · STREAK ${st.days} DAY${st.days === 1 ? "" : "S"}`;
  }
  const last = lesson.i === lesson.items.length - 1;
  $("lesson-next").hidden = !a || lesson.done;
  $("lesson-next").textContent = last ? "Finish" : "Next";
  $("lesson-see").hidden = !a || lesson.done || !(e.next && e.next.length) || !!lesson.seeing;
  $("lesson-play").hidden = !lesson.done;
  $("lesson-play").textContent = `Play ${l.short}`;
  $("lesson-again").textContent = mine ? "More positions" : "Another lesson";
  $("lesson-again").hidden = !lesson.done;
  renderTodayMore();
}
function answerCopy(e, a, l) {
  if (e.you) { const c = glimpseCopy({ position: e.position }, e.answer); return { human: c.you, sub: c.twin, machine: c.machine }; }
  const j = a.judge, top = e.bot[0], san = m => `<span class="san">${esc(m)}</span>`;
  const botLine = `HIS BOT · ` + e.bot.slice(0, 3).map(m => `${san(m.san)} ${pct(m.p)}`).join(" · ");
  if (j.kind === "hit") return {
    human: "That's his move.",
    sub: top.uci === e.move ? `His bot saw it too.` : `His bot expected ${top.san}. He didn't.`,
    machine: botLine,
  };
  if (j.kind === "near") return {
    human: `Close. He played ${e.san}.`,
    sub: `His bot gives your ${a.san} ${pct(j.p)}: he might well have.`,
    machine: botLine,
  };
  return {
    human: `He played ${e.san}.`,
    sub: e.p < 0.1 ? `Even his bot didn't see it coming: ${pct(e.p)}.` : `You chose ${a.san}.`,
    machine: botLine,
  };
}
function renderTodayMore() {
  const playing = hasActiveGame();
  $("today-resume").hidden = !playing;
  if (playing) $("today-resume-meta").textContent = home && home.game ? `${String(home.game.version).toUpperCase()} · MOVE ${Math.floor(home.game.plies / 2) + 1}` : "";
  const twin = !!(home && home.has_twin);
  $("today-twin").hidden = !twin || playing;
  if (twin) $("today-twin-meta").textContent = home.rating ? `RATING ${home.rating}` : "";
  $("today-build").hidden = twin;
}
async function lessonClick(sq, exact = null) {
  const e = lessonEntry();
  if (!e || lesson.answers[lesson.i] || lesson.done) return;
  const pieces = parseBoard(e.fen), sel = lesson.selected;
  const move = exact ? e.legal.find(m => m[0] === exact)  // typed: an under-promotion stays one
    : sel && (e.legal.find(m => m[0] === sel + sq + "q") || e.legal.find(m => m[0] === sel + sq));
  if (move && e.you) {  // your own position: the server knows what you usually play
    if (lesson.busy) return;
    lesson.busy = true;
    const r = await request("/api/glimpse", { id: e.gid, uci: move[0] });
    lesson.busy = false;
    if (!r.ok || r.data.mode !== "yours") { lesson.selected = null; renderLesson(); return; }
    const usual = r.data.usual || r.data.twin[0];
    Object.assign(e, { answer: r.data, move: usual.uci, san: usual.san, bot: r.data.twin });
  }
  if (move) {
    const judge = L.judge(e, move[0]);
    lesson.answers[lesson.i] = { uci: move[0], san: move[1], judge, fresh: true };
    lesson.selected = null;
    tick(!!pieces[move[0].slice(2, 4)]);
    renderLesson();
    return;
  }
  const own = pieces[sq] && isWhite(pieces[sq]) === (e.color === "white");
  lesson.selected = own && sq !== sel ? sq : null;
  renderLesson();
}
$("lesson-board").addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  const svg = $("lesson-board"), pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse()), sq = lessonBoard.sqAt(q.x, q.y);
  if (sq) lessonClick(sq);
});
// the keyboard's way to answer: SAN or UCI, the same rules as the game's typed moves
function resolveLesson(text) {
  const e = lessonEntry(), t = text.trim();
  if (!e || !t) return { match: null, candidates: [] };
  const legal = e.legal.map(([uci, san]) => ({ uci, san }));
  const exact = legal.find(m => m.uci === t.toLowerCase() || normSan(m.san) === normSan(t));
  if (exact) return { match: exact, candidates: [exact] };
  const cands = legal.filter(m => normSan(m.san).startsWith(normSan(t)) || m.uci.startsWith(t.toLowerCase()));
  return { match: cands.length === 1 ? cands[0] : null, candidates: cands };
}
$("lesson-cmd").addEventListener("input", () => {
  const { match, candidates } = resolveLesson($("lesson-cmd").value), hint = $("lesson-cmd-hint");
  hint.classList.toggle("ok", !!match);
  hint.textContent = !$("lesson-cmd").value.trim() ? "" : match ? `→ ${match.san}`
    : candidates.length ? candidates.slice(0, 3).map(m => m.san).join(" ") : "no such move";
});
$("lesson-cmd").addEventListener("keydown", async e => {
  if (e.key === "Enter") {
    const { match } = resolveLesson($("lesson-cmd").value);
    if (match && lesson && !lesson.answers[lesson.i]) {
      $("lesson-cmd").value = ""; $("lesson-cmd-hint").textContent = "";
      await lessonClick(null, match.uci);
    } else if (lesson && lesson.answers[lesson.i] && !$("lesson-next").hidden) $("lesson-next").click();
  }
});
$("lesson-next").addEventListener("click", async () => {
  if (!lesson || lesson.done) return;
  lesson.seeing = null;
  if (lesson.i < lesson.items.length - 1) { lesson.i += 1; renderLesson(); return; }
  lesson.done = true;
  progress = L.record(progress, lesson.slug, lesson.answers.map(x => x.judge.credit), lesson.bank.length);
  await writeProgress(progress);
  renderStreak();
  renderLesson();
});
// What happened next in the real game: his move, then a few more, one after another.
$("lesson-see").addEventListener("click", async () => {
  const e = lessonEntry(), moves = [e.move, ...(e.next || [])];
  let pieces = parseBoard(e.fen);
  lesson.seeing = { pieces, last: null, by: "twin", anim: null };
  renderLesson();
  for (let k = 0; k < moves.length && lesson.seeing; k++) {
    await sleep(k === 0 ? 150 : 820);
    if (!lesson.seeing || lessonEntry() !== e) return;
    pieces = afterMove(pieces, moves[k]);
    Object.assign(lesson.seeing, { pieces, last: moves[k], by: k % 2 === 0 ? "twin" : "you", anim: moves[k] });
    tick(false);
    renderLesson();
  }
});
$("lesson-play").addEventListener("click", () => go("meet", lesson.slug === "you" ? undefined : "bot:" + lesson.slug));
$("lesson-again").addEventListener("click", () => startLesson(lesson.slug));
$("today-resume").addEventListener("click", () => { state = null; go("game"); });
$("today-twin").addEventListener("click", () => go("meet"));

/* ------------------------------------------------------------ practice */
const practiceBoard = makeBoard($("practice-board"));
let practice;
function practiceError(message) {
  $("practice-error").textContent = message;
  $("practice-error").hidden = !message;
}
async function openPractice(mode) {
  const run = practice = { mode: mode === "blind" ? "blind" : "drill", index: 0 };
  $("practice-title").textContent = run.mode === "blind" ? "Which one is your Twin?" : "Practise your moves.";
  $("practice-prompt").textContent = "Finding positions from your games…";
  for (const id of ["practice-figure", "practice-options", "practice-next", "practice-pick-a",
    "practice-pick-b", "practice-retry", "practice-pair"]) $(id).hidden = true;
  practiceError("");
  if (PHONE && !(await request("/api/pair")).data.paired) {
    if (practice !== run) return;
    $("practice-prompt").textContent = "Open pairing on the computer that has your games.";
    $("practice-pair").hidden = false;
    return;
  }
  const r = await request("/api/practice", { mode: run.mode });
  if (practice !== run || ui.route !== "practice") return;
  if (!r.ok) {
    $("practice-prompt").textContent = "";
    practiceError(r.data.error);
    $("practice-retry").hidden = false;
    return;
  }
  Object.assign(run, r.data);
  $("practice-move").value = "";
  renderPractice();
}
function renderPractice() {
  const { positions, index, option, selected, result, done, mode, busy } = practice;
  const p = positions[index], blind = mode === "blind", last = index === positions.length - 1;
  $("practice-figure").hidden = !!done;
  $("practice-options").hidden = !blind || !!done;
  $("practice-form").hidden = blind || !!result || !!done;
  $("practice-move").disabled = !!busy;
  $("practice-pick-a").hidden = $("practice-pick-b").hidden = !blind || !last || !!done;
  $("practice-pick-a").disabled = $("practice-pick-b").disabled = !!busy;
  $("practice-next").hidden = !!done || (blind ? last : !result);
  $("practice-next").textContent = last ? "Finish drill" : "Next position";
  $("practice-retry").hidden = !done;
  $("practice-retry").textContent = done ? "Practise again" : "Try again";
  if (done) {
    $("practice-prompt").textContent = done;
    return;
  }
  $("practice-position").textContent = `Position ${index + 1} of ${positions.length} · ${dmy(p.played)}`;
  let arrow = null;
  if (blind) {
    $("practice-prompt").textContent = last ? "Which player made the moves you recognize?"
      : "Compare the moves. One player is your Twin. Both play at the same rating.";
    for (const [i, id] of ["practice-a", "practice-b"].entries()) {
      $(id).textContent = `${i === 0 ? "A" : "B"} played ${p.choices[i]}`;
      $(id).setAttribute("aria-pressed", String(i === option));
    }
    if (option != null) arrow = Object.keys(p.legal).find(uci => p.legal[uci] === p.choices[option]);
  } else {
    $("practice-prompt").textContent = busy ? "Your Twin is thinking…"
      : result
        ? [`In the game you played ${result.original}.`,
          result.repeated ? `You played it here ${n(result.repeated)} times.` : "",
          result.pattern_games >= 2 ? `Capturing a ${result.missed_capture} scored better in ${n(result.pattern_games)} of the recent games checked.` : "",
          result.better ? `${result.better} scored about ${result.loss} pawns better in this position.` : "",
          result.reply ? `This time you played ${result.played}. Your Twin replied ${result.reply}.` : `${result.played} ends the game.`].filter(Boolean).join(" ")
        : `You had ${p.color === "white" ? "White" : "Black"} here. What would you play now?`;
  }
  practiceBoard.render({
    pieces: parseBoard(result ? result.fen : p.fen), orientation: p.color, last: result?.last,
    arrows: arrow ? [{ uci: arrow, who: "twin" }] : [], selected,
    targets: Object.keys(p.legal).filter(uci => uci.slice(0, 2) === selected).map(uci => uci.slice(2, 4)),
  });
}
async function practiceAnswer(answer) {
  const run = practice;
  if (run.busy || run.done || run.result) return;
  practiceError("");
  run.busy = true;
  renderPractice();
  const r = await request("/api/practice", { id: run.id, index: run.index, ...answer });
  run.busy = false;
  if (practice !== run || ui.route !== "practice") return;
  if (!r.ok) practiceError(r.data.error);
  else if (run.mode === "blind") {
    run.done = r.data.inconclusive ? "Both played the same moves this time. Try another comparison."
      : `${r.data.twin === 0 ? "A" : "B"} was your Twin. You chose ${answer.choice === 0 ? "A" : "B"}.`;
  } else {
    run.result = r.data;
    run.selected = null;
  }
  renderPractice();
}
for (const [option, suffix] of ["a", "b"].entries()) {
  $("practice-" + suffix).onclick = () => { practice.option = option; renderPractice(); };
  $("practice-pick-" + suffix).onclick = () => practiceAnswer({ choice: option });
}
$("practice-next").onclick = () => {
  practiceError("");
  if (practice.index === practice.positions.length - 1) practice.done = "Drill complete.";
  else Object.assign(practice, { index: practice.index + 1, option: null, result: null, selected: null });
  renderPractice();
};
$("practice-retry").onclick = () => openPractice(practice.mode);
$("practice-form").onsubmit = (e) => {
  e.preventDefault();
  const input = $("practice-move"), text = input.value.trim();
  const legal = practice.positions[practice.index].legal;
  const uci = Object.keys(legal).find(k => k === text.toLowerCase() || normSan(legal[k]) === normSan(text));
  if (!uci) { practiceError("Enter a legal move, such as Nf3 or g1f3."); return; }
  input.value = "";
  practiceAnswer({ uci });
};
$("practice-board").onpointerdown = (e) => {
  if (e.button > 0 || practice.mode === "blind" || practice.busy || practice.result) return;
  const svg = e.currentTarget, point = svg.createSVGPoint();
  point.x = e.clientX; point.y = e.clientY;
  const xy = point.matrixTransform(svg.getScreenCTM().inverse()), sq = practiceBoard.sqAt(xy.x, xy.y);
  const { legal } = practice.positions[practice.index];
  const uci = Object.keys(legal).find(u => u === practice.selected + sq || u === practice.selected + sq + "q");
  if (uci) { practiceAnswer({ uci }); return; }
  practice.selected = sq !== practice.selected && Object.keys(legal).some(u => u.startsWith(sq)) ? sq : null;
  renderPractice();
};

/* ------------------------------------------------------------ bots */
function botRow({ faceKey, name, era, quote, meta, side, onOpen }) {
  const li = document.createElement("li"), b = document.createElement("button");
  const fc = faceFor(faceKey);
  b.className = "bot"; b.type = "button";
  b.style.setProperty("--c-ground", fc.ground);  // a card wears its face's ground
  b.style.setProperty("--c-accent", fc.accent);
  b.append(faceEl(faceKey));
  if (era) { const er = document.createElement("span"); er.className = "bot-era"; er.innerHTML = era; b.append(er); }
  const nm = document.createElement("span"); nm.className = "bot-name"; nm.textContent = name;
  const mt = document.createElement("span"); mt.className = "bot-meta"; mt.innerHTML = meta;  // callers escape
  const sd = document.createElement("span"); sd.className = "bot-side"; sd.innerHTML = side;
  b.append(nm, sd);
  if (quote) { const qt = document.createElement("span"); qt.className = "bot-quote"; qt.textContent = quote; b.append(qt); }
  b.append(mt);
  b.addEventListener("click", onOpen);
  li.append(b);
  li.dataset.name = name.toLowerCase();
  li.dataset.key = faceKey;
  if (!faceKey.startsWith("bot:")) li.dataset.person = "";  // a person: named in pixels
  return li;
}
// A bot's taste: its commonest first move as White, from its own book.
const taste = s => (s ? ` · <span class="nw">OPENS <span class="san">${esc(s.move)}</span> ${Math.round(s.share * 100)}%</span>` : "");
// machine fragments joined by " · ", each kept whole when the line wraps
const segs = parts => parts.filter(Boolean).map(p => `<span class="nw">${esc(p)}</span>`).join(" · ");
function renderBots() {
  const playable = new Set((home && home.legends) || []);
  $("bots-legends").replaceChildren(...LEGENDS.map(l => {
    const m = L.match(progress, l.slug);
    return botRow({
      faceKey: "bot:" + l.slug, name: l.name, era: segs([l.place, l.life]), quote: l.bio,
      meta: segs([`RATING ${l.rating}`]) + taste(l.opens) + (m == null ? "" : ` · <span class="nw">YOU THINK ALIKE ${Math.round(m * 100)}%</span>`),
      side: `<span class="bot-go">${playable.has(l.slug) ? "Play" : "Lessons"}</span>`,
      onOpen: () => (playable.has(l.slug) ? go("meet", "bot:" + l.slug) : (ui.lessonSlug = l.slug, store.set("lesson", l.slug), go("today", "lesson"))),
    });
  }));
  const yours = [];
  if (home && home.has_twin) {
    const myPins = myStyles();
    yours.push(botRow({
      faceKey: "you", name: PHONE && home.player ? home.player : "Your Twin",
      era: myPins.length ? segs(myPins.slice(0, 2)) : "YOUR TWIN",
      quote: store.get("bio", "") || "",
      meta: segs([home.rating ? `RATING ${home.rating}` : "", home.games ? plural(home.games, "game").toUpperCase() : ""]) + taste(home.signature),
      side: `<span class="bot-go">Play</span>`, onOpen: () => go("meet"),
    }));
  }
  for (const p of (home && home.others) || []) yours.push(botRow({
    faceKey: "player:" + p.name, name: p.name, era: "BUILT ON YOUR COMPUTER",
    meta: segs((p.meta || "").toUpperCase().split(" · ")) + taste(p.signature),
    side: `<span class="bot-go">Play</span>`, onOpen: () => go("meet", "player:" + p.name),
  }));
  if (!yours.length) {
    const li = document.createElement("li");
    li.innerHTML = `<a class="row-link" href="#/start"><span class="plus-mark" aria-hidden="true">+</span><span class="rl-main">Bring your games</span><span class="rl-meta">CHESS.COM · LICHESS</span></a>`;
    yours.push(li);
  }
  $("bots-yours").replaceChildren(...yours);
  const shared = (home && home.shared) || [];
  $("bots-shared").replaceChildren(...shared.map(x => botRow({
    faceKey: "shared:" + x.id, name: x.name,
    era: x.styles && x.styles.length ? segs(x.styles.slice(0, 2)) : "SHARED WITH YOU",
    quote: x.bio || "",
    meta: segs([x.rating ? `RATING ${x.rating}` : "", x.games ? plural(x.games, "game").toUpperCase() : ""]) + taste(x.signature)
      + (x.gone ? ` · <span class="nw">NO LONGER SHARED</span>` : x.changed ? ` · <span class="nw fresh">UPDATED ${esc(dayMonth(x.updated))}</span>` : ""),
    side: `<span class="bot-go">Play</span>`,
    onOpen: () => { if (x.changed) request("/api/shared/seen", { id: x.id }); go("meet", "shared:" + x.id); },
  })));
  $("shared-empty").hidden = shared.length > 0;
  const favs = kept("favs", []);
  const lovedTab = $("bots-filters").querySelector('[data-filter="loved"]');
  if (lovedTab) {
    lovedTab.hidden = favs.length === 0;
    if (favs.length === 0 && ui.botFilter === "loved") ui.botFilter = "all";
  }
  find();
}
$("bots-open").addEventListener("change", async e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try { await openBotFile(file); $("bots-notice").hidden = true; await loadHome(); renderBots(); }
  catch (err) { $("bots-notice").hidden = false; $("bots-notice").textContent = err.message; }
});

/* ------------------------------------------------------------ a link: someone's bot */
// "9 DEC 2026": a date no reader can turn around (09.12 reads two ways)
const dayMonth = iso => { const d = new Date(iso); return isNaN(d) ? "" : `${d.getDate()} ${MONTH[d.getMonth()]} ${d.getFullYear()}`; };
// Arrives by an app link (PROJECT.web.app/b/ID, see hosting/), or pasted on Bots.
let linked = null, linkReq = 0;
async function renderLink(id) {
  const req = ++linkReq;
  linked = null;
  $("link-notice").hidden = true;
  $("link-follow").hidden = true;
  $("link-actions").hidden = true;
  $("link-back").hidden = true;
  $("link-name").textContent = "";
  $("link-bio").textContent = "";
  $("link-facts").textContent = "";
  $("link-face").hidden = true;
  $("s-link").setAttribute("aria-busy", "true");
  const r = await request("/api/shared/peek", { link: id });
  if (req !== linkReq || ui.route !== "link") return;
  $("s-link").setAttribute("aria-busy", "false");
  if (!r.ok) {
    $("link-bio").textContent = r.data.error;
    $("link-back").hidden = false;
    return;
  }
  linked = r.data;
  $("link-face").hidden = false;
  $("link-face").replaceChildren(faceEl("shared:" + id));
  $("link-name").textContent = linked.name.toUpperCase();
  $("link-bio").textContent = `${linked.name} built a bot from ${n(linked.games)} of their own games and shared it with you.`;
  $("link-facts").innerHTML = segs([linked.rating ? `RATING ${linked.rating}` : "", linked.games ? plural(linked.games, "game").toUpperCase() : "",
    linked.updated ? `UPDATED ${dayMonth(linked.updated)}` : ""]) + taste(linked.opens);
  $("link-follow").hidden = false;
  $("link-actions").hidden = false;
  $("link-follow").textContent = linked.following ? "Play" : "Download and play";
}
$("link-follow").addEventListener("click", async () => {
  if (!linked) return;
  const btn = $("link-follow");
  if (!linked.following) {
    btn.disabled = true; btn.textContent = "Downloading…";
    const r = await request("/api/shared/follow", { id: linked.id });
    btn.disabled = false;
    if (!r.ok) { btn.textContent = "Download and play"; $("link-notice").hidden = false; $("link-notice").textContent = r.data.error; return; }
    await loadHome();
  }
  go("meet", "shared:" + linked.id);
});
/* finding: one field on Bots narrows your bots, opens a link, or names a Lichess player */
// Other people's bots are unlisted (docs/ACCOUNTS_AND_MARKET.md), so finding never browses
// strangers: it searches what is already yours, opens a link you were sent, or builds a bot.
const LICHESS_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/;
function actionRow(mark, main, meta, onOpen) {
  const li = document.createElement("li"), b = document.createElement("button");
  b.className = "row-link"; b.type = "button";
  b.innerHTML = `<span class="plus-mark" aria-hidden="true">${mark}</span><span class="rl-main"></span><span class="rl-meta"></span>`;
  b.querySelector(".rl-main").textContent = main;
  b.querySelector(".rl-meta").textContent = meta;
  b.addEventListener("click", onOpen);
  li.append(b);
  return li;
}
function find() {
  const q = $("find").value.trim(), lq = q.toLowerCase(), searching = q.length > 0;
  const filter = ui.botFilter || "all", favs = new Set(kept("favs", []));
  for (const b of $("bots-filters").querySelectorAll("[role=tab]"))
    b.setAttribute("aria-selected", String(b.dataset.filter === filter));
  const groups = [
    ["bots-yours", "yours"],
    ["bots-shared", "shared"],
    ["bots-legends", "legends"],
  ];
  let hits = 0;
  for (const [id, tag] of groups) {
    const groupAllowed = filter === "all" || filter === "loved" || filter === tag;
    let shown = 0;
    for (const li of $(id).children) {
      const textMatch = !searching || (li.dataset.name && li.dataset.name.includes(lq));
      const favMatch = filter !== "loved" || (li.dataset.key && favs.has(li.dataset.key));
      const show = groupAllowed && textMatch && favMatch && (!searching || !!li.dataset.name);
      li.hidden = !show;
      if (show && li.dataset.name) shown++;
    }
    hits += shown;
    const hideGroup = !groupAllowed || ((searching || filter === "loved") && !shown);
    document.querySelector(`[data-group="${id}"]`).hidden = hideGroup;
    $(id).hidden = hideGroup;
  }
  const showSharedExtras = !searching && (filter === "all" || filter === "shared");
  $("shared-empty").hidden = !showSharedExtras || ((home && home.shared) || []).length > 0;
  $("bots-open-label").hidden = !showSharedExtras || !PHONE;
  $("bots-loved-empty").hidden = filter !== "loved" || hits > 0 || searching;
  const acts = [], link = /\/b\/|^twin-/.test(q) ? Cloud.botIdOf(q) : null;
  const note = text => { const li = document.createElement("li"); li.className = "find-none"; li.textContent = text; return li; };
  if (link) acts.push(PHONE ? actionRow("↗", "Open the bot at this link", "A SHARED LINK", () => { $("find").value = ""; go("link", link); })
    : note("Open this link on your phone. Shared bots live there for now."));
  // a Lichess name: offered when nothing matches, or when the name is long enough to be meant
  else if (LICHESS_NAME.test(q) && (!hits || q.length >= 4) && !document.querySelector(`#s-bots li[data-name="${CSS.escape(lq)}"]`))
    acts.push(actionRow("+", `Build ${q}'s bot`, "FROM THEIR PUBLIC LICHESS GAMES", () => {
      ui.source = "lichess"; ui.prefill = q; $("find").value = ""; go("new");
    }));
  if (searching && !hits && !acts.length) acts.push(note("Nothing by that name. A Lichess username or a link works too."));
  $("find-actions").replaceChildren(...acts);
  $("find-actions").hidden = !acts.length;
}
for (const b of $("bots-filters").querySelectorAll("[role=tab]"))
  b.addEventListener("click", () => { ui.botFilter = b.dataset.filter; find(); });
$("find").addEventListener("input", find);
$("find").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  const first = $("find-actions").querySelector("button") || document.querySelector("#s-bots .bot-list li:not([hidden]) .bot");
  if (first) { e.preventDefault(); first.click(); }
});
// App links: the system hands the app a tapped link to the hosting origin (/b/ID or /pair#...).
// A cold start delivers the same link twice (launch URL and appUrlOpen); a pairing link always
// asks for a tap to confirm before pairing or replacing an existing computer.
let opened = { url: "", at: 0 };
const openLink = url => {
  if (!url || (url === opened.url && Date.now() - opened.at < 5000)) return;
  opened = { url, at: Date.now() };
  const parsed = Cloud.parseAppLink(url);
  if (!parsed) return;
  if (parsed.kind === "pair") return pairFrom(parsed.address, parsed.code);
  if (parsed.kind === "bot") go("link", parsed.id);
};
// A scanned pairing code: prefill the form and ask for confirmation instead of auto-pairing.
function pairFrom(address, code) {
  ui.pendingPair = { address: (address || "").trim(), code: (code || "").trim() };
  go("new");
}
const AppLinks = globalThis.Capacitor?.Plugins?.App;
if (AppLinks) AppLinks.addListener("appUrlOpen", e => openLink(e.url));
// Once a day, ask whether anyone you follow rebuilt their bot (one request for all of them).
async function checkShared() {
  if (!PHONE) return;
  const r = await request("/api/shared/check", {});
  if (r.ok && r.data.updated.length) { await loadHome(); if (ui.route === "bots") renderBots(); }
}

/* ------------------------------------------------------------ home: your Twin */
const homeBoard = makeBoard($("home-board"));
// A job this page started for your own Twin (the server names whose bot only at the end).
const buildingMine = () => jobRunning() && ui.job.kind !== "setup" && store.get("twin-job", "") === String(ui.job.id);
function renderHome() {
  const twin = !!(home && home.has_twin), playing = hasActiveGame(), building = !twin && buildingMine();
  const st = L.streak(progress.days), slug = L.legendOfDay(LEGENDS.map(l => l.slug)), lg = legend(slug);
  $("s-home").classList.toggle("forming", !twin);
  $("home-facts").hidden = !twin;
  if (twin) $("home-facts").textContent = [home.rating ? `RATING ${home.rating}` : "", home.games ? plural(home.games, "game").toUpperCase() : "",
    home.last_game ? "UP TO " + dmy(home.last_game) : ""].filter(Boolean).join(" · ");
  $("home-wait").hidden = twin;
  $("home-wait").textContent = building ? `Your Twin is on its way. ${timeLeft(ui.job.eta)}`.trim()
    : "Your Twin isn't here yet.";
  $("home-build").hidden = !building;
  $("home-drill").hidden = $("home-blind").hidden = !twin;
  // one main action: your game if one is open, else your Twin, else a legend while you wait
  $("home-play").textContent = playing ? "Return to your game" : twin ? "Play your Twin" : `Play ${lg.short} meanwhile`;
  $("home-play").onclick = () => (playing ? (state = null, go("game")) : twin ? go("meet") : go("meet", "bot:" + slug));
  const done = st.today, m = L.match(progress, slug);
  $("home-lesson-meta").innerHTML = segs(done ? ["DONE", m == null ? "" : `${lg.short.toUpperCase()} ${Math.round(m * 100)}%`]
    : [`THINK LIKE ${lg.short.toUpperCase()}`, `${L.LESSON_SIZE} POSITIONS`]);
  // What would you play here? A position you keep reaching, from your own games. Without one,
  // your usual first move as White, from your Twin's own book.
  const sig = twin && home.signature, gl = twin && ui.glimpse && ui.glimpse.mode === "yours" ? ui.glimpse : null;
  $("home-figure").hidden = !(sig || gl);
  $("s-home").classList.toggle("with-board", !!(sig || gl));
  $("home-figure").classList.toggle("asks", !!gl);
  $("home-board").setAttribute("tabindex", gl ? "0" : "-1");
  if (twin && ui.glimpse === undefined) {  // once per visit: ask for a position, then draw again
    ui.glimpse = null;
    request("/api/glimpse").then(r => { ui.glimpse = r.ok ? r.data : { mode: "none" }; if (ui.route === "home") renderHome(); });
  }
  if (gl) {
    $("home-prompt").textContent = "What would you play here?";
    $("home-sig").innerHTML = `BEEN HERE ${n(gl.seen)}×`;
    $("home-board").setAttribute("aria-label", `A position from your games, ${gl.orientation} to move. Activate to answer.`);
    homeBoard.render({ pieces: parseBoard(gl.fen), orientation: gl.orientation, arrows: [] });
  } else if (sig) {
    $("home-prompt").textContent = `As White, you open ${sig.move}.`;
    $("home-sig").innerHTML = `<span class="san">${esc(sig.move)}</span> IN ${Math.round(sig.share * 100)}% OF YOUR GAMES AS WHITE`;
    $("home-board").setAttribute("aria-label", `The starting position. Your usual first move, ${sig.move}, is drawn as an arrow.`);
    homeBoard.render({ pieces: parseBoard(START), orientation: "white", arrows: [{ uci: sig.uci, who: "you" }] });
  }
}
$("home-lesson").addEventListener("click", () => { ui.lessonSlug = null; go("today", "lesson"); });
// the asked position opens as the first of a lesson about yourself
function answerHomeGlimpse() {
  if (!ui.glimpse || ui.glimpse.mode !== "yours") return;
  ui.homeGlimpse = ui.glimpse; ui.lessonSlug = "you"; ui.youOk = true; lesson = null;
  go("today", "lesson");
}
let homeTouch = null;
$("home-board").addEventListener("pointerdown", e => { homeTouch = { x: e.clientX, y: e.clientY }; });
$("home-board").addEventListener("pointercancel", () => { homeTouch = null; });
$("home-board").addEventListener("click", e => {
  if (homeTouch && Math.hypot(e.clientX - homeTouch.x, e.clientY - homeTouch.y) > 10) { homeTouch = null; return; }
  homeTouch = null;
  answerHomeGlimpse();
});
$("home-board").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); answerHomeGlimpse(); } });

/* ------------------------------------------------------------ welcome and start */
$("welcome-go").addEventListener("click", () => { store.set("welcomed", "1"); go("start"); });
$("welcome-try").addEventListener("click", () => { store.set("welcomed", "1"); go("today", "lesson"); });
function renderStart() {
  store.set("welcomed", "1");  // reaching here by any route counts as past the landing
  const site = ui.site || "chesscom";
  for (const b of $("start-site").children) b.setAttribute("aria-pressed", String(b.dataset.site === site));
  $("start-note").textContent = PHONE ? "YOUR TWIN IS BUILT ON YOUR COMPUTER · YOU PAIR THIS PHONE NEXT"
    : "ONLY PUBLIC GAMES ARE READ · THEY STAY ON THIS COMPUTER · ABOUT AN HOUR FOR 2,000 GAMES";
  $("start-notice").hidden = true;
}
for (const b of $("start-site").children) b.addEventListener("click", () => { ui.site = b.dataset.site; renderStart(); $("start-user").focus(); });
$("start-form").addEventListener("submit", async e => {
  e.preventDefault();
  const notice = t => { $("start-notice").hidden = !t; $("start-notice").textContent = t || ""; };
  const username = $("start-user").value.trim(), source = ui.site || "chesscom";
  if (!username) return notice("Which username?");
  if (!$("start-mine").checked) return notice("Your Twin is built from your own games. Tick “This is my account”.");
  if (PHONE && !((await request("/api/pair")).data || {}).paired) {  // the phone builds on the computer: pair first
    ui.source = source; ui.prefill = username; ui.selfTick = true;
    go("new");
    return;
  }
  const r = await request("/api/import", { source, username, build: true });
  if (!r.ok) return notice(r.data.error);
  ui.job = r.data.job; ui.jobAcknowledged = false;
  if (ui.job) store.set("twin-job", String(ui.job.id));
  pollJob();
  ui.faceOnboard = true;  // the games take a while: make the Twin's face meanwhile
  go("face", "you");
});

/* ------------------------------------------------------------ the game */
const board = makeBoard($("board"));
const review = makeBoard($("review-board"));
const layers = board.layers;
const mine = p => !!p && !!state && isWhite(p) === (state.human_color === "white");
const targetsFrom = from => state.legal_moves.filter(m => m.startsWith(from)).map(m => m.slice(2, 4));

/* ------------------------------------------------------------ the game */
function orientation() {
  const human = state && state.human_color === "black" ? "black" : "white";
  return ui.flipped ? (human === "white" ? "black" : "white") : human;
}
// Looking back: ui.viewPly is the earlier position on the board, null for the game as it is.
function lookBack(to) {
  if (!state || !state.game) return;
  const ply = Math.max(0, Math.min(plyCount(), to));
  ui.viewPly = ply === plyCount() ? null : ply;
  ui.selected = null; ui.promo = null; ui.drag = null; ui.anim = null;
  renderBoard(); renderAside(); renderPromo();
}
const stepBack = by => lookBack((ui.viewPly ?? plyCount()) + by);
// Whether `uci`, played as move number `ply`, was yours.
function movedByYou(positions, color, ply) {
  const humanFirst = (color === "white") === positions[0].includes(" w ");
  return ((ply - 1) % 2 === 0) === humanFirst;
}
function renderBoard() {
  if (!state || !state.game) return;
  if (ui.viewPly !== null) {
    const ply = ui.viewPly;
    board.render({
      pieces: parseBoard(state.positions[ply]), orientation: orientation(),
      last: ply ? state.moves[ply - 1] : null,
      lastBy: ply && movedByYou(state.positions, state.human_color, ply) ? "you" : "twin",
    });
    layers.drag.replaceChildren();
    $("board").setAttribute("aria-label", `Chess board, after ${ply} of ${plyCount()} half-moves`);
    return;
  }
  const pending = ui.pending;
  const pieces = pending ? pending.pieces : parseBoard(state.fen);
  const last = pending ? pending.uci : state.last_move;
  const lastBy = pending || (state.last_move && state.turn !== state.human_color) ? "you" : "twin";
  board.render({
    pieces, orientation: orientation(), last, lastBy,
    check: !pending && state.check ? state.turn : null,
    selected: ui.selected, anim: ui.anim, over: !!state.over,
    targets: ui.selected && state.human_to_move && !pending ? targetsFrom(ui.selected) : [],
    ghost: ui.drag && ui.drag.active ? ui.drag.from : null,
  });
  ui.anim = null;
  renderDrag();
  $("board").setAttribute("aria-label", `Chess board, ${state.turn} to move${state.check ? ", check" : ""}`);
}
function renderDrag() {
  layers.drag.replaceChildren();
  const d = ui.drag;
  if (!d || !d.active || !d.pos || !state) return;
  const p = parseBoard(state.fen)[d.from], over = board.sqAt(d.pos.x, d.pos.y);
  if (over && targetsFrom(d.from).includes(over)) {
    const [x, y] = board.xy(over);
    layers.drag.appendChild(el("rect", { x: x + 2, y: y + 2, width: 96, height: 96, class: "drop" }));
  }
  if (p) layers.drag.appendChild(el("use", { href: pieceId(p), x: d.pos.x - 55, y: d.pos.y - 60, width: 110, height: 110 }));
}
function renderGame() {
  if (!state || !state.game) return;
  renderBoard(); renderAside(); renderPromo();
  if (state.over && !ui.overSeen) {
    ui.overSeen = true;
    clearWhisper();
    reflection = null;
    if (ui.route === "game") setTimeout(() => { if (ui.route === "game") go("reflection"); }, ui.noPace ? 0 : 1600);
  }
}
function renderAside() {
  const v = state.version || {};
  renderMatchFaces(v);
  $("opp-name").textContent = opponentName();
  $("twin-meta").textContent = v.label ? (botOf(v) ? `BOT · ${v.rating}` : `${versionName(v)} · ${v.rating}`) : "";
  $("twin-live").classList.toggle("busy", ui.busy);
  $("twin-live").classList.toggle("dots", ui.busy);
  $("status").textContent = statusText();
  const notice = ui.notice || (state.error ? state.error : null);
  $("notice").hidden = !notice;
  $("notice").textContent = notice || "";
  $("retry").hidden = !(state.error && state.opponent_to_move && !ui.busy);
  renderClock();
  const moves = $("moves"), san = state.san_moves;
  moves.classList.toggle("empty", san.length === 0);
  if (san.length === 0) moves.replaceChildren(Object.assign(document.createElement("li"), { textContent: "The board is waiting." }));
  else moves.replaceChildren(...moveRows(san, (ui.viewPly ?? san.length) - 1));
  if (ui.viewPly === null) moves.scrollTop = moves.scrollHeight;
  $("move-prev").disabled = (ui.viewPly ?? san.length) === 0;
  $("move-next").disabled = ui.viewPly === null;
  const resign = $("resign");
  resign.disabled = !!state.over;
  resign.textContent = ui.resignArmed ? "Confirm resign" : "Resign";
  resign.classList.toggle("danger", !!ui.resignArmed);
}
function moveRows(san, now, onPick) {
  const rows = [];
  for (let i = 0; i < san.length; i += 2) {
    const li = document.createElement("li");
    const num = document.createElement("span"); num.className = "n"; num.textContent = String(i / 2 + 1);
    li.append(num);
    for (const j of [i, i + 1]) {
      const s = document.createElement("span");
      s.textContent = san[j] || "";
      if (j === now) s.className = "now";
      if (onPick && san[j]) s.addEventListener("click", () => onPick(j + 1));
      li.append(s);
    }
    rows.push(li);
  }
  return rows;
}
function renderClock() {
  if (!state || !state.game) return;
  const secs = Math.floor(state.elapsed + (state.over ? 0 : (Date.now() - ui.fetchedAt) / 1000));
  $("clock").textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}
setInterval(() => { if (ui.route === "game") renderClock(); }, 1000);

function showWhisper(w) {
  const copy = whisperCopy(w);
  if (!copy || !ui.whispers) return;
  clearTimeout(ui.whisperTimer);
  $("whisper-text").textContent = copy.text;
  $("whisper-machine").textContent = copy.machine;
  $("whisper").classList.remove("off");
  ui.whisperTimer = setTimeout(clearWhisper, 7000);
}
function clearWhisper() { clearTimeout(ui.whisperTimer); $("whisper").classList.add("off"); }

function renderPromo() {
  const box = $("promo");
  if (!ui.promo || !state) { box.hidden = true; box.replaceChildren(); return; }
  const to = ui.promo.to, [x, y] = board.xy(to), up = y !== 0;
  box.className = "promo" + (up ? " up" : "");
  box.style.left = `${x / 8}%`;
  box.style.top = up ? "" : "0";
  box.style.bottom = up ? "0" : "";
  const white = state.human_color === "white";
  box.replaceChildren(...["q", "n", "r", "b"].map(k => {
    const uci = ui.promo.opts.find(m => m[4] === k);
    const b = document.createElement("button");
    b.dataset.uci = uci;
    b.setAttribute("aria-label", { q: "Queen", n: "Knight", r: "Rook", b: "Bishop" }[k]);
    b.innerHTML = `<svg viewBox="0 0 45 45"><use href="#p-${white ? "w" : "b"}${k.toUpperCase()}"/></svg>`;
    b.addEventListener("click", () => playMove(uci));
    return b;
  }));
  box.hidden = false;
}

async function playMove(uci) {
  if (!state || !state.human_to_move || ui.busy || ui.pending) return;
  const gen = ui.gameGen || 0;
  const capture = !!parseBoard(state.fen)[uci.slice(2, 4)];
  ui.selected = null; ui.promo = null;
  if (!ui.dropped) ui.anim = uci;
  ui.dropped = false;
  ui.pending = { uci, pieces: afterMove(parseBoard(state.fen), uci) };
  clearWhisper();
  renderBoard(); renderPromo();
  tick(capture);
  if (await api("/api/move", { uci })) {
    if ((ui.gameGen || 0) !== gen) return;
    if (state.whisper && state.whisper.ply !== ui.whisperPly) { ui.whisperPly = state.whisper.ply; showWhisper(state.whisper); }
    await opponentTurn();
  }
}
async function opponentTurn() {
  if (!state || !state.opponent_to_move || ui.busy) return;
  const gen = ui.gameGen || 0;
  ui.busy = true; ui.notice = null; renderAside();
  const before = state.fen, t0 = performance.now();
  const r = await request("/api/opponent", {});
  const c = r.ok && r.data.last_choice;
  if (c && !ui.noPace) {
    const wait = paceFor(c) - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
  }
  ui.busy = false;
  if ((ui.gameGen || 0) !== gen) return;
  if (c) ui.anim = c.uci;
  applyGame(r);
  if (c) tick(!!parseBoard(before)[c.uci.slice(2, 4)]);
}

/* input: click, drag, type */
function clickSquare(sq) {
  if (!state || !state.human_to_move || ui.busy || ui.pending || ui.viewPly !== null) return;
  const pieces = parseBoard(state.fen);
  if (ui.selected && ui.selected !== sq && tryMove(ui.selected, sq)) return;
  ui.selected = mine(pieces[sq]) && sq !== ui.selected ? sq : null;
  renderBoard();
}
function tryMove(from, to) {
  const opts = state.legal_moves.filter(m => m.slice(0, 4) === from + to);
  if (opts.length === 1) { playMove(opts[0]); return true; }
  if (opts.length > 1) { ui.selected = from; ui.promo = { from, to, opts }; renderBoard(); renderPromo(); return true; }
  return false;
}
function svgPoint(e) {
  const svg = $("board"), pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
$("board").addEventListener("pointerdown", e => {
  if (!state || !state.human_to_move || ui.busy || ui.pending || ui.viewPly !== null || e.button > 0) return;
  const p0 = svgPoint(e), sq = board.sqAt(p0.x, p0.y);
  if (!sq) return;
  const own = mine(parseBoard(state.fen)[sq]);
  ui.drag = { from: sq, own, id: e.pointerId, x0: e.clientX, y0: e.clientY, active: false, pos: null, wasSelected: ui.selected === sq };
  if (own && ui.selected !== sq) { ui.selected = sq; ui.promo = null; renderBoard(); renderPromo(); }
  if (own) { $("board").setPointerCapture(e.pointerId); e.preventDefault(); }
});
$("board").addEventListener("pointermove", e => {
  const d = ui.drag;
  if (!d || !d.own || e.pointerId !== d.id) return;
  if (!d.active && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 4) return;
  if (!d.active) { d.active = true; renderBoard(); }
  d.pos = svgPoint(e);
  renderDrag();
});
$("board").addEventListener("pointerup", e => {
  const d = ui.drag;
  if (!d || e.pointerId !== d.id) return;
  ui.drag = null;
  const p = svgPoint(e), sq = board.sqAt(p.x, p.y);
  if (d.active) {
    if (sq && targetsFrom(d.from).includes(sq)) { ui.dropped = true; tryMove(d.from, sq); return; }
    renderBoard();
    return;
  }
  if (d.own) { if (d.wasSelected) { ui.selected = null; renderBoard(); } return; }
  clickSquare(d.from);
});
$("board").addEventListener("pointercancel", () => { ui.drag = null; renderBoard(); });

const normSan = s => s.replace(/[+#!?]/g, "").replace(/0/g, "O");
function resolveTyped(text) {
  const t = text.trim();
  if (!t || !state) return { match: null, candidates: [] };
  const legal = state.legal || [];
  const exact = legal.find(m => m.uci === t.toLowerCase() || normSan(m.san) === normSan(t));
  if (exact) return { match: exact, candidates: [exact] };
  const cands = legal.filter(m => normSan(m.san).startsWith(normSan(t)) || m.uci.startsWith(t.toLowerCase()));
  return { match: cands.length === 1 ? cands[0] : null, candidates: cands };
}
$("cmd").addEventListener("input", () => {
  const { match, candidates } = resolveTyped($("cmd").value), hint = $("cmd-hint");
  hint.classList.toggle("ok", !!match);
  hint.textContent = !$("cmd").value.trim() ? "" : match ? `→ ${match.san}`
    : candidates.length ? candidates.slice(0, 3).map(m => m.san).join(" ") : "no such move";
});
$("cmd").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    const { match } = resolveTyped($("cmd").value);
    if (match && state.human_to_move && !ui.busy && !ui.pending && ui.viewPly === null) { $("cmd").value = ""; $("cmd-hint").textContent = ""; playMove(match.uci); }
  } else if (e.key === "Escape") { $("cmd").value = ""; $("cmd-hint").textContent = ""; $("cmd").blur(); }
});
$("retry").addEventListener("click", opponentTurn);
$("resign").addEventListener("click", async () => {
  if (!ui.resignArmed) {
    ui.resignArmed = setTimeout(() => { ui.resignArmed = null; renderAside(); }, 3000);
    renderAside(); return;
  }
  clearTimeout(ui.resignArmed); ui.resignArmed = null;
  ui.gameGen = (ui.gameGen || 0) + 1; ui.busy = false;
  await api("/api/resign", {});
});
$("toggle-moves").addEventListener("click", () => {
  const moves = $("moves");
  moves.hidden = !moves.hidden;
  $("toggle-moves").setAttribute("aria-expanded", String(!moves.hidden));
});
$("flip").addEventListener("click", () => { ui.flipped = !ui.flipped; renderBoard(); });
$("move-prev").addEventListener("click", () => stepBack(-1));
$("move-next").addEventListener("click", () => stepBack(1));


/* ------------------------------------------------------------ screens */
async function loadHome() {
  const r = await request("/api/home");
  if (r.ok) home = r.data;
  return r.ok;
}
/* ------------------------------------------------------------ you: your profile */
// A page about you at the board: three numbers, a line you write, your style from your own
// book, and the bots you play. Private until you share it (Account, below).
function botLabel(key) {
  if (key === "you") return home && home.has_twin ? "Your Twin" : null;
  if (key.startsWith("bot:")) { const l = legend(key.slice(4)); return l ? l.name : null; }
  if (key.startsWith("player:")) return ((home && home.others) || []).some(o => o.name === key.slice(7)) ? key.slice(7) : null;
  if (key.startsWith("shared:")) { const x = ((home && home.shared) || []).find(o => o.id === key.slice(7)); return x ? x.name : null; }
  return null;
}
function profileTile(key, meta) {
  const name = botLabel(key);
  if (!name) return null;
  const li = document.createElement("li"), b = document.createElement("button");
  b.className = "pf-tile"; b.type = "button";
  b.append(faceEl(key === "you" ? "you" : key));
  const nm = document.createElement("span"); nm.className = "pf-tile-name"; nm.textContent = name;
  const mt = document.createElement("span"); mt.className = "pf-tile-meta"; mt.textContent = meta;
  b.append(nm, mt);
  b.addEventListener("click", () => go("meet", key === "you" ? undefined : key));
  li.append(b);
  return li;
}
function renderProfileGrid() {
  const tab = ui.pfTab || "posts", plays = kept("plays", {});
  for (const b of document.querySelectorAll(".pf-tabs [role=tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === tab));
  $("pf-posts-panel").hidden = tab !== "posts";
  $("pf-style-panel").hidden = tab !== "style"; $("pf-bots-panel").hidden = tab === "style" || tab === "posts";
  if (tab === "posts") return void renderPosts();
  if (tab === "style") return;
  let tiles = [], empty = "";
  if (tab === "played") {
    tiles = Object.entries(plays).sort((a, b) => b[1] - a[1]).map(([k, c]) => profileTile(k, plural(c, "game").toUpperCase()));
    empty = "Games you start here show up in this row, most played first.";
  } else if (tab === "downloaded") {
    tiles = ((home && home.shared) || []).map(x => profileTile("shared:" + x.id, x.rating ? `RATING ${x.rating}` : ""));
    empty = PHONE ? "Bots friends send you by link land here." : "Bots friends send by link open in the Android app.";
  } else {
    tiles = kept("favs", []).map(k => profileTile(k, plays[k] ? plural(plays[k], "game").toUpperCase() : ""));
    empty = "Mark a bot as a favourite before a game, and it stays here.";
  }
  tiles = tiles.filter(Boolean);
  $("pf-grid").replaceChildren(...tiles);
  $("pf-grid-empty").hidden = tiles.length > 0;
  $("pf-grid-empty").textContent = empty;
}
for (const b of document.querySelectorAll(".pf-tabs [role=tab]"))
  b.addEventListener("click", () => { ui.pfTab = b.dataset.tab; renderProfileGrid(); });
const SPEED = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", classical: "Classical" };
// Your face's three colours dress your page: its ground behind the plate, its accent on the
// rules. Text keeps the room's ink, so contrast never depends on a face.
function faceTint(el, face) {
  el.style.setProperty("--f-ground", face.ground);
  el.style.setProperty("--f-ink", face.ink);
  el.style.setProperty("--f-accent", face.accent);
}
// Three numbers, as every profile has them: games read, rating, and how many phones took your
// Twin once it is public. A number nobody measured shows a dash.
function renderProfileLine() {
  const h = home || {}, twin = !!h.has_twin;
  $("pf-games").textContent = twin && h.games ? n(h.games) : "–";
  $("pf-rating").textContent = twin && h.rating ? String(h.rating) : "–";
  $("pf-downloads").textContent = ui.downloads != null ? n(ui.downloads) : "–";
  $("pf-counts").hidden = !twin;
}
// Your name as you write it (else the name your games are under), a bio, up to five links.
const myName = () => store.get("name", "") || (home && home.player) || "you";
const myLinks = () => normalLinks(kept("links", []));
function normalLinks(list) {
  return (Array.isArray(list) ? list : []).map(l => l && typeof l === "object" ? { t: String(l.t || "").trim().slice(0, 30), u: safeUrl(l.u) } : null)
    .filter(l => l && l.u).slice(0, 5);
}
const safeUrl = Cloud.webLink;
const linkHost = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
function renderLinks() {
  const links = myLinks();
  $("pf-links").replaceChildren(...links.map(l => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.href = l.u; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.innerHTML = `<span class="pf-link-t"></span><span class="pf-link-u machine"></span>`;
    a.firstChild.textContent = l.t || linkHost(l.u);
    a.lastChild.textContent = linkHost(l.u).toUpperCase();
    li.append(a);
    return li;
  }));
  $("pf-links").hidden = !links.length;
}
function renderProfile() {
  const h = home || {}, twin = !!h.has_twin, st = h.style || { replies: [], speeds: {} };
  faceTint($("s-you"), faceFor("you"));
  $("pf-name").textContent = myName().toUpperCase();
  $("pf-handle").textContent = h.player ? `@${h.player}` : "";
  renderProfileLine();
  const bio = store.get("bio", "");
  $("pf-bio").textContent = bio;
  $("pf-bio").hidden = !bio;
  renderLinks();
  $("pf-bio-add").hidden = !twin || !!bio || myLinks().length > 0;
  const facts = [];
  if (h.signature) facts.push(["As White", `<span class="san">${esc(h.signature.move)}</span>`, `${Math.round(h.signature.share * 100)}% OF YOUR GAMES AS WHITE`]);
  for (const r of st.replies) facts.push([`Against <span class="san">${esc(r.after)}</span>`, `<span class="san">${esc(r.move)}</span>`, `${Math.round(r.share * 100)}% OF THE TIME`]);
  const speeds = Object.entries(SPEED).filter(([k]) => st.speeds[k]).map(([k, label]) => `${label} ${st.speeds[k]}`);
  $("pf-style").innerHTML = facts.map(([what, move, share]) =>
    `<li><span class="pf-what">${what}</span><span class="pf-move">${move}</span><span class="pf-share machine">${share}</span></li>`).join("")
    + (speeds.length ? `<li class="pf-speeds"><span class="pf-what">By speed</span><span class="machine">${speeds.map(esc).join(" · ").toUpperCase()}</span></li>` : "");
  $("pf-style-wrap").hidden = !twin || (!facts.length && !speeds.length);
  renderProfileGrid();
}

// The few words your page and your Twin's row carry: the ones you pinned before cards existed,
// else your three strongest measured traits.
function myStyles() {
  const traits = (home && home.traits) || [];
  const pinned = kept("pins", []).map(id => traits.find(t => t.id === id)).filter(Boolean);
  return (pinned.length ? pinned : traits.slice(0, 3)).map(t => t.title);
}

/* ------------------------------------------------------------ your cards */
// Each measured thing about you as a square picture in your face's colours (cards.js). The
// studio picks the words, the layout and the colours; the picture leaves as a PNG or as an
// image tag for your own site. Every look is kept per card on this device.
const cardUi = { id: null };
let measureCtx = null, fontsReady = null;
const measure = (t, font) => { const c = (measureCtx ||= document.createElement("canvas").getContext("2d")); c.font = font; return c.measureText(t).width; };
// canvas text uses only fonts already loaded: wait for the three before the first card
const cardFonts = () => (fontsReady ||= document.fonts
  ? Promise.all([C.FONTS.pixel(40), C.FONTS.serif(40), C.FONTS.mono(40)].map(f => document.fonts.load(f).catch(() => null)))
  : Promise.resolve());
const cardList = () => C.cards(home, store.get("bio", ""));
const cardHandle = () => (home && home.player) || "";
const cardStyle = (id, i) => C.style(kept("card-styles", {})[id], i);
function setCardStyle(id, patch) {
  const all = kept("card-styles", {});
  keep("card-styles", { ...all, [id]: { ...(all[id] || {}), ...patch } });
}
function cardOps(card, i, over = {}) {
  return C.build(card, { ...cardStyle(card.id, i), ...over, face: faceFor("you"), handle: cardHandle() }, measure);
}
function drawCard(canvas, ops) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  C.paint(ctx, ops, canvas.width / C.SIZE);
}
function cardCanvas(px, ops) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  drawCard(c, ops);
  return c;
}
// Your posts, newest first, then what your games measured, three to a row. The first square
// makes a new post.
const myPosts = () => (Array.isArray(kept("posts", [])) ? kept("posts", []) : []).map(P.normalize).filter(Boolean);
const postCtx = () => ({ face: faceFor("you"), handle: cardHandle(), rating: (home && home.rating) || 0 });
function postCanvas(post, px) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  P.paint(c.getContext("2d"), P.layout(post, postCtx(), measure).ops, px / P.SIZE);
  return c;
}
async function renderPosts() {
  const twin = !!(home && home.has_twin);
  $("pf-posts-panel").hidden = !twin || (ui.pfTab || "posts") !== "posts";
  if (!twin) return;
  await cardFonts();
  if (ui.route !== "you") return;
  const tile = (href, label, canvas) => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.className = "pf-post"; a.href = href; a.setAttribute("aria-label", label);
    if (canvas) { canvas.setAttribute("aria-hidden", "true"); a.append(canvas); }
    li.append(a);
    return li;
  };
  const make = tile("#/post", "Make a post");
  make.firstChild.classList.add("pf-make");
  make.firstChild.innerHTML = `<span class="pf-plus" aria-hidden="true">+</span><span class="pf-make-t">New post</span>`;
  const px = Math.min(432, Math.ceil(((document.querySelector(".pf-posts")?.clientWidth || 600) / 3) * (window.devicePixelRatio || 1)));
  const mine = myPosts();
  const posts = mine.sort((a, b) => b.made - a.made).map(p => {
    const li = tile(`#/view/${p.id}`, P.describe(p, cardHandle()), postCanvas(p, px));
    if (p.voice) li.firstChild.insertAdjacentHTML("beforeend", `<span class="pf-voice-mark" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M1 5v2M3.5 3v6M6 1v10M8.5 3.5v5M11 5v2" stroke="currentColor" stroke-width="1.4"/></svg></span>`);
    return li;
  });
  // sounds recorded and never posted, or left by deleted posts, go
  V.prune(new Set([...mine, ui.draft].filter(p => p && p.voice).map(p => p.voice.id))).catch(() => {});
  const hidden = new Set(kept("hidden-cards", [])), all = cardList();
  const cards = all.map((card, i) => [card, i]).filter(([card]) => !hidden.has(card.id)).map(([card, i]) => {
    const li = tile(`#/cards/${encodeURIComponent(card.id)}`, C.describe(card, cardHandle()), cardCanvas(px, cardOps(card, i)));
    li.firstChild.classList.add("pf-measured");
    return li;
  });
  $("pf-posts").replaceChildren(make, ...posts, ...cards);
  const n = all.length - cards.length;
  $("pf-hidden").hidden = !n;
  $("pf-hidden-n").textContent = `${plural(n, "card")} from your games hidden.`;
}
$("pf-unhide").addEventListener("click", () => { keep("hidden-cards", []); renderPosts(); });
// A measured card you don't want on your page goes, and can come back from under the grid.
$("cd-hide").addEventListener("click", () => {
  const { card } = currentCard(), hidden = new Set(kept("hidden-cards", []));
  if (hidden.has(card.id)) { hidden.delete(card.id); keep("hidden-cards", [...hidden]); return void renderCards(); }
  hidden.add(card.id); keep("hidden-cards", [...hidden]);
  ui.pfTab = "posts"; go("you");
});
function cardNotice(text, ok = true) {
  $("cd-notice").hidden = !text;
  $("cd-notice").textContent = text || "";
  $("cd-notice").classList.toggle("ok", ok);
}
function currentCard() {
  const list = cardList();
  let i = list.findIndex(c => c.id === cardUi.id);
  if (i < 0) { i = 0; cardUi.id = list[0].id; }
  return { list, i, card: list[i] };
}
function radio(label, on, onPick, canvas) {
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on));
  b.setAttribute("aria-label", label); b.title = label;
  if (canvas) { canvas.setAttribute("aria-hidden", "true"); b.append(canvas); }
  b.addEventListener("click", onPick);
  return b;
}
function renderCards() {
  const { list, i, card } = currentCard(), st = cardStyle(card.id, i), face = faceFor("you");
  $("cd-count").textContent = `${i + 1} OF ${list.length}`;
  $("cd-hide").textContent = kept("hidden-cards", []).includes(card.id) ? "Show on my page" : "Hide from my page";
  drawCard($("cd-big"), cardOps(card, i));
  $("cd-big").setAttribute("aria-label", C.describe(card, cardHandle()));
  $("cd-quotes").replaceChildren(...list.map((c, k) => {
    const li = document.createElement("li");
    li.append(radio(c.title, k === i, () => { cardUi.id = c.id; cardNotice(null); renderCards(); }, cardCanvas(216, cardOps(c, k))));
    return li;
  }));
  $("cd-layouts").replaceChildren(...C.LAYOUTS.map(([id, label]) => {
    const b = radio(label, st.layout === id, () => { setCardStyle(card.id, { layout: id }); renderCards(); }, cardCanvas(216, cardOps(card, i, { layout: id })));
    b.append(Object.assign(document.createElement("span"), { textContent: label }));
    return b;
  }));
  $("cd-schemes").replaceChildren(...C.SCHEMES.map(([id, label]) => {
    const c = C.colours(id, face), b = radio(label, st.scheme === id, () => { setCardStyle(card.id, { scheme: id }); renderCards(); });
    b.className = "cd-scheme";
    b.style.setProperty("--s-bg", c.bg); b.style.setProperty("--s-fg", c.fg); b.style.setProperty("--s-ac", c.accent);
    b.innerHTML = `<i aria-hidden="true"></i><span></span>`;
    b.querySelector("span").textContent = label;
    return b;
  }));
  // keep the chosen words in view in their strip
  const on = $("cd-quotes").children[i];
  if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center", behavior: reducedMotion ? "auto" : "smooth" });
}
const cardFile = card => `you-vs-you-${String(card.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "card"}.png`;
const fullCard = () => { const { card, i } = currentCard(); return { card, canvas: cardCanvas(C.SIZE, cardOps(card, i)) }; };
const pngOf = canvas => new Promise(r => canvas.toBlob(r, "image/png"));
// The phone app shares through the system sheet when it can write a file; a browser downloads.
async function shareCardFile(blob, name, title) {
  const fs = globalThis.Capacitor?.Plugins?.Filesystem, share = globalThis.Capacitor?.Plugins?.Share;
  if (fs && share) {
    const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
    const { uri } = await fs.writeFile({ path: name, data, directory: "CACHE" });
    await share.share({ title, files: [uri], dialogTitle: "Share your picture" });
    return true;
  }
  const file = typeof File === "function" ? new File([blob], name, { type: blob.type || "image/png" }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return true; }
  return false;
}
// The phone hands the picture to the share sheet; a computer downloads it. Returns what to say.
async function shareImage(blob, name, title) {
  if (PHONE) {
    try { if (await shareCardFile(blob, name, title)) return ""; }
    catch (e) { if (/cancel/i.test(String(e && e.message))) return ""; }
    throw new Error("This phone can't save pictures from the app yet. Copy the embed code instead.");
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return `Saving ${name}, 1080 × 1080.`;
}
$("cd-save").addEventListener("click", async () => {
  const b = $("cd-save"); b.disabled = true;
  try {
    const { card, canvas } = fullCard(), blob = await pngOf(canvas);
    const said = await shareImage(blob, cardFile(card), card.title);
    cardNotice(said || null);
  } catch (e) { cardNotice(e.message || String(e), false); }
  finally { b.disabled = false; }
});
$("cd-embed").addEventListener("click", async () => {
  const { card, canvas } = fullCard();
  const code = C.embed(canvas.toDataURL("image/png"), card, cardHandle());
  $("cd-code").value = code;
  $("cd-code-wrap").hidden = false;
  try {
    await navigator.clipboard.writeText(code);
    cardNotice("Copied. Paste it into your site's HTML; it needs no other file.");
  } catch (e) {
    $("cd-code-wrap").open = true; $("cd-code").focus(); $("cd-code").select();
    cardNotice("Select the code below and copy it.", false);
  }
});
// left and right walk the cards, as a strip of pictures should
$("cd-big").addEventListener("keydown", e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d) return;
  const { list, i } = currentCard();
  cardUi.id = list[(i + d + list.length) % list.length].id; renderCards();
});
{  // a swipe on the big card moves to the next words
  let x0 = null;
  $("cd-big").addEventListener("pointerdown", e => { x0 = e.clientX; });
  $("cd-big").addEventListener("pointerup", e => {
    if (x0 === null || Math.abs(e.clientX - x0) < 40) { x0 = null; return; }
    const { list, i } = currentCard(), d = e.clientX < x0 ? 1 : -1; x0 = null;
    cardUi.id = list[(i + d + list.length) % list.length].id; cardNotice(null); renderCards();
  });
}
$("cd-big").tabIndex = 0;

/* ------------------------------------------------------------ your posts */
// Kept on this device as small lists of items (posts.js), newest first, at most sixty.
function savePost(post) {
  const all = myPosts().filter(p => p.id !== post.id);
  all.unshift(post);
  keep("posts", all.slice(0, P.MAX_POSTS));
}
function deletePost(id) {
  const gone = myPosts().find(p => p.id === id);
  keep("posts", myPosts().filter(p => p.id !== id));
  if (gone && gone.voice) V.deleteAudio(gone.voice.id).catch(() => {});
}
// What the studio offers from your games: every measured card as a template, every line in your voice.
function studioCtx(isNew) {
  const list = cardList();
  return { ...postCtx(), measure, phone: PHONE, isNew,
    words: list.filter(c => !c.name).map(c => ({ title: c.title, line: c.line })),
    templates: list.slice(0, 8).map((card, i) => ({ label: card.title, scheme: cardStyle(card.id, i).scheme, ops: cardOps(card, i) })),
    guides: store.get("guides", "thirds"), setGuides: g => store.set("guides", g),
    onSave(post) {
      try { savePost(post); } catch { return void notice("ps-notice", "This device is out of room for posts. Delete an old one first."); }
      ui.posted = post.id;
      go("view", post.id);
    } };
}
const notice = (id, text) => { $(id).hidden = !text; $(id).textContent = text || ""; $(id).classList.remove("ok"); };

/* ------------------------------------------------------------ a post, posted */
// Made, then posted, and only then shared: as a picture or as an embed, as it was posted.
const viewUi = { id: null };
const viewed = () => myPosts().find(p => p.id === viewUi.id);
function renderView() {
  const post = viewed();
  if (!post) return void go("you");
  const just = ui.posted === post.id;
  ui.posted = null;
  const c = $("pv-big");
  c.getContext("2d").clearRect(0, 0, P.SIZE, P.SIZE);
  P.paint(c.getContext("2d"), P.layout(post, postCtx(), measure).ops);
  c.setAttribute("aria-label", P.describe(post, cardHandle()));
  $("pv-title").textContent = just ? "Posted" : "Your post";
  const d = new Date(post.made), two = v => String(v).padStart(2, "0");  // the day it was posted, where you are
  $("pv-when").textContent = post.made ? `POSTED ${two(d.getDate())}.${two(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}` : "";
  $("pv-lede").hidden = !just;
  $("pv-save").textContent = PHONE ? "Share image" : "Save image";
  $("pv-edit").href = `#/post/${post.id}`;
  $("pv-code-wrap").hidden = true;
  notice("pv-notice", null);
  renderVoice(post);
}
// A voice note plays here, its waveform scrolling past the line as it does while recording.
const pv = { audio: null, speed: 1, frame: 0, levels: [], pos: 0 };
function pvStop() {
  cancelAnimationFrame(pv.frame);
  if (pv.audio) { pv.audio.pause(); URL.revokeObjectURL(pv.audio.src); pv.audio = null; }
}
{  // a waveform is drawn in pixels: draw it again when the window or the light changes
  let queued = 0;
  const again = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => {
    if (ui.route === "view" && viewed()?.voice) pvDraw();
    if (ui.route === "post") Studio.redraw();
  }); };
  window.addEventListener("resize", again);
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", again);
}
function pvDraw() {
  const cv = $("pv-wave"), dpr = Math.min(3, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  V.drawWave(cv.getContext("2d"), w, h, pv.levels, { progress: pv.pos, dpr,
    colours: { ink: css("--ink"), faint: css("--rule"), rest: css("--ink-3"), line: pv.audio && !pv.audio.paused ? css("--human") : css("--ink-2") } });
}
{  // the waveform is the seek bar
  let seeking = false;
  const seek = e => {
    const v = viewed()?.voice;
    if (!v) return;
    pv.pos = V.at(e, $("pv-wave"));
    if (pv.audio) pv.audio.currentTime = pv.pos * v.ms / 1000;
    $("pv-time").textContent = V.clock(pv.pos * v.ms);
    pvDraw();
  };
  $("pv-wave").addEventListener("pointerdown", e => { seeking = true; try { $("pv-wave").setPointerCapture(e.pointerId); } catch { /* fine */ } seek(e); });
  $("pv-wave").addEventListener("pointermove", e => { if (seeking) seek(e); });
  $("pv-wave").addEventListener("pointerup", () => { seeking = false; });
  $("pv-wave").addEventListener("pointercancel", () => { seeking = false; });
}
function renderVoice(post) {
  pvStop();
  const v = post.voice;
  $("pv-voice").hidden = !v;
  if (!v) return;
  pv.levels = V.decodePeaks(v.peaks); pv.speed = 1; pv.pos = 0;
  $("pv-vtitle").textContent = v.title || "";
  $("pv-vtitle").hidden = !v.title;
  $("pv-time").textContent = "0:00"; $("pv-len").textContent = ` / ${V.clock(v.ms)}`;
  $("pv-play").textContent = "Play"; $("pv-speed").textContent = "1×";
  $("pv-words").textContent = v.words || "";
  $("pv-words").hidden = !v.words;
  requestAnimationFrame(() => pvDraw());
}
$("pv-play").addEventListener("click", async () => {
  const v = viewed()?.voice;
  if (!v) return;
  if (pv.audio && !pv.audio.paused) { pv.audio.pause(); $("pv-play").textContent = "Play"; return pvDraw(); }
  if (!pv.audio) {
    const blob = await V.getAudio(v.id).catch(() => null);
    if (!blob) return pvSay("This note's sound isn't on this device.", false);
    pv.audio = await V.player(blob);
    pv.audio.onended = () => { $("pv-play").textContent = "Play"; cancelAnimationFrame(pv.frame); pv.pos = 1; pvDraw(); };
  }
  pv.audio.currentTime = pv.pos >= 0.995 ? 0 : pv.pos * v.ms / 1000;
  pv.audio.playbackRate = pv.speed;
  try { await pv.audio.play(); } catch { return pvSay("This device couldn't play the note.", false); }
  $("pv-play").textContent = "Pause";
  const loop = () => {
    if (!pv.audio || pv.audio.paused) return;
    $("pv-time").textContent = V.clock(pv.audio.currentTime * 1000);
    pv.pos = Math.min(1, pv.audio.currentTime * 1000 / Math.max(1, v.ms));
    pvDraw();
    pv.frame = requestAnimationFrame(loop);
  };
  loop();
});
$("pv-speed").addEventListener("click", () => {
  pv.speed = pv.speed === 1 ? 0.75 : pv.speed === 0.75 ? 0.5 : 1;
  if (pv.audio) pv.audio.playbackRate = pv.speed;
  $("pv-speed").textContent = `${pv.speed}×`;
});
const audioExt = mime => (/mp4|aac/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : "webm");
$("pv-audio").addEventListener("click", async () => {
  const v = viewed()?.voice, blob = v && await V.getAudio(v.id).catch(() => null);
  if (!blob) return pvSay("This note's sound isn't on this device.", false);
  try { pvSay((await shareImage(blob, `you-vs-you-voice-${v.id}.${audioExt(v.mime)}`, "A voice note")).replace("1080 × 1080", V.clock(v.ms)) || null); }
  catch (e) { pvSay(e.message || String(e), false); }
});
const viewCanvas = () => { const c = document.createElement("canvas"); c.width = c.height = P.SIZE; P.paint(c.getContext("2d"), P.layout(viewed(), postCtx(), measure).ops); return c; };
const pvSay = (text, ok = true) => { notice("pv-notice", text); $("pv-notice").classList.toggle("ok", ok); };
$("pv-save").addEventListener("click", async () => {
  const b = $("pv-save"); b.disabled = true;
  try {
    const blob = await pngOf(viewCanvas());
    pvSay((await shareImage(blob, `you-vs-you-post-${viewUi.id}.png`, P.describe(viewed(), cardHandle()))) || null);
  } catch (e) { pvSay(e.message || String(e), false); }
  finally { b.disabled = false; }
});
$("pv-embed").addEventListener("click", async () => {
  const alt = P.describe(viewed(), cardHandle()).replace(/[&"<>]/g, ch => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[ch]);
  const img = `<img src="${viewCanvas().toDataURL("image/png")}" alt="${alt}" width="540" height="540" style="max-width:100%;height:auto;display:block">`;
  const v = viewed().voice, blob = v && await V.getAudio(v.id).catch(() => null);
  // a voice note embeds with its sound: one figure, the picture over a player, nothing else to host
  const code = blob ? `<figure style="margin:0;max-width:540px">${img}<audio controls preload="none" src="${await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); })}" style="width:100%;margin-top:8px"></audio></figure>` : img;
  $("pv-code").value = code; $("pv-code-wrap").hidden = false;
  try { await navigator.clipboard.writeText(code); pvSay("Copied. Paste it into your site's HTML; it needs no other file."); }
  catch { $("pv-code-wrap").open = true; $("pv-code").focus(); $("pv-code").select(); pvSay("Select the code below and copy it.", false); }
});
armed($("pv-delete"), "Tap again to delete it", () => { deletePost(viewUi.id); ui.pfTab = "posts"; go("you"); });
// A measured card, made yours: its words and face become items you can move and change.
$("cd-edit").addEventListener("click", () => {
  const { card, i } = currentCard(), st = cardStyle(card.id, i);
  const post = P.fromCard(cardOps(card, i), { scheme: st.scheme, colours: C.colours(st.scheme, faceFor("you")), measure });
  ui.draft = post;
  go("post");
});

/* ------------------------------------------------------------ edit profile */
// A bio drafted from the strongest things your games measured, in your voice, under 160.
function draftBio() {
  const lines = cardList().filter(c => !c.name).map(c => c.line.trim()).filter(Boolean);
  let out = "";
  for (const l of lines) {
    const next = out ? `${out} ${l}` : l;
    if (next.length > 160) continue;
    out = next;
    if (out.length > 90) break;
  }
  return out;
}
const edLinks = { list: [] };
function renderEdLinks() {
  const list = edLinks.list;
  $("ed-links").replaceChildren(...list.map((l, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<div class="ed-link-in"><label class="sr-only" for="ed-t${i}">Title of link ${i + 1}</label><input id="ed-t${i}" class="ed-t" type="text" maxlength="30" placeholder="Title">
      <label class="sr-only" for="ed-u${i}">Address of link ${i + 1}</label><input id="ed-u${i}" class="ed-u" type="url" inputmode="url" maxlength="200" placeholder="yoursite.com" autocomplete="url" spellcheck="false" autocapitalize="off"></div>
      <div class="ed-link-do"><button type="button" class="ed-ico" data-do="up" aria-label="Move link ${i + 1} up"${i ? "" : " disabled"}>↑</button><button type="button" class="ed-ico" data-do="down" aria-label="Move link ${i + 1} down"${i < list.length - 1 ? "" : " disabled"}>↓</button><button type="button" class="ed-ico" data-do="remove" aria-label="Remove link ${i + 1}">×</button></div>`;
    li.querySelector(".ed-t").value = l.t; li.querySelector(".ed-u").value = l.u;
    li.querySelector(".ed-t").addEventListener("input", e => { l.t = e.target.value; });
    li.querySelector(".ed-u").addEventListener("input", e => { l.u = e.target.value; e.target.removeAttribute("aria-invalid"); });
    for (const b of li.querySelectorAll("[data-do]")) b.addEventListener("click", () => {
      const d = b.dataset.do;
      if (d === "remove") list.splice(i, 1);
      else { const j = d === "up" ? i - 1 : i + 1; [list[i], list[j]] = [list[j], list[i]]; }
      renderEdLinks();
      const focus = $("ed-links").children[Math.min(d === "up" ? i - 1 : d === "down" ? i + 1 : i, list.length - 1)];
      (focus?.querySelector(`[data-do="${d === "remove" ? "remove" : d}"]:not(:disabled)`) || focus?.querySelector(".ed-t") || $("ed-add")).focus();
    });
    return li;
  }));
  $("ed-add").hidden = list.length >= 5;
}
function renderEdit() {
  $("ed-name").value = store.get("name", "");
  $("ed-name").placeholder = (home && home.player) || "Your name";
  $("ed-handle").textContent = home && home.player ? `YOUR GAMES ARE UNDER @${home.player.toUpperCase()}` : "";
  $("ed-bio").value = store.get("bio", "");
  $("ed-bio-n").textContent = `${$("ed-bio").value.length} / 160`;
  $("ed-draft").hidden = !draftBio();
  edLinks.list = myLinks().map(l => ({ ...l }));
  if (!edLinks.list.length) edLinks.list.push({ t: "", u: "" });
  renderEdLinks();
  notice("ed-notice", null);
}
$("ed-bio").addEventListener("input", () => { $("ed-bio-n").textContent = `${$("ed-bio").value.length} / 160`; });
$("ed-draft").addEventListener("click", () => {
  $("ed-bio").value = draftBio(); $("ed-bio").dispatchEvent(new Event("input")); $("ed-bio").focus();
});
$("ed-add").addEventListener("click", () => {
  if (edLinks.list.length >= 5) return;
  edLinks.list.push({ t: "", u: "" }); renderEdLinks();
  $("ed-links").lastElementChild.querySelector(".ed-t").focus();
});
$("ed-form").addEventListener("submit", e => {
  e.preventDefault();
  const rows = edLinks.list.filter(l => l.t.trim() || l.u.trim());
  const bad = rows.findIndex(l => !safeUrl(l.u));
  if (bad >= 0) {
    const i = edLinks.list.indexOf(rows[bad]), input = $("ed-u" + i);
    input.setAttribute("aria-invalid", "true"); input.focus();
    return notice("ed-notice", rows[bad].u.trim() ? "That address doesn't look like a web link. Try one like yoursite.com." : "Add the address for this link, or remove it.");
  }
  store.set("name", $("ed-name").value.trim().slice(0, 40));
  store.set("bio", $("ed-bio").value.trim().replace(/\s+/g, " ").slice(0, 160));
  keep("links", rows.map(l => ({ t: l.t.trim().slice(0, 30), u: safeUrl(l.u) })));
  go("you");
});

$("pf-share").addEventListener("click", () => (me ? $("acct-publish") : $("acct-in")).click());

const ENTER = {
  async today(param) {
    await loadHome();
    if (ui.route !== "today") return;  // a link opened while loading: don't pull the player back
    const kind = L.homeKind({ twin: !!(home && home.has_twin), building: buildingMine(), days: progress.days.length,
      welcomed: store.get("welcomed", "") === "1", lesson: param === "lesson" });
    if (kind !== "today") {  // replace, not push: Back never lands on "#/" only to bounce again
      if (window.history && history.replaceState) history.replaceState(null, "", "#/" + kind);
      show(kind);
      return;
    }
    renderUpdate();
    const slugs = [...LEGENDS.map(l => l.slug), ...(canGuessYourself() ? ["you"] : [])];
    const slug = ui.lessonSlug && slugs.includes(ui.lessonSlug) ? ui.lessonSlug : L.legendOfDay(LEGENDS.map(l => l.slug));
    if (!lesson || lesson.slug !== slug || lesson.done) await startLesson(slug);
    else renderLesson();
  },
  async bots() { await loadHome(); renderBots(); },
  async cards(param) {
    await loadHome();
    if (!(home && home.has_twin)) { go("you"); return; }
    if (param) cardUi.id = param;
    $("cd-save").textContent = PHONE ? "Share image" : "Save image";
    $("cd-code-wrap").hidden = true; cardNotice(null);
    await cardFonts();
    if (ui.route === "cards") renderCards();
  },
  async post(param) {
    await loadHome();
    if (!(home && home.has_twin)) { go("you"); return; }
    await cardFonts();
    if (ui.route !== "post") return;
    // a post you left unsaved comes back as you left it
    const old = param ? myPosts().find(p => p.id === param) : null, draft = ui.draft;
    ui.draft = null;
    if (param && !old) { go("you"); return; }
    const post = (draft && (!old || draft.id === old.id) ? draft : old) || P.blank();
    Studio.openStudio(post, studioCtx(!myPosts().some(p => p.id === post.id)));
  },
  async view(id) {
    await loadHome();
    await cardFonts();
    if (ui.route !== "view") return;
    viewUi.id = id;
    renderView();
  },
  async edit() {
    await loadHome();
    if (!(home && home.has_twin)) { go("you"); return; }
    renderEdit();
  },
  async link(id) { await renderLink(id); },
  async home() { await loadHome(); renderHome(); },
  practice: openPractice,
  welcome() {},
  start() { renderStart(); },
  async meet(param) {
    $("ritual").classList.remove("converge");
    $("meet-notice").hidden = true;
    ui.bot = param && param.startsWith("bot:") ? param.slice(4) : param && /^(player|shared):/.test(param) ? param : null;
    const someone = !ui.bot ? null
      : ui.bot.startsWith("player:") ? ((home && home.others) || []).find(o => "player:" + o.name === ui.bot)
      : ui.bot.startsWith("shared:") ? ((home && home.shared) || []).find(o => "shared:" + o.id === ui.bot) : null;
    const l = someone ? { short: someone.name, rating: someone.rating, slug: null,
      bio: someone.id ? `${someone.name} built this from ${n(someone.games)} of their own games and shared it with you.` : `Built from ${n(someone.games)} of their public games.` }
      : ui.bot ? legend(ui.bot) : null;
    $("meet-one").textContent = l ? l.short : "YOU";
    $("meet-two").textContent = l ? l.short.toUpperCase() : "YOU";
    $("meet-one").classList.toggle("legend", !!l);
    $("meet-two").classList.toggle("legend", !!l);
    const fk = someone ? ui.bot : l ? "bot:" + l.slug : null;
    $("meet-face").hidden = !fk;
    if (fk) $("meet-face").replaceChildren(faceEl(fk, `${l.short}'s face`));
    $("meet-bio").hidden = !l;
    $("meet-unfollow").hidden = !(someone && someone.id);
    renderFav();
    if (l) {
      $("meet-bio").textContent = l.bio;
      $("versions").replaceChildren();
      const b = (l.slug && home && home.legend_facts && home.legend_facts[l.slug]) || {};
      $("meet-basis").textContent = someone ? `THEIR BOT · ${n(someone.games)} GAMES · RATING ${someone.rating}`
        : `HIS BOT · ${b.games ? n(b.games) + " GAMES · " : ""}${b.period ? b.period + " · " : ""}RATING ${b.rating || l.rating}`;
      renderSides();
      return;
    }
    const r = await request("/api/versions");
    if (ui.route !== "meet") return;
    versions = r.ok ? r.data.versions : [];
    if (!versions.length) { go("new"); return; }
    const years = versions.filter(v => v.kind === "year");
    ui.oldest = years.length ? years[years.length - 1].id : null;
    ui.version = versions.some(v => v.id === param) ? param : "current";
    renderVersions();
  },
  game() {
    if (!state || !state.game) { request("/api/state").then(r => { if (ui.route !== "game") return; applyGame(r); if (!state || !state.game) go(""); }); return; }
    renderGame();
  },
  async reflection() {
    $("ref-body").hidden = true; $("ref-wait").hidden = false; $("ref-notice").hidden = true;
    if (!reflection) {
      const r = await request("/api/reflection");
      if (!r.ok) { $("ref-wait").hidden = true; $("ref-notice").hidden = false; $("ref-notice").textContent = r.data.error; return; }
      reflection = r.data;
    }
    renderReflection(reflection);
  },
  review(param) {
    if (!reflection) { go("reflection"); return; }
    ui.reviewMode = param === "replay" ? "replay" : "difference";
    $("diff").hidden = ui.reviewMode !== "difference";
    $("replay").hidden = ui.reviewMode !== "replay";
    if (ui.reviewMode === "replay") { ui.replayPly = reflection.moves.length; renderReplay(); }
    else { ui.diffIndex = 0; renderDifference(); }
  },
  async you() {
    await loadHome();
    renderProfile();
    renderAccount();
    $("you-face").replaceChildren(faceEl("you"));
    const r = await request("/api/twin");
    $("twin-body").hidden = !r.ok; $("twin-none").hidden = r.ok;
    if (r.ok) renderPortrait(r.data);
    // your openings are told once, in Your style above
    for (const li of $("observations").children) if (/^(As White, you begin|Against 1\.)/.test(li.textContent.trim())) li.hidden = true;
    const a = home && home.games ? await request("/api/archive") : { ok: false };
    ui.years = a.ok ? a.data.years : [];
    renderYears(ui.years);
  },
  face(param) {
    const key = param && (param === "you" || param.startsWith("player:")) ? param : "you";
    const who = key === "you" ? null : key.slice(7);
    const back = () => (ui.faceOnboard ? go("home") : key === "you" ? go("you") : go("meet", key));
    openMaker({
      face: faceFor(key), phone: PHONE, owner: key === "you",
      title: who ? `${who}'s face.` : "Your face.",
      lede: ui.faceOnboard ? "Your games are on their way. Meanwhile, give your Twin a face."
        : who ? "Their bot wears it across the board." : "Your Twin wears it across the board.",
      fact: `32 × 32 · TWO INKS AND AN ACCENT · KEPT ON THIS ${PHONE ? "PHONE" : "COMPUTER"}`,
      avatar: null,
      onSave: async f => {
        const next = { ...faces, [key]: f };
        const r = await request("/api/faces", { faces: next });
        if (!r.ok) return false;
        faces = next; back(); ui.faceOnboard = false;
        return true;
      },
      onLeave: () => { back(); ui.faceOnboard = false; },
    });
    // your Chess.com picture, when you have a Chess.com account here (the desktop fetches it)
    if (!PHONE && key === "you") request("/api/settings").then(r => {
      if (!r.ok || ui.route !== "face" || !(r.data.accounts || []).some(a => a.platform === "chesscom")) return;
      $("face-avatar").hidden = false;
      setAvatar(async () => { const a = await request("/api/avatar"); if (!a.ok) throw new Error(a.data.error); return a.data.avatar; });
    });
  },
  async settings() {
    await loadHome();
    renderAccount();
    if (PHONE) { renderPhoneSettings(); return; }
    const r = await request("/api/settings");
    if (r.ok) { ui.settings = r.data; renderSettings(r.data); }
  },
  new() { renderImport(); renderPairing(); },
  build() { pollJob(); },
  setup() { renderSetup(); pollJob(); },
};
function renderUpdate() {
  const upd = $("home-update"), h = home || {};
  upd.hidden = !h.update;
  if (!h.update) return;
  upd.replaceChildren(document.createTextNode(`Version ${h.update.version} is out. `));
  const a = document.createElement("button");
  a.className = "quiet"; a.textContent = "See what's new";
  a.addEventListener("click", () => request("/api/open-update", {}));
  upd.append(a);
}

/* meet: YOU ↓ YOU ↓ PLAY, or a legend and his bot */
function renderSides() {
  for (const b of $("sides").children) b.setAttribute("aria-pressed", String(b.dataset.side === ui.side));
}
function renderVersions() {
  const shown = versions.filter(v => v.kind !== "year" || v.id === ui.oldest || v.id === ui.version);
  const buttons = shown.map(v => {
    const b = document.createElement("button");
    b.textContent = versionName(v);
    b.setAttribute("aria-pressed", String(v.id === ui.version));
    b.addEventListener("click", () => { ui.version = v.id; renderVersions(); });
    return b;
  });
  $("versions").replaceChildren(...buttons);
  const v = versions.find(x => x.id === ui.version) || versions[0];
  $("meet-basis").innerHTML = `${esc(v.basis)} · RATING ${v.rating} · ${n(v.games)} GAMES${signature(v.signature)}`;
  renderSides();
}
for (const b of $("sides").children) b.addEventListener("click", () => {
  ui.side = b.dataset.side; store.set("side", ui.side); renderSides();
});
async function meet() {
  if (ui.startingGame) return false;
  ui.startingGame = true; $("meet-play").disabled = true;
  try {
    const color = ui.side === "either" ? (Math.random() < 0.5 ? "white" : "black") : ui.side;
    const r = await request("/api/new", ui.bot ? { bot: ui.bot, color } : { version: ui.version, color });
    if (!r.ok) { $("meet-notice").hidden = false; $("meet-notice").textContent = r.data.error; return false; }
    const key = !ui.bot ? "you" : /^(player|shared):/.test(ui.bot) ? ui.bot : "bot:" + ui.bot;
    keep("plays", { ...kept("plays", {}), [key]: (kept("plays", {})[key] || 0) + 1 });
    ui.gameGen = (ui.gameGen || 0) + 1; ui.busy = false; ui.pending = null;
    ui.overSeen = false; ui.flipped = false; ui.selected = null; ui.promo = null; ui.whisperPly = null; ui.viewPly = null;
    reflection = null; clearWhisper();
    applyGame(r);
    $("ritual").classList.add("converge");
    await sleep(reducedMotion || ui.noPace ? 0 : 650);
    go("game");
    await opponentTurn();
    return true;
  } finally {
    ui.startingGame = false; $("meet-play").disabled = false;
  }
}
$("meet-play").addEventListener("click", meet);
// Favourites: any bot but your own Twin, kept on this device for your profile.
const meetKey = () => (!ui.bot ? null : /^(player|shared):/.test(ui.bot) ? ui.bot : "bot:" + ui.bot);
function renderFav() {
  const k = meetKey(), on = !!k && kept("favs", []).includes(k);
  $("meet-fav").hidden = !k;
  $("meet-fav").setAttribute("aria-pressed", String(on));
  $("meet-fav").textContent = on ? "In your favourites" : "Add to favourites";
}
$("meet-fav").addEventListener("click", () => {
  const k = meetKey(), favs = kept("favs", []);
  if (!k) return;
  keep("favs", favs.includes(k) ? favs.filter(x => x !== k) : [k, ...favs]);
  renderFav();
});
// Remove: the bot leaves this phone; the link still works if you open it again.
armed($("meet-unfollow"), "Tap again to remove it", async () => {
  const id = ui.bot && ui.bot.startsWith("shared:") ? ui.bot.slice(7) : null;
  if (!id) return;
  const r = await request("/api/shared/unfollow", { id });
  if (r.ok) { home = r.data; go("bots"); return; }
  $("meet-notice").hidden = false; $("meet-notice").textContent = r.data.error;
});
$("you-play").addEventListener("click", () => go("meet"));

/* the account: phone only, and only once Firebase is wired (cloud.js) */
let me = null;
const acctNotice = (t, ok = false) => {
  for (const id of ["acct-notice", "pf-notice"]) {  // said where you tapped: Settings or your profile
    $(id).hidden = !t; $(id).textContent = t || "";
    $(id).classList.toggle("ok", ok);
    $(id).setAttribute("role", ok ? "status" : "alert");
  }
};
// A destructive button asks once more: the first tap says what will happen, a second within
// four seconds does it. No dialog, nothing to dismiss.
function armed(btn, warning, act) {
  const label = btn.textContent;
  let timer = null;
  btn.addEventListener("click", () => {
    if (!btn.dataset.armed) {
      btn.dataset.armed = "1"; btn.textContent = warning;
      timer = setTimeout(() => { delete btn.dataset.armed; btn.textContent = label; }, 4000);
      return;
    }
    clearTimeout(timer); delete btn.dataset.armed; btn.textContent = label;
    act();
  });
}
// The profile's state line and its share button follow the account.
function profileState(text, share) {
  $("pf-state").textContent = text;
  $("pf-share").hidden = !share;
}
async function renderAccount() {
  const twin = !!(home && home.has_twin);
  if (!(await Cloud.available())) {
    $("account").hidden = true;
    profileState(twin ? "Private" : "", false);
    return;
  }
  $("account").hidden = false;
  try { me = await Cloud.currentUser(); } catch { me = null; }
  $("acct-out").hidden = !!me; $("acct-on").hidden = !me;
  if (!me) { profileState(twin ? "Private" : "", twin); return; }
  $("acct-name").textContent = `Signed in as ${me.name || "you"}.`;
  $("acct-mail").textContent = me.email.toUpperCase();
  $("acct-publish").hidden = !twin;
  let mine = null;
  if (twin) try { mine = await Cloud.botInfo(`twin-${me.uid}`); } catch { mine = null; }
  profileState(!twin ? "" : mine ? "Public" : "Private", twin);
  $("pf-state").classList.toggle("public", !!mine);
  $("pf-share").setAttribute("aria-label", mine ? "Share your profile" : "Publish your profile");
  $("pf-share").title = mine ? "Share your profile" : "Publish your profile";
  ui.downloads = null;
  if (mine) Cloud.downloads(mine.id).then(d => { ui.downloads = d; renderProfileLine(); }).catch(() => {});
  $("acct-unshare").hidden = !mine;
  $("acct-publish").textContent = mine ? "Share your link" : "Share your Twin";
  // the link keeps its case: a bot's id is case-sensitive
  $("acct-pub").innerHTML = mine ? `<span class="link-text">${esc(Cloud.shareUrl(mine.id).replace(/^https:\/\//, ""))}</span> · VERSION ${mine.version}` : "";
  $("acct-as").textContent = twin ? `Your page shows your name (${store.get("name", "") || me.name || "your Google name"}), your bio, your links, your rating and your style. Anyone with the link can play your Twin. Your games stay on your computer.` : "";
}
async function acctDo(btn, fn) {
  btn.disabled = true; acctNotice(null);
  try { await fn(); } catch (e) { acctNotice(e.message || String(e)); }
  btn.disabled = false;
  renderAccount();
}
$("acct-in").addEventListener("click", () => acctDo($("acct-in"), () => Cloud.signIn()));
$("acct-off").addEventListener("click", () => acctDo($("acct-off"), () => Cloud.signOut()));
// Share: publish (or refresh) your Twin unlisted, then hand its link to the system share sheet.
// Followers re-download only when the version changes, so an unchanged Twin is never re-published:
// the link is shared again as it is.
$("acct-publish").addEventListener("click", () => acctDo($("acct-publish"), async () => {
  const fc = faceFor("you");
  const built = `${(home && home.built) || ""}|${store.get("name", "")}|${store.get("bio", "")}|${store.get("links", "")}|${store.get("pins", "")}|${F.encode(F.grid(fc))}|${fc.ink}${fc.ground}${fc.accent}`, id = `twin-${me.uid}`;
  if (store.get("shared-built", "") === built && (await Cloud.botInfo(id).catch(() => null))) return shareLink(Cloud.shareUrl(id));
  const t = await request("/api/twinfile");
  if (!t.ok) throw new Error(t.data.error);
  const st = (home && home.style) || {};
  const f = faceFor("you"), face = { ink: f.ink, ground: f.ground, accent: f.accent, px: F.encode(F.grid(f)) };
  const r = await Cloud.publishTwin(me, t.data, null, home && home.signature, { name: store.get("name", ""), bio: store.get("bio", ""), links: myLinks(), speeds: st.speeds || {}, face,
    styles: myStyles() });
  store.set("shared-built", built);
  await shareLink(Cloud.shareUrl(r.id));
}));
armed($("acct-unshare"), "Tap again: the link stops working", () => acctDo($("acct-unshare"), async () => {
  await Cloud.unpublishTwin(me);
  store.set("shared-built", "");
  acctNotice("Your link no longer works. Anyone who downloaded your Twin keeps the copy they have.", true);
}));
async function shareLink(url) {
  const share = globalThis.Capacitor?.Plugins?.Share;
  const text = "Play my Twin. It plays the moves I would play, learned from my own games. Can you beat me?";
  try {
    if (share) return void (await share.share({ title: "Play my Twin", text, url, dialogTitle: "Send your Twin" }));
    if (navigator.share) return void (await navigator.share({ title: "Play my Twin", text, url }));
  } catch (e) { if (/cancel/i.test(String(e && e.message))) return; }
  await navigator.clipboard.writeText(url);
  acctNotice("Link copied.", true);
}
$("game-back").addEventListener("click", () => go(""));

/* the reflection, the difference, replay */
/* the reflection: progressive disclosure */
async function renderReflection(r) {
  const copy = reflectionCopy(r, botOf(r.version) ? `${botOf(r.version).short}'s bot` : "Your Twin");
  $("ref-wait").hidden = true; $("ref-body").hidden = false;
  $("ref-title").textContent = copy.title;
  $("ref-sub").textContent = copy.sub;
  $("ref-match").textContent = copy.match || "";
  $("ref-match-machine").textContent = copy.matchMachine || "";
  $("ref-match-block").hidden = !copy.match;
  $("ref-parted").textContent = copy.parted || "";
  $("ref-parted-machine").textContent = copy.partedMachine || "";
  $("ref-parted-block").hidden = !copy.parted;
  $("ref-difference").hidden = !(r.divergences && r.divergences.length);
  const steps = ["ref-title", "ref-sub", "ref-match-block", "ref-parted-block", "ref-actions"].map($);
  steps.forEach(s => s.classList.remove("on"));
  for (const s of steps) {
    s.classList.add("on");
    if (!reducedMotion && !ui.noPace) await sleep(s.id === "ref-title" ? 900 : 700);
  }
}
$("ref-difference").addEventListener("click", () => go("review", "difference"));
$("ref-replay").addEventListener("click", () => go("review", "replay"));
$("ref-another").addEventListener("click", () => {
  const vid = reflection && reflection.version && reflection.version.id;
  const target = vid && /^(bot|player|shared):/.test(vid) ? vid
    : ui.bot ? (/^(player|shared):/.test(ui.bot) ? ui.bot : "bot:" + ui.bot) : undefined;
  go("meet", target);
});
$("ref-done").addEventListener("click", () => go(""));
for (const b of document.querySelectorAll("[data-back]")) b.addEventListener("click", () => go("reflection"));
for (const b of document.querySelectorAll("[data-go]")) b.addEventListener("click", () => go(b.dataset.go));

/* see the difference */
function renderDifference() {
  const ds = reflection.divergences, d = ds[ui.diffIndex];
  if (!d) return;
  const l = botOf(reflection.version), copy = differenceCopy(d, l ? `${l.short}'s bot` : "Your Twin", l ? l.short : "you");
  $("diff-you").textContent = copy.you;
  $("diff-twin").textContent = copy.twin;
  $("diff-verdict").textContent = copy.verdict;
  $("diff-history").textContent = copy.history;
  $("diff-machine").textContent = copy.machine;
  $("diff-count").textContent = `${ui.diffIndex + 1} / ${ds.length}`;
  $("diff-prev").disabled = ui.diffIndex === 0;
  $("diff-next").disabled = ui.diffIndex === ds.length - 1;
  review.render({
    pieces: parseBoard(d.fen), orientation: reflection.human_color, last: null, over: false,
    arrows: [{ uci: d.twin, who: "twin" }, { uci: d.human, who: "you" }],
  });
}
$("diff-prev").addEventListener("click", () => { ui.diffIndex = Math.max(0, ui.diffIndex - 1); renderDifference(); });
$("diff-next").addEventListener("click", () => { ui.diffIndex = Math.min(reflection.divergences.length - 1, ui.diffIndex + 1); renderDifference(); });

/* replay */
function renderReplay() {
  const r = reflection, ply = ui.replayPly, last = ply > 0 ? r.moves[ply - 1] : null;
  const byYou = ply > 0 && movedByYou(r.positions, r.human_color, ply);
  review.render({ pieces: parseBoard(r.positions[ply]), orientation: r.human_color, last, lastBy: byYou ? "you" : "twin", over: false });
  $("replay-status").textContent = ply === 0 ? "The beginning." : ply === r.moves.length ? "The end." : byYou ? "Your move." : `${botOf(r.version) ? botOf(r.version).short : "Your Twin"}'s move.`;
  $("replay-count").textContent = `${ply} / ${r.moves.length}`;
  const san = r.san || [];
  $("replay-moves").replaceChildren(...moveRows(san, ply - 1, p => { ui.replayPly = p; renderReplay(); }));
}
const stepReplay = to => { ui.replayPly = Math.max(0, Math.min(reflection.moves.length, to)); renderReplay(); };
$("replay-first").addEventListener("click", () => stepReplay(0));
$("replay-prev").addEventListener("click", () => stepReplay(ui.replayPly - 1));
$("replay-next").addEventListener("click", () => stepReplay(ui.replayPly + 1));
$("replay-last").addEventListener("click", () => stepReplay(reflection.moves.length));
/* you: a portrait, your years */
/* the twin: a portrait */
function renderPortrait(t) {
  $("observations").replaceChildren(...t.observations.map(o => {
    const li = document.createElement("li");
    const p = document.createElement("p"); p.textContent = o.text;
    const m = document.createElement("p"); m.className = "machine"; m.textContent = o.machine;
    li.append(p, m); return li;
  }));
}

/* your years, on the home: oldest to newest, each playable */
function renderYears(years) {
  const ys = (years || []).slice().sort((a, b) => a.year.localeCompare(b.year));
  $("home-years").hidden = ys.length < 2;  // a single year is just "you"
  const most = Math.max(1, ...ys.map(y => y.games));
  $("years").replaceChildren(...ys.map(y => {
    const b = document.createElement("button");
    b.className = "year-tile" + (y.now ? " now" : "");
    b.dataset.version = y.version || "";
    b.disabled = !y.version;
    b.setAttribute("aria-label", y.version ? `Play You · ${y.year}` : `${y.year}: too few games to meet`);
    b.title = y.version
      ? `Play You · ${y.year}${y.now ? " (now)" : ""} · ${n(y.games)} games${y.rating ? ` · rating ${y.rating}` : ""}`
      : `${n(y.games)} games · too few to meet`;
    b.innerHTML = `<span class="yr">${esc(y.year)}<svg class="go" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1.2 9 5 2 8.8z"/></svg></span>`
      + `<span class="vol"><i style="width:${Math.max(6, Math.round(100 * y.games / most))}%"></i></span>`
      + `<span class="op">${y.signature ? esc(y.signature.move) : ""}</span>`;
    b.addEventListener("click", () => { if (y.version) { ui.version = y.version; go("meet", y.version); } });
    return b;
  }));
}
/* settings */
/* settings: practical */
function seg(container, value, key) {
  for (const b of container.children) b.setAttribute("aria-pressed", String(b.dataset[key] === String(value)));
}
function renderSettings(s) {
  seg($("set-updates"), s.prefs.check_updates === false ? "off" : "on", "v");
  seg($("set-device"), s.prefs.device === "gpu" && s.gpu ? "gpu" : "cpu", "d");
  $("set-device").querySelector('[data-d="gpu"]').disabled = !s.gpu;
  $("set-device-machine").textContent = s.gpu ? (s.prefs.device === "gpu" ? "THE MODEL RUNS ON YOUR GPU · STOCKFISH ON CPU" : "AN NVIDIA GPU IS READY")
    : "NO NVIDIA GPU FOUND · CPU ONLY";
  $("set-accounts").replaceChildren(...(s.accounts.length ? s.accounts : [null]).map(a => {
    const p = document.createElement("p"); p.className = "row";
    if (!a) { p.innerHTML = `<span class="body">No accounts yet.</span>`; return p; }
    const name = { chesscom: "Chess.com", lichess: "Lichess" }[a.platform] || a.platform;
    p.innerHTML = `<span class="body">${esc(name)} · ${esc(a.username)}</span><span class="machine">${a.last_import ? "LAST LOOKED " + dmy(a.last_import) : "NOT YET"}</span>`;
    return p;
  }));
  $("set-refresh").disabled = !s.accounts.length || !s.can_import;
  const h = home || {};
  $("set-twin").textContent = s.twin
    ? `Built ${dmy(s.twin.built)} from ${plural(h.built_games || 0, "game")}.` + (h.new_games ? ` ${plural(h.new_games, "new game")} since.` : " Nothing new since.")
    : "There is no Twin yet.";
  $("set-twin-machine").textContent = s.twin ? `DEPTH ${(SPEEDS[s.twin.depth] || "CUSTOM").toUpperCase()}` : "";
  $("set-rebuild").disabled = !s.player;
  $("set-rebuild").textContent = s.twin ? "Rebuild your Twin" : "Build your Twin";
  $("set-estimate").textContent = estimateLine(s.estimate);
  renderSettingsJob();
  seg($("set-depth"), s.prefs.speed ?? "auto", "speed");
  const e = s.estimate, depth = s.prefs.speed ?? e?.depth;
  const pr = s.presets[depth], mine = e && e.depth === depth && e.basis !== "measured";
  $("set-depth-machine").textContent = pr
    ? (s.prefs.speed === null ? `${SPEEDS[depth].toUpperCase()} · ` : "")
      + `${pr.candidates} CANDIDATES · ${n(pr.nodes)} NODES · ~${Math.round(mine ? e.rate : pr.rate)} DECISIONS/S`
      + (mine ? " ON THIS MACHINE" : "")
    : "DEPTH IS CHOSEN AFTER IMPORT";
  const max = Math.min(8, s.cores || 1), workers = s.prefs.workers || s.default_workers;
  const wb = [];
  for (let k = 1; k <= max; k++) { const b = document.createElement("button"); b.dataset.w = String(k); b.textContent = String(k); wb.push(b); }
  $("set-workers").replaceChildren(...wb);
  for (const b of wb) b.addEventListener("click", () => saveSettings({ workers: +b.dataset.w }));
  seg($("set-workers"), workers, "w");
  $("set-workers-machine").textContent = `${s.cores} CORES · ${workers} PARALLEL ANALYSES${s.prefs.workers ? "" : " · AUTO"}`;
  seg($("set-theme"), ui.theme, "v");
  renderBoardChoice();
  seg($("set-whispers"), ui.whispers ? "on" : "off", "v");
  seg($("set-sound"), ui.sound ? "on" : "off", "v");
  $("set-home").textContent = s.storage.home;
  const mb = b => `${(b / 1048576).toFixed(1)} MB`;
  $("set-storage").innerHTML = `<dt>Games</dt><dd>${mb(s.storage.games_bytes)}</dd><dt>Twin</dt><dd>${mb(s.storage.twin_bytes)}</dd>`
    + `<dt>Analysis</dt><dd>${mb(s.storage.analysis_bytes)}</dd><dt>Played here</dt><dd>${n(s.storage.played_games)} games</dd>`;
  const t = s.prefs.temperature;
  $("set-temp").value = t == null ? 0.9 : t;
  $("set-temp-out").textContent = t == null ? "fitted" : Number(t).toFixed(2);
  $("set-players").hidden = (s.players || []).length < 2;
  $("set-player").replaceChildren(...(s.players || []).map(name => {
    const b = document.createElement("button"); b.textContent = name; b.dataset.p = name;
    b.addEventListener("click", async () => { const r = await request("/api/player", { name }); if (r.ok) { home = r.data; state = null; reflection = null; syncNav(); ENTER.settings(); } });
    return b;
  }));
  seg($("set-player"), s.player, "p");
  const tw = s.twin;
  $("set-model").innerHTML = tw ? [["Human model", tw.prior], ["Evaluator", tw.engine], ["Rating", tw.rating],
    ["Rating offset", (tw.elo_offset >= 0 ? "+" : "") + tw.elo_offset], ["Fitted temperature", tw.temperature],
    ["Recency half-life", tw.half_life ? `${tw.half_life} games` : "none"]]
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("") : "";
}
// The phone keeps no sources, depth or hardware: those live on the computer.
function renderPhoneSettings() {
  seg($("set-theme"), ui.theme, "v");
  renderBoardChoice();
  seg($("set-whispers"), ui.whispers ? "on" : "off", "v");
  seg($("set-sound"), ui.sound ? "on" : "off", "v");
  $("set-privacy").textContent = "Everything stays on this phone. Bots play here with no network.";
  $("set-home").textContent = "ON THIS PHONE";
  $("set-storage").innerHTML = `<dt>Your Twin</dt><dd>${home && home.has_twin ? esc(home.player) : "none yet"}</dd>`;
}
async function saveSettings(change) {
  const r = await request("/api/settings", change);
  $("set-notice").hidden = r.ok;
  if (!r.ok) $("set-notice").textContent = r.data.error;
  else ENTER.settings();
}
for (const b of $("set-depth").children) b.addEventListener("click", () => saveSettings({ speed: b.dataset.speed === "auto" ? null : b.dataset.speed }));
for (const b of $("set-updates").children) b.addEventListener("click", () => saveSettings({ check_updates: b.dataset.v === "on" }));
for (const b of $("set-device").children) b.addEventListener("click", () => { if (!b.disabled) saveSettings({ device: b.dataset.d }); });
const THEMES = ["light", "dark", "blue", "pink"];
const ROOM_BOARD = { pink: "blush", blue: "terminal" };  // a room's own board, when you're still on Paper
makeBoard($("set-board-preview")).render({ pieces: parseBoard(START), orientation: "white" });
function applyAppearance() {
  const d = document.documentElement;
  if (THEMES.includes(ui.theme)) d.dataset.theme = ui.theme; else delete d.dataset.theme;
  if (ui.board !== "paper") d.dataset.board = ui.board; else delete d.dataset.board;
}
function chooseTheme(theme) {
  ui.theme = theme; store.set("theme", ui.theme);
  if (ROOM_BOARD[theme] && ui.board === "paper") { ui.board = ROOM_BOARD[theme]; store.set("board", ui.board); }
  applyAppearance(); seg($("set-theme"), ui.theme, "v");
  renderBoardChoice();  // its tones follow the room
}
for (const b of $("set-theme").children) b.addEventListener("click", () => chooseTheme(b.dataset.v));
function renderBoardChoice() {
  let chosen = null;
  for (const b of $("set-board").children) {
    const on = b.dataset.board === ui.board;
    b.setAttribute("aria-checked", String(on));
    if (on) chosen = b;
  }
  if (!chosen) return;
  $("set-board-name").textContent = chosen.dataset.name.toUpperCase();
}
for (const b of $("set-board").children) b.addEventListener("click", () => {
  ui.board = b.dataset.board; store.set("board", ui.board); applyAppearance(); renderBoardChoice();
});
for (const b of $("set-whispers").children) b.addEventListener("click", () => {
  ui.whispers = b.dataset.v === "on"; store.set("whispers", b.dataset.v); seg($("set-whispers"), b.dataset.v, "v");
  if (!ui.whispers) clearWhisper();
});
for (const b of $("set-sound").children) b.addEventListener("click", () => {
  ui.sound = b.dataset.v === "on"; store.set("sound", b.dataset.v); seg($("set-sound"), b.dataset.v, "v");
});
$("set-temp").addEventListener("input", e => { $("set-temp-out").textContent = Number(e.target.value).toFixed(2); });
$("set-temp").addEventListener("change", e => saveSettings({ temperature: Number(e.target.value) }));
$("set-temp-reset").addEventListener("click", () => saveSettings({ temperature: null }));
function renderSettingsJob() {
  const running = jobRunning(), job = ui.job;
  for (const id of ["set-rebuild", "set-estimate"]) $(id).hidden = running;
  $("set-refresh").hidden = running;
  $("set-job").hidden = !running;
  if (running) $("set-job").innerHTML = `${esc(job.kind === "import" ? "Bringing in your games and rebuilding." : "Your Twin is being rebuilt.")}`
    + ` ${esc(timeLeft(job.eta))} <a class="quiet" href="#/build">See</a>`;
}
async function startJob(path, body, notice = "set-notice") {
  const r = await request(path, body);
  if (!r.ok) { $(notice).hidden = false; $(notice).textContent = r.data.error; return false; }
  ui.job = r.data.job; ui.jobAcknowledged = false;
  go("build");
  return true;
}
$("set-refresh").addEventListener("click", () => startJob("/api/import", { source: "accounts", build: true }));
$("set-rebuild").addEventListener("click", () => startJob("/api/build", {}));
for (const b of document.querySelectorAll("[data-forget]")) b.addEventListener("click", () => {
  ui.forget = b.dataset.forget;
  $("forget-confirm").hidden = false;
  $("forget-what").textContent = ui.forget === "twin"
    ? "Your Twin will be forgotten. Your games stay. Type FORGET:"
    : "Your games, your Twin, and everything learned from them will be forgotten. Type FORGET:";
  $("forget-word").value = ""; $("forget-go").disabled = true;
});
$("forget-word").addEventListener("input", e => { $("forget-go").disabled = e.target.value !== "FORGET"; });
$("forget-cancel").addEventListener("click", () => { $("forget-confirm").hidden = true; ui.forget = null; });
$("forget-go").addEventListener("click", async () => {
  const r = await request("/api/forget", { what: ui.forget, confirm: $("forget-word").value });
  $("forget-confirm").hidden = true;
  if (!r.ok) { $("set-notice").hidden = false; $("set-notice").textContent = r.data.error; return; }
  home = r.data; state = null; reflection = null; syncNav();
  go(home.games ? "" : "new");
});

/* +: bring a player. Chess.com: only your own account. Lichess: anyone public. A PGN file. */
const PLUS_PRICE = (() => {
  try { return /-IN\b|^hi\b/.test(navigator.language || "") || (Intl.DateTimeFormat().resolvedOptions().timeZone || "").startsWith("Asia/Kolkata") ? "₹149" : "$5.99"; }
  catch (e) { return "$5.99"; }
})();
function renderImport() {
  for (const b of $("sources").children) b.setAttribute("aria-pressed", String(b.dataset.source === ui.source));
  $("import-form").hidden = !ui.source;
  const pgn = ui.source === "pgn", cc = ui.source === "chesscom", li = ui.source === "lichess";
  $("new-head").textContent = home && home.has_twin ? "BRING A PLAYER." : "SHOW ME YOUR CHESS.";
  $("import-file-label").hidden = !pgn;
  $("import-self").hidden = !(cc || li);
  $("import-self").lastElementChild.textContent = cc ? "This is my account" : "This is me";
  $("import-user").placeholder = pgn ? "Whose games? (their name in the file)" : li ? "A Lichess username" : "Your Chess.com username";
  if (ui.prefill) { $("import-user").value = ui.prefill; ui.prefill = null; }
  if (ui.selfTick) { $("import-self-box").checked = true; ui.selfTick = false; }
  $("import-note").textContent = pgn ? "THE FILE IS READ HERE AND NEVER LEAVES YOUR DEVICE"
    : li ? "ANY PUBLIC LICHESS PLAYER · ONLY PUBLIC GAMES ARE READ"
    : cc ? "YOUR OWN ACCOUNT ONLY · ONLY PUBLIC GAMES ARE READ" : "";
  $("plus-price").textContent = PLUS_PRICE;
  $("notify").setAttribute("aria-pressed", String(store.get("notify-cloud", "") === "yes"));
  $("notify").textContent = store.get("notify-cloud", "") === "yes" ? "We'll tell you here" : "Tell me when it's ready";
}
for (const b of $("sources").children) b.addEventListener("click", () => { ui.source = b.dataset.source; renderImport(); $("import-user").focus(); });
/* pairing: the computer shows a code; the phone types it */
let pairTimer = null;
async function renderPairing() {
  clearTimeout(pairTimer);
  if (PHONE) {
    const r = await request("/api/pair");
    const paired = r.ok && r.data.paired;
    const pending = ui.pendingPair;
    $("pair-form").hidden = paired && !pending; $("pair-done").hidden = !paired;
    if (pending) {
      $("pair-address").value = pending.address;
      $("pair-code-in").value = pending.code;
      pairNotice(paired
        ? `Already paired with ${r.data.address}. Tap Pair below to switch to ${pending.address || "this computer"}.`
        : `Ready to pair with ${pending.address || "your computer"}. Tap Pair below to confirm.`, true);
    }
    if (paired) {
      $("pair-with").textContent = r.data.address;
      const b = await request("/api/pair/bots");
      $("pair-bots").replaceChildren(...(b.ok ? b.data.bots : []).map(bot => botRow({
        faceKey: bot.kind === "you" ? "you" : "player:" + bot.name,
        name: bot.kind === "you" ? `${bot.name} (you)` : bot.name, meta: esc(`RATING ${bot.rating} · ${n(bot.games)} GAMES`),
        side: `<span class="bot-go">Take it</span>`,
        onOpen: async () => {
          const t = await request("/api/pair/take", { name: bot.name, kind: bot.kind });
          pairNotice(t.ok ? `${bot.kind === "you" ? "Your Twin" : bot.name + "'s bot"} is on this phone now.` : t.data.error, t.ok);
        },
      })));
      if (!b.ok && !pending) pairNotice(b.data.error);
    }
    return;
  }
  const r = await request("/api/pairing");
  const v = r.ok ? r.data : { open: false };
  $("pair-open").hidden = !v.open;
  $("pair-start").textContent = v.open ? "Stop pairing" : "Pair a phone";
  if (v.open) {
    $("pair-code").textContent = v.paired ? "PAIRED" : v.code;
    $("pair-qr").innerHTML = v.qr || "";  // our own server's SVG; the phone's camera opens the app on it
    $("pair-addr").textContent = `ADDRESS ${v.address} · CLOSES IN ${Math.ceil(v.seconds_left / 60)} MIN`;
    pairTimer = setTimeout(() => { if (ui.route === "new") renderPairing(); }, 3000);
  }
}
const pairNotice = (t, ok = false) => { $("pair-notice").hidden = !t; $("pair-notice").textContent = t || ""; $("pair-notice").classList.toggle("ok", ok); };
$("pair-start").addEventListener("click", async () => {
  const open = $("pair-open").hidden;
  await request("/api/pairing", { open });
  renderPairing();
});
$("pair-go").addEventListener("click", async () => {
  $("pair-go").disabled = true;
  try {
    const r = await request("/api/pair", { address: $("pair-address").value.trim(), code: $("pair-code-in").value.trim() });
    if (r.ok) ui.pendingPair = null;
    pairNotice(r.ok ? null : r.data.error);
    renderPairing();
  } finally { $("pair-go").disabled = false; }
});
$("pair-forget").addEventListener("click", async () => { await request("/api/unpair", {}); pairNotice(null); renderPairing(); });
$("build-meet").addEventListener("click", () => {
  const who = ui.job && ui.job.result && ui.job.result.someone;
  go("meet", who ? "player:" + who : undefined);
});
$("import-file").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0];
  $("import-file-label").firstChild.textContent = f ? f.name : "Choose a PGN file";
});
$("notify").addEventListener("click", () => {  // interest, kept on this device only: nothing is sent
  store.set("notify-cloud", store.get("notify-cloud", "") === "yes" ? "" : "yes");
  renderImport();
});
function readFile(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); });
}
$("import-form").addEventListener("submit", async e => {
  e.preventDefault();
  const notice = t => { $("import-notice").hidden = !t; $("import-notice").textContent = t || ""; };
  const body = { source: ui.source, username: $("import-user").value.trim() || null, build: true };
  if (ui.source === "pgn") {
    const f = $("import-file").files && $("import-file").files[0];
    if (!f) return notice("Choose a PGN file first.");
    body.pgn = await readFile(f);
  } else if (!body.username) return notice("Which username?");
  if (ui.source === "chesscom" && !$("import-self-box").checked) return notice("Chess.com bots are for your own account. Tick “This is my account”.");
  // Someone else's games make their own bot; they never join yours.
  if (ui.source === "lichess" && !$("import-self-box").checked) body.as_player = body.username;
  notice(null);
  if (await startJob("/api/import", body, "import-notice") && !body.as_player && ui.job) store.set("twin-job", String(ui.job.id));
});

/* build, the pill, setup */
/* build: what is happening, how far along, about how long. No progress bar. */
const BUILD_STAGES = ["REMEMBERING", "FINDING PATTERNS", "COMPARING DECISIONS", "RECONSTRUCTING YOU", "READY"];
const jobRunning = () => !!(ui.job && ui.job.status === "running");
function buildCopy(job) {
  const found = job.result && job.result.found, m = job.meta || {};
  if (job.status === "failed") return { head: "Something stopped us.", sub: "" };
  if (job.status === "done" && job.result && job.result.someone)
    return job.result.built ? { head: "Ready.", sub: `${job.result.someone}'s bot is waiting.` }
      : { head: "Nothing new.", sub: `${job.result.someone}'s bot is already up to date.` };
  if (job.status === "done") return job.kind === "import" && !job.result.built
    ? { head: "Nothing new.", sub: "Your Twin is already up to date." }
    : { head: "Ready.", sub: "Your Twin is waiting." };
  if (job.stage === "FINDING YOUR GAMES" || (job.kind === "import" && job.stage === "STARTING"))
    return { head: "Looking for your games.", sub: "" };
  if (found) return { head: `${n(found)} games found.`, sub: "We're going through them." };
  return { head: m.first ? "Building your Twin." : "Rebuilding your Twin.", sub: "We're going through your games." };
}
function etaMachine(job) {
  if (job.status === "done") return `TOOK ${clock(job.seconds)}`;
  if (job.status !== "running") return "";
  const basis = job.eta == null ? "ESTIMATING"
    : job.eta_basis === "live" ? "FROM THE PACE SO FAR"
    : { "last build": "FROM YOUR LAST BUILD", calibrated: "FROM THIS MACHINE'S PAST PACE" }[(job.meta || {}).basis]
      || "ROUGHLY, FROM MEASURED SPEEDS";
  return `ELAPSED ${clock(job.seconds)} · ${basis}`;
}
function renderJob(job) {
  const copy = buildCopy(job), m = job.meta || {}, running = job.status === "running";
  $("build-head").textContent = copy.head;
  $("build-sub").textContent = copy.sub;
  $("build-eta").textContent = running ? timeLeft(job.eta) : "";
  $("build-eta-machine").textContent = etaMachine(job);
  $("build-first").hidden = !(running && (m.first || m.rereads));
  $("build-first").textContent = m.first ? "Your first build takes longer. Rebuilds at the same depth reuse earlier analysis."
    : "A new depth means reading every game again, once.";
  const names = job.kind === "import" ? ["FINDING YOUR GAMES", ...BUILD_STAGES] : BUILD_STAGES;
  const shown = running ? names : names.filter(s => job.stages.includes(s));
  $("stages").replaceChildren(...shown.map(s => {
    const li = document.createElement("li"), word = document.createElement("span"), note = document.createElement("span");
    word.textContent = s; note.className = "machine";
    const now = running && s === job.stage, done = job.stages.includes(s) && !now;
    li.className = now ? "now" : done ? "done" : "todo";
    if (now) { word.className = "dots"; note.textContent = job.fragments.length ? job.fragments[job.fragments.length - 1] : ""; }
    else if (done && job.durations[s] != null) note.textContent = clock(job.durations[s]);
    li.append(word, note);
    return li;
  }));
  const frags = running ? job.fragments.slice(-4, -1) : [];
  $("fragments").replaceChildren(...frags.map((f, i) => {
    const p = document.createElement("p"); p.className = "machine"; p.textContent = f;
    p.style.opacity = String(0.3 + 0.5 * (i + 1) / frags.length); return p;
  }));
  $("build-leave").hidden = !running;
  $("build-done").hidden = !(job.status === "done" && (job.kind !== "import" || job.result.built));
  $("build-meet").textContent = job.result && job.result.someone ? `Meet ${job.result.someone}'s bot` : "Meet your Twin";
  $("build-drill").hidden = !!job.result?.someone;
  $("build-failed").hidden = job.status !== "failed";
  $("build-error").textContent = job.error || "";
}
// One watcher for background work, wherever you are: the top bar, home and settings stay in step.
function renderPill() {
  const job = ui.job, pill = $("job-pill"), running = jobRunning();
  const ended = job && job.status !== "running" && !ui.jobAcknowledged;
  pill.hidden = ["build", "setup", "home"].includes(ui.route) || !(running || ended) || job.kind === "setup";  // Home says it itself
  if (pill.hidden) return;
  pill.classList.toggle("ready", !running);
  pill.href = running || job.status === "failed" ? "#/build" : "#/bots";
  $("job-pill-text").innerHTML = running
    ? `<span class="long">${esc(job.stage === "STARTING" ? "STARTING" : job.stage)} · </span>${job.eta == null ? "WORKING" : about(job.eta)}`
    : job.status === "failed" ? "SOMETHING STOPPED" : job.result && job.result.built ? "YOUR TWIN IS READY" : "UP TO DATE";
}
function renderSetup() {
  const s = (home && home.setup) || { ready: true, missing: [], problem: null };
  const job = ui.job && ui.job.kind === "setup" ? ui.job : null;
  const running = !!job && job.status === "running", failed = !!job && job.status === "failed";
  $("setup-head").textContent = s.problem ? "This system needs one more thing."
    : running ? "Getting ready." : "One quick download.";
  $("setup-sub").textContent = s.problem
    || (running ? "Stay here or come back later. It keeps going while the app is open."
      : "The first time, the app fetches the model that plays the way people do, and a move checker (Stockfish): about 120 MB, each checked against a fixed fingerprint and kept only on this machine.");
  const pct = running && job.fraction != null ? Math.round(job.fraction * 100) : 0;
  $("setup-bar").hidden = !running;
  $("setup-fill").style.width = pct + "%";
  $("setup-detail").textContent = running ? (job.fragments[job.fragments.length - 1] || "") : "";
  $("setup-error").textContent = failed ? job.error : "";
  $("setup-go").hidden = running || !!s.problem;
  $("setup-go").textContent = failed ? "Try again" : "Download";
}
$("setup-go").addEventListener("click", async () => {
  const r = await request("/api/setup", {});
  if (r.ok) { ui.job = r.data.job; pollJob(); }
  else $("setup-error").textContent = r.data.error;
  renderSetup();
});
async function pollJob() {
  clearTimeout(ui.jobTimer);
  const r = await request("/api/job");
  const job = r.ok ? r.data.job : null;
  const wasRunning = jobRunning();
  ui.job = job;
  if (!job) { renderPill(); if (ui.route === "build") go(""); return; }
  if (ui.route === "build") { renderJob(job); if (job.status !== "running") ui.jobAcknowledged = true; }
  if (ui.route === "setup") renderSetup();
  if (ui.route === "settings") renderSettingsJob();
  if (ui.route === "home") renderHome();
  renderPill();
  if (job.status === "running") ui.jobTimer = setTimeout(pollJob, ui.route === "build" || ui.route === "setup" ? 800 : 2500);
  else if (wasRunning) {
    reflection = null; await loadHome();
    if (ui.route === "setup" && home && home.setup.ready) go("");
    if (ui.route === "settings") ENTER.settings();
    if (ui.route === "home") renderHome();
  }
}
for (const a of document.querySelectorAll("[data-nav], .brand")) a.addEventListener("click", () => { if (!jobRunning()) ui.jobAcknowledged = true; });
/* keys, sound */
/* ------------------------------------------------------------ keys, sound */
function toggleHelp(force) { $("shortcuts").hidden = force === undefined ? !$("shortcuts").hidden : !force; }
document.addEventListener("keydown", e => {
  const typing = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA");
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (ui.route === "game" && e.key === "/") { e.preventDefault(); $("cmd").focus(); }
  else if (ui.route === "game" && (e.key === "f" || e.key === "F")) { ui.flipped = !ui.flipped; renderBoard(); }
  else if ((e.key === "n" || e.key === "N") && home && home.has_twin) { e.preventDefault(); go("meet"); }
  else if (ui.route === "game" && e.key === "ArrowLeft") { e.preventDefault(); stepBack(-1); }
  else if (ui.route === "game" && e.key === "ArrowRight") { e.preventDefault(); stepBack(1); }
  else if (ui.route === "review" && ui.reviewMode === "replay" && e.key === "ArrowLeft") stepReplay(ui.replayPly - 1);
  else if (ui.route === "review" && ui.reviewMode === "replay" && e.key === "ArrowRight") stepReplay(ui.replayPly + 1);
  else if (ui.route === "review" && ui.reviewMode === "difference" && e.key === "ArrowLeft") $("diff-prev").click();
  else if (ui.route === "review" && ui.reviewMode === "difference" && e.key === "ArrowRight") $("diff-next").click();
  else if (ui.route === "wrapped" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) wrapStep(e.key === "ArrowRight" ? 1 : -1);
  else if (e.key === "?") toggleHelp();
  else if (e.key === "Escape") { ui.selected = null; ui.promo = null; toggleHelp(false); if (state && state.game) { renderBoard(); renderPromo(); } }
});

let audio = null;
// A short filtered noise burst: a wooden tap, lower for captures. Synthesized, no assets.
function tick(capture) {
  if (!ui.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, len = Math.floor(audio.sampleRate * 0.05);
    const buf = audio.createBuffer(1, len, audio.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = audio.createBufferSource(), bp = audio.createBiquadFilter(), g = audio.createGain();
    bp.type = "bandpass"; bp.frequency.value = capture ? 900 : 1700; bp.Q.value = 1.4;
    g.gain.value = capture ? 0.9 : 0.6;
    src.buffer = buf; src.connect(bp).connect(g).connect(audio.destination); src.start(t);
  } catch (e) { /* audio unavailable: silent */ }
}

(async () => {
  await Promise.all([loadHome(), loadProgress(), loadFaces()]);
  if (home && home.job) { ui.job = home.job; ui.jobAcknowledged = home.job.status !== "running"; pollJob(); }
  const r = parseRoute();
  show(r.name, r.param);
  if (AppLinks) { const l = await AppLinks.getLaunchUrl().catch(() => null); if (l && l.url) openLink(l.url); }
  checkShared();
})();

window.__pco = { clickSquare, paceFor, statusText, playMove, opponentTurn, api, ui, go, show, lessonClick,
  reflectionCopy, differenceCopy, afterMove, parseBoard, meet, renderJob, timeLeft, about, estimateLine,
  renderPill, pollJob, applyAppearance, chooseTheme,
  get lesson() { return lesson; }, get progress() { return progress; },
  get state() { return state; }, get home() { return home; }, get reflection() { return reflection; },
  set reflection(r) { reflection = r; } };
