// You vs. You on the phone: play a Twin exported by the desktop app, fully offline.
// The Twin itself is web/spike/twin.js, measured equal to the desktop Twin (EXPERIMENTS E11.3).
import * as ort from "./vendor/ort.wasm.min.mjs";
import { Chess } from "./vendor/chess.js";
import { Twin, UciEngine } from "./twin.js";
import { ENGINE_ID, MODEL_ID, TWIN_FORMAT, validateTwin } from "./twinfile.js";

const MAX_TWIN_BYTES = 64 * 1024 * 1024;
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ storage
// The Twin and the game in progress live in IndexedDB, the game saved after every move.
// Not localStorage: Android WebView batches its writes, and a killed app lost the last
// moves (measured on the Pixel 9a).
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("you-vs-you", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("kv");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    };
  });
}
const loadTwin = () => idb("readonly", (s) => s.get("twin"));
const saveTwin = (t) => idb("readwrite", (s) => s.put(t, "twin"));
const dropTwin = () => idb("readwrite", (s) => s.delete("twin"));
let savedGame = null; // mirror of the stored game, so the screens can read it at once
const loadGame = () => savedGame;
const saveGame = (g) => {
  savedGame = structuredClone(g);
  return idb("readwrite", (s) => s.put(savedGame, "game"));
};
const dropGame = () => {
  savedGame = null;
  return idb("readwrite", (s) => s.delete("game"));
};

// ------------------------------------------------------------------ the Twin file
// Not the player: the prior alone at one rating (zero weights, no book), clearly labeled.
const SAMPLE = {
  format: TWIN_FORMAT, sample: true, player: "Sample player", elo: 1500, elo_offset: 0,
  prior_model: MODEL_ID, engine_id: ENGINE_ID, feature_groups: [], weights: Array(23).fill(0),
  analysis_config: { k_max: 5, mass: 0.95, nodes: 10000, best_nodes: 5000 },
  book_alpha: 32, book: {}, play_temperature: 1, games: {}, last_game: null,
};
const twinKey = (t) => (t.sample ? "sample" : `${t.player}@${t.created_at}`);
const twinFor = (key) => (key === "sample" ? SAMPLE : twin && twinKey(twin) === key ? twin : null);

// ------------------------------------------------------------------ model and engine
const started = performance.now();
const ready = (async () => {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL("./vendor/", location.href).href;
  const worker = new Worker("vendor/stockfish-19-single.js");
  const engine = new UciEngine((cmd) => worker.postMessage(cmd));
  worker.onmessage = (e) => engine.feed(String(e.data));
  const [session] = await Promise.all([
    fetch("maia3-5m.onnx").then((r) => r.arrayBuffer()).then((b) => ort.InferenceSession.create(b)),
    engine.start(),
  ]);
  const runPrior = async (tokens, selfElo, oppoElo) => {
    const out = await session.run({
      tokens: new ort.Tensor("float32", tokens, [1, 64, tokens.length / 64]),
      self_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(selfElo)]), [1]),
      oppo_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(oppoElo)]), [1]),
    });
    return out.logits.data;
  };
  return { engine, runPrior };
})();
ready.then(
  () => {
    const s = ((performance.now() - started) / 1000).toFixed(1);
    $("readiness").textContent = `READY · ${s} S`;
    console.log(`pco-ready ${s}s`); // CI waits for this line (.github/workflows/mobile.yml)
  },
  (e) => ($("readiness").textContent = `COULD NOT START · ${e.message || e}`),
);

// ------------------------------------------------------------------ home
let twin = null; // the stored Twin file
let game = null; // { key, color, moves: [uci], over }

function showError(id, text) {
  $(id).textContent = text || "";
  $(id).hidden = !text;
}

function renderHome() {
  $("home").hidden = false;
  $("game").hidden = true;
  const real = twin && !twin.sample;
  $("twin-facts").hidden = !real;
  if (real) {
    const n = Object.values(twin.games || {}).reduce((a, b) => a + b, 0);
    $("twin-name").textContent = `${twin.player} · RATING ${twin.elo}`;
    $("twin-detail").textContent = `${n} GAMES · UP TO ${(twin.last_game || "?").slice(0, 10)}`;
  }
  $("home-lede").textContent = real
    ? "Your Twin is here, on this phone."
    : "Play the version of you that your games describe.";
  $("play-row").hidden = !real;
  $("forget").hidden = !real;
  $("how").hidden = !!real;
  $("open-text").textContent = real ? "Open another Twin file" : "Open your Twin file";
  const saved = loadGame();
  const resumable = saved && !saved.over && saved.moves.length && twinFor(saved.key);
  $("resume").hidden = !resumable;
  if (resumable) $("resume").textContent = `Resume your game · move ${Math.ceil((saved.moves.length + 1) / 2)}`;
}

$("open").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  showError("home-error", "");
  if (file.size > MAX_TWIN_BYTES) return showError("home-error", "This file is too large to be a Twin.");
  let t;
  try {
    t = JSON.parse(await file.text());
  } catch {
    return showError("home-error", "This is not a Twin file.");
  }
  const problem = validateTwin(t);
  if (problem) return showError("home-error", problem);
  delete t.sample;
  await saveTwin(t);
  twin = t;
  renderHome();
});

$("forget").addEventListener("click", async () => {
  if (!confirm("Forget this Twin on this phone? Your computer keeps its own copy.")) return;
  await dropTwin();
  await dropGame();
  twin = null;
  renderHome();
});

$("sample").addEventListener("click", () => startGame(SAMPLE, Math.random() < 0.5 ? "w" : "b"));
$("play-white").addEventListener("click", () => startGame(twin, "w"));
$("play-black").addEventListener("click", () => startGame(twin, "b"));
$("resume").addEventListener("click", () => {
  const saved = loadGame();
  openGame(twinFor(saved.key), saved);
});
$("back").addEventListener("click", renderHome);

// ------------------------------------------------------------------ game
let chess = null;
let player = null; // Twin instance for the current game
let selected = null;
let pendingPromotion = null;
let lastBy = null; // "you" | "twin"
let lastTwinSan = null; // announced in the status line, so a screen reader hears the reply
let gameToken = 0; // a reply for an abandoned game is dropped

function startGame(t, color) {
  openGame(t, { key: twinKey(t), color, moves: [], over: null });
}

async function openGame(t, g) {
  chess = new Chess();
  try {
    for (const u of g.moves) chess.move(toMove(u));
  } catch {
    dropGame(); // a saved game that no longer replays: start fresh
    chess = new Chess();
    g = { ...g, moves: [], over: null };
  }
  game = g;
  lastBy = g.moves.length ? (chess.turn() === g.color ? "twin" : "you") : null;
  selected = pendingPromotion = lastTwinSan = null;
  gameToken++;
  $("home").hidden = true;
  $("game").hidden = false;
  $("opponent").textContent = t.sample
    ? "SAMPLE PLAYER · 1500 · NOT YOU"
    : `${t.player}'S TWIN · ${t.elo}`;
  showError("game-error", "");
  $("retry").hidden = true;
  render();
  const { engine, runPrior } = await ready;
  player = new Twin(t, runPrior, engine, Chess);
  if (!game.over && chess.turn() !== game.color) twinMove();
}

const toMove = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const uciOf = (m) => m.from + m.to + (m.promotion || "");

function persist() {
  game.moves = chess.history({ verbose: true }).map(uciOf);
  saveGame(game);
}

function finish() {
  if (!chess.isGameOver()) return false;
  const youWin = chess.isCheckmate() && chess.turn() !== game.color;
  game.over = chess.isCheckmate() ? (youWin ? "won" : "lost") : "draw";
  return true;
}

function statusText() {
  if (game.over === "won") return "Checkmate. You won.";
  const them = game.key === "sample" ? "The sample player" : "Your Twin";
  if (game.over === "lost") return `Checkmate. ${them} won.`;
  if (game.over === "draw") return "A draw.";
  if (game.over === "resigned") return "You resigned.";
  if (chess.turn() !== game.color) return `${them} is thinking.`;
  const reply = lastBy === "twin" && lastTwinSan ? `${them} played ${lastTwinSan}. ` : "";
  return reply + (chess.inCheck() ? "Check. Your move." : "Your move.");
}

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
function render() {
  const board = $("board");
  const flip = game.color === "b";
  const hist = chess.history({ verbose: true });
  const last = hist[hist.length - 1];
  const targets = selected ? chess.moves({ square: selected, verbose: true }) : [];
  const kingInCheck = chess.inCheck()
    ? chess.board().flat().find((c) => c && c.type === "k" && c.color === chess.turn())?.square
    : null;
  board.replaceChildren();
  for (let i = 0; i < 64; i++) {
    const row = flip ? 7 - Math.floor(i / 8) : Math.floor(i / 8);
    const col = flip ? 7 - (i % 8) : i % 8;
    const square = "abcdefgh"[col] + (8 - row);
    const piece = chess.get(square);
    const el = document.createElement("button");
    el.className = "sq" + ((row + col) % 2 ? " d" : "");
    el.dataset.square = square;
    const t = targets.find((m) => m.to === square);
    if (last && (last.from === square || last.to === square)) el.classList.add(lastBy === "twin" ? "twin" : "you");
    if (selected === square) el.classList.add("sel");
    if (t) el.classList.add(t.captured ? "ring" : "dot");
    if (kingInCheck === square) el.classList.add("check");
    el.setAttribute(
      "aria-label",
      `${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${NAMES[piece.type]}` : ""}${t ? ", move here" : ""}`,
    );
    if (piece) el.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 45 45"><use href="#p-${piece.color}${piece.type.toUpperCase()}"/></svg>`);
    if (row === 7) el.insertAdjacentHTML("beforeend", `<span class="coord f">${square[0]}</span>`);
    if (col === 0) el.insertAdjacentHTML("beforeend", `<span class="coord r">${square[1]}</span>`);
    board.append(el);
  }
  $("status").textContent = statusText();
  const san = chess.history();
  $("moves").textContent = san.map((m, i) => (i % 2 ? m : `${i / 2 + 1}.${m}`)).join(" ");
  $("resign").hidden = !!game.over;
  $("again").hidden = !game.over;
  $("promo").hidden = !pendingPromotion;
}

$("board").addEventListener("click", (e) => {
  const square = e.target.closest(".sq")?.dataset.square;
  if (!square || game.over || chess.turn() !== game.color || pendingPromotion) return;
  const piece = chess.get(square);
  if (selected) {
    const moves = chess.moves({ square: selected, verbose: true }).filter((m) => m.to === square);
    if (moves.length) {
      if (moves.length > 1) return askPromotion(moves[0]); // one move per promotion piece
      return play(uciOf(moves[0]));
    }
  }
  selected = piece && piece.color === game.color && selected !== square ? square : null;
  render();
});

function askPromotion(m) {
  pendingPromotion = m;
  const promo = $("promo");
  promo.replaceChildren();
  for (const p of ["q", "n", "r", "b"]) {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Promote to ${NAMES[p]}`);
    b.innerHTML = `<svg viewBox="0 0 45 45"><use href="#p-${game.color}${p.toUpperCase()}"/></svg>`;
    b.onclick = () => {
      pendingPromotion = null;
      play(m.from + m.to + p);
    };
    promo.append(b);
  }
  render();
  promo.querySelector("button").focus();
}

function play(uci) {
  chess.move(toMove(uci));
  selected = null;
  lastBy = "you";
  finish();
  persist();
  render();
  if (!game.over) twinMove();
}

async function twinMove() {
  const token = gameToken;
  showError("game-error", "");
  $("retry").hidden = true;
  try {
    const r = await player.analyze(chess);
    if (token !== gameToken) return;
    lastTwinSan = chess.move(toMove(player.sample(r.final))).san;
    lastBy = "twin";
    finish();
    persist();
    render();
  } catch (e) {
    if (token !== gameToken) return;
    showError("game-error", "No answer came for this position.");
    $("retry").hidden = false;
    console.error(e);
  }
}

$("retry").addEventListener("click", twinMove);
$("resign").addEventListener("click", () => {
  if (!confirm("Resign this game?")) return;
  game.over = "resigned";
  gameToken++;
  persist();
  render();
});
$("again").addEventListener("click", () => startGame(twinFor(game.key), game.color === "w" ? "b" : "w"));

// ------------------------------------------------------------------ boot
twin = (await loadTwin().catch(() => null)) || null;
savedGame = (await idb("readonly", (s) => s.get("game")).catch(() => null)) || null;
renderHome();
