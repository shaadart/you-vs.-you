// The phone's answer to the app's requests (api.js): the same JSON the desktop server
// sends, computed here. Bots play with the measured browser Twin (twin.js, equal to the
// desktop Twin, EXPERIMENTS E11.3); the Twin you imported, the game in progress and your
// lesson progress live in IndexedDB (localStorage loses a killed app's last writes on
// Android WebView, measured on the Pixel 9a). Only loaded on the phone.
import { Chess } from "./vendor/chess.js";
import { Twin, UciEngine } from "./twin.js";
import { TEMPO_LABELS, validateTwin } from "./twinfile.js";
import { LEGENDS, legend } from "./legends.js";
import { portraitPhoto } from "./face.js";
import * as Cloud from "./cloud.js";

const MAX_TWIN_BYTES = 64 * 1024 * 1024;

/* ------------------------------------------------------------------ storage */
let dbPromise = null;
function openDb() {
  return (dbPromise ||= new Promise((resolve, reject) => {
    const open = indexedDB.open("you-vs-you", 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains("kv")) open.result.createObjectStore("kv");
    };
    open.onerror = () => { dbPromise = null; reject(open.error); };
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => { db.close(); dbPromise = null; };
      db.onclose = () => { dbPromise = null; };
      resolve(db);
    };
  }));
}
async function idb(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", mode);
    const req = fn(tx.objectStore("kv"));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("storage transaction aborted"));
  });
}
const kv = {
  get: (k) => idb("readonly", (s) => s.get(k)),
  put: (k, v) => idb("readwrite", (s) => s.put(v, k)),
  del: (k) => idb("readwrite", (s) => s.delete(k)),
};
const own = (obj, k) => (obj && Object.hasOwn(obj, k) ? obj[k] : undefined);

/* ------------------------------------------------------------------ model and engine, on first use */
let readyPromise = null;
const started = performance.now();
function ready() {
  return (readyPromise ||= (async () => {
    const ort = await import("./vendor/ort.wasm.min.mjs");
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = new URL("./vendor/", location.href).href;
    const worker = new Worker("vendor/stockfish-19-single.js");
    const engine = new UciEngine((cmd) => worker.postMessage(cmd));
    worker.onmessage = (e) => engine.feed(String(e.data));
    worker.onerror = (e) => engine.fail(new Error(e.message || "chess engine worker failed"));
    const [session] = await Promise.all([
      fetch("maia3-5m.onnx").then((r) => {
        if (!r.ok) throw new Error(`model load failed (${r.status})`);
        return r.arrayBuffer();
      }).then((b) => ort.InferenceSession.create(b)),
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
    console.log(`pco-ready ${((performance.now() - started) / 1000).toFixed(1)}s`);  // CI waits for this line (.github/workflows/mobile.yml)
    return { engine, runPrior };
  })().catch((e) => { readyPromise = null; throw e; }));
}

/* ------------------------------------------------------------------ the paired computer */
// Plain HTTP on the LAN only (RFC1918 private IPv4), through the native HTTP layer (a WebView
// fetch from the app's https origin to http://192.168… is blocked as mixed content).
function parseLanAddress(raw) {
  const cleaned = String(raw || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  const m = cleaned.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::(\d{1,5}))?$/);
  if (!m) throw new Error("Type the local Wi-Fi IP address shown on the computer (e.g. 192.168.1.5:8766).");
  const octets = m.slice(1, 5).map(Number);
  if (octets.some((o) => o < 0 || o > 255)) throw new Error("That is not a valid local network address.");
  const [a, b] = octets;
  const isPrivate = a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  if (!isPrivate) throw new Error("Pairing only connects to a computer on your local Wi-Fi network.");
  const port = m[5] ? Number(m[5]) : 8766;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("That port number is not valid.");
  return `${octets.join(".")}:${port}`;
}
async function remote(method, path, body, pairOverride = null) {
  const pairInfo = pairOverride || (await kv.get("pair"));
  if (!pairInfo || !pairInfo.address) throw new Error("pair with your computer first");
  const url = `http://${pairInfo.address}${path}`;
  const headers = { "Content-Type": "application/json", ...(pairInfo.token ? { Authorization: `Bearer ${pairInfo.token}` } : {}) };
  let status, data;
  try {
    const native = globalThis.Capacitor && globalThis.Capacitor.Plugins && globalThis.Capacitor.Plugins.CapacitorHttp;
    if (native) {
      const r = await native.request({ url, method, headers, data: body, connectTimeout: 8000, readTimeout: 20000 });
      status = r.status; data = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
    } else {
      const r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      status = r.status; data = await r.json();
    }
  } catch (e) {
    throw new Error("The computer did not answer. Same Wi-Fi? Is pairing still open there?");
  }
  if (status === 401) throw new Error("The computer forgot this phone. Pair again.");
  if (status >= 400) throw new Error((data && data.error) || "The computer said no.");
  return data;
}
async function pair(b) {
  const withPort = parseLanAddress(b.address);
  const r = await remote("POST", "/pair", { code: String(b.code || "") }, { address: withPort, token: null });
  if (!r || typeof r.token !== "string" || !r.token) {
    throw new Error("The computer did not return a valid pairing token.");
  }
  await kv.put("pair", { address: withPort, token: r.token });
  return { paired: true, address: withPort };
}
async function take(name, kind) {
  const t = await remote("GET", `/pair/bot/${encodeURIComponent(name)}`);
  const problem = validateTwin(t);
  if (problem) throw new Error(problem);
  if (kind === "you") await kv.put("twin", t);
  else await kv.put("others", { ...((await kv.get("others")) || {}), [name]: t });
  return { taken: name };
}

/* ------------------------------------------------------------------ bots */
const legendTwins = {};
async function botProfile(id) {
  if (id.startsWith("bot:")) {
    const slug = id.slice(4);
    if (!legend(slug)) throw new Error("there is no such legend");
    return (legendTwins[slug] ||= await fetch(`legends/${slug}.twin.json`).then((r) => {
      if (!r.ok) throw new Error("this legend is not on this phone");
      return r.json();
    }));
  }
  if (id.startsWith("shared:")) {
    const s = own(await kv.get("shared"), id.slice(7));
    if (!s) throw new Error("you no longer follow that bot");
    sharedNames[id] = s.name;
    return s.twin;
  }
  if (id.startsWith("player:")) {
    const t = own(await kv.get("others"), id.slice(7));
    if (!t) throw new Error("that bot is not on this phone");
    return t;
  }
  const t = await kv.get("twin");
  if (!t) throw new Error("there is no Twin on this phone yet");
  return t;
}
const sharedNames = {};  // "shared:<id>" -> the name it was shared under
const gamesOf = (t) => Object.values(t.games || {}).reduce((a, b) => a + b, 0);
function viewOf(id, t) {
  const l = id.startsWith("bot:") ? legend(id.slice(4)) : null;
  if (id.startsWith("shared:")) {
    const name = sharedNames[id] || t.player;
    return { id, kind: "player", label: name, rating: t.elo, games: gamesOf(t), basis: `${name.toUpperCase()}'S BOT`, signature: null };
  }
  if (id.startsWith("player:")) return { id, kind: "player", label: id.slice(7), rating: t.elo, games: gamesOf(t), basis: `${id.slice(7).toUpperCase()}'S BOT`, signature: null };
  return l
    ? { id, kind: "legend", label: l.short, rating: t.elo, games: gamesOf(t), basis: `${l.short.toUpperCase()}'S BOT`, signature: null }
    : { id: "current", kind: "current", label: "Current You", rating: t.elo, games: gamesOf(t), basis: "YOUR GAMES UP TO " + String(t.last_game || "").slice(0, 10), signature: null };
}
function versionsOf(t) {
  return [
    viewOf("current", t),
    ...Object.entries(TEMPO_LABELS).filter(([id]) => Object.hasOwn(t.tempo_ratings || {}, id))
      .map(([id, tempo]) => ({
        id, kind: "tempo", label: tempo + " You", rating: t.tempo_ratings[id],
        games: gamesOf(t), basis: "LATEST GAME · " + tempo.toUpperCase(), signature: null,
      })),
  ];
}

/* ------------------------------------------------------------------ the game */
// g: { id, color: "white"|"black", moves: [uci], over: null|{result, reason}, started, elapsed,
//      decisions: [{ply, human, twin, p_human, p_twin, fen, human_san, twin_san}] }
let g = null, chess = null, player = null, lastChoice = null, error = null;
const uciOf = (m) => m.from + m.to + (m.promotion || "");
const toMove = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const numbered = (c, san) => { const k = c.moveNumber(); return c.turn() === "w" ? `${k}.${san}` : `${k}...${san}`; };

function replay(moves) {
  const c = new Chess();
  for (const u of moves) c.move(toMove(u));
  return c;
}
function overOf(c) {
  if (!c.isGameOver()) return null;
  if (c.isCheckmate()) return { result: c.turn() === "w" ? "0-1" : "1-0", reason: "checkmate" };
  if (c.isStalemate()) return { result: "1/2-1/2", reason: "stalemate" };
  if (c.isInsufficientMaterial()) return { result: "1/2-1/2", reason: "insufficient_material" };
  if (c.isThreefoldRepetition()) return { result: "1/2-1/2", reason: "threefold_repetition" };
  return { result: "1/2-1/2", reason: "fifty_moves" };
}
const save = () => kv.put("game", g);
async function loadGame() {
  if (g) return g;
  const saved = await kv.get("game");
  if (!saved) return null;
  if (!saved.view || !["white", "black"].includes(saved.color)) { await kv.del("game"); return null; }  // the old phone page's format
  // against a bot that is no longer on this phone: nothing left to play
  if (saved.id.startsWith("shared:") && !own(await kv.get("shared"), saved.id.slice(7))) { await kv.del("game"); return null; }
  if (saved.id.startsWith("player:") && !own(await kv.get("others"), saved.id.slice(7))) { await kv.del("game"); return null; }
  if (!/^(bot|player|shared):/.test(saved.id) && !(await kv.get("twin"))) { await kv.del("game"); return null; }
  try { chess = replay(saved.moves); g = saved; } catch { await kv.del("game"); }
  return g;
}
async function bind() {  // the Twin of the current game, once the engine is up
  if (player && player.gid === g.started) return player;
  const [{ engine, runPrior }, t] = await Promise.all([ready(), botProfile(g.id)]);
  player = new Twin({ ...t, elo: g.view.rating }, runPrior, engine, Chess);
  player.gid = g.started;
  player.profileView = g.view;
  return player;
}
function state() {
  if (!g) return { game: null };
  const hist = chess.history({ verbose: true }), human = g.color[0];
  const positions = [new Chess().fen(), ...hist.map((m) => m.after)];
  const over = g.over;
  return {
    game: true,
    fen: chess.fen(),
    turn: chess.turn() === "w" ? "white" : "black",
    human_color: g.color,
    check: chess.inCheck(),
    over,
    human_to_move: !over && chess.turn() === human,
    opponent_to_move: !over && chess.turn() !== human,
    legal_moves: over ? [] : chess.moves({ verbose: true }).map(uciOf),
    legal: over ? [] : chess.moves({ verbose: true }).map((m) => ({ uci: uciOf(m), san: m.san })),
    moves: hist.map(uciOf),
    san_moves: hist.map((m) => m.san),
    positions,
    last_move: hist.length ? uciOf(hist[hist.length - 1]) : null,
    last_choice: lastChoice,
    elapsed: (g.elapsed || 0) + (over ? 0 : (Date.now() - (g.resumed || Date.now())) / 1000),
    version: g.view,
    error,
    whisper: null,
  };
}
async function newGame(body) {
  const id = !body.bot ? body.version || "current" : /^(player|shared):/.test(String(body.bot)) ? String(body.bot) : `bot:${body.bot}`;
  const t = await botProfile(id);
  const view = body.bot ? viewOf(id, t) : versionsOf(t).find(v => v.id === id);
  if (!view) throw new Error("That version of your Twin is unavailable.");
  g = { id, color: body.color === "black" ? "black" : "white", moves: [], over: null, started: Date.now(), resumed: Date.now(),
    elapsed: 0, decisions: [], view };
  chess = new Chess(); lastChoice = null; error = null; player = null;
  await save();
  return state();
}
function finishGame(over) {
  if (!g || !over) return;
  g.elapsed = (g.elapsed || 0) + (Date.now() - (g.resumed || Date.now())) / 1000;
  g.over = over;
}
async function humanMove(uci) {
  if (!g || g.over || chess.turn() !== g.color[0]) throw new Error("it is not your move");
  const cur = g, fen = chess.fen();
  const before = new Chess(fen);
  const hadChoice = before.moves().length > 1;
  const san = numbered(before, new Chess(fen).move(toMove(uci)).san);
  // the move itself, at once; the Twin's view of the position you faced is for the reflection
  chess.move(toMove(uci));
  cur.moves.push(uci);
  const plyAfter = cur.moves.length;
  const over = overOf(chess);
  if (over) finishGame(over);
  lastChoice = null; error = null;
  await save();
  if (hadChoice) {
    try {
      const p = await bind();
      if (g !== cur || cur.moves.length !== plyAfter) return state();
      const pos = new Chess(); for (const u of cur.moves.slice(0, -1)) pos.move(toMove(u));
      const r = await p.analyze(pos);
      if (g !== cur) return state();
      const top = Object.keys(r.final).reduce((a, b) => (r.final[b] > r.final[a] ? b : a));
      const twinSan = numbered(new Chess(fen), new Chess(fen).move(toMove(top)).san);
      cur.decisions.push({ ply: plyAfter - 1, fen, human: uci, twin: top, human_san: san, twin_san: twinSan,
        p_human: Math.exp(r.final[uci] ?? -30), p_twin: Math.exp(r.final[top]) });
      await save();
    } catch { /* no reflection for this move; the game goes on */ }
  }
  return state();
}
async function opponentMove() {
  if (!g || g.over || chess.turn() === g.color[0]) return state();
  const cur = g, ply = cur.moves.length;
  try {
    const p = await bind();
    if (g !== cur || cur.over || cur.moves.length !== ply) return state();
    const r = await p.analyze(new Chess(chess.fen()));
    if (g !== cur || cur.over || cur.moves.length !== ply) return state();
    const uci = p.sample(r.final);
    chess.move(toMove(uci));
    cur.moves.push(uci);
    const over = overOf(chess);
    if (over) finishGame(over);
    lastChoice = { uci, probability: Math.exp(r.final[uci]) };
    error = null;
    await save();
  } catch (e) {
    if (g !== cur || cur.over) return state();
    console.error(e);
    error = "No answer came for this position.";
  }
  return state();
}
function reflection() {
  if (!g || !g.over) throw new Error("the game is not over");
  const won = g.over.reason !== "resignation" && g.over.result !== "1/2-1/2" && (g.over.result === "1-0") === (g.color === "white");
  const outcome = g.over.reason === "resignation" ? "resigned" : g.over.result === "1/2-1/2" ? "draw" : won ? "won" : "lost";
  const ds = g.decisions, same = ds.filter((d) => d.human === d.twin).length;
  const c = replay(g.moves), hist = c.history({ verbose: true });
  return {
    outcome, decisions: ds.length, differed: ds.length - same, match: ds.length ? same / ds.length : null,
    usual_match: null, lowest_eval: null, highest_eval: null,
    divergences: ds.filter((d) => d.human !== d.twin).sort((a, b) => (b.p_twin - b.p_human) - (a.p_twin - a.p_human))
      .map((d) => ({ ...d, position: positionId(d.fen), verdict: null,
        kind_twin: [], kind_twin_count: null, here_human: 0, here_twin: 0, here_total: 0 })),
    moves: g.moves, positions: [new Chess().fen(), ...hist.map((m) => m.after)], san: hist.map((m) => m.san),
    human_color: g.color, version: g.view,
  };
}

// A short stable number for a position (the desktop shows a 6-digit id too).
const positionId = (fen) => {
  let h = 2166136261;
  for (const ch of fen.split(" ").slice(0, 4).join(" ")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return String((h >>> 0) % 1000000).padStart(6, "0");
};

/* ------------------------------------------------------------------ the requests */
const ok = (data) => ({ ok: true, data });
const fail = (error) => ({ ok: false, data: { error, state: g ? state() : { game: null } } });

// The commonest first move as White in a bot's book, as the desktop's TwinService._signature.
const START_KEY = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
function signatureOf(t) {
  const b = t && t.book && own(t.book, START_KEY);
  if (!b || typeof b !== "object" || Array.isArray(b) || !Object.keys(b).length) return null;
  const [uci, c] = Object.entries(b).reduce((a, x) => (x[1] > a[1] ? x : a));
  const total = Object.values(b).reduce((s, x) => s + x, 0);
  if (!total) return null;
  try {
    const m = new Chess().move(toMove(uci));
    return { move: "1." + m.san, uci, share: c / total };
  } catch { return null; }
}

// Your answers to 1.e4 and 1.d4 as Black and your rating at each speed (the desktop's
// TwinService.style), for the profile.
function styleOf(t) {
  if (!t) return null;
  const replies = [];
  for (const first of ["e2e4", "d2d4"]) {
    try {
      const c = new Chess();
      const opening = c.move(toMove(first)).san;
      const counts = t.book && own(t.book, c.fen().split(" ").slice(0, 3).join(" ") + " -");
      if (!counts || typeof counts !== "object" || Array.isArray(counts) || !Object.keys(counts).length) continue;
      const [uci, n] = Object.entries(counts).reduce((a, x) => (x[1] > a[1] ? x : a));
      const total = Object.values(counts).reduce((s, x) => s + x, 0);
      if (!total) continue;
      replies.push({ after: "1." + opening, move: "1..." + c.move(toMove(uci)).san, share: n / total });
    } catch { /* skip malformed book entry */ }
  }
  const speeds = {};
  for (const [k, r] of Object.entries(t.tempo_ratings || {})) speeds[k.slice(6)] = r;
  return { replies, speeds };
}

// Offline fallback when an already-imported Twin predates exported traits: compute the
// opening, speed-gap and volume traits directly from the book and ratings on this phone.
const DEFENCES_E4 = {
  c5: "Sicilian at heart", e5: "Classical answer", e6: "French soul", c6: "Caro-Kann rock",
  g6: "Fianchetto soul", d6: "Pirc and patience", d5: "Scandinavian", Nf6: "Alekhine's knight",
};
const DEFENCES_D4 = {
  d5: "Classical against d4", Nf6: "Indian fighter", g6: "Modern against d4",
  f5: "Dutch daring", c5: "Benoni spark", e6: "Patient against d4",
};
function traitsOf(t) {
  if (!t) return [];
  if (Array.isArray(t.traits) && t.traits.length) return t.traits;
  const out = [];
  const first = (t.book && own(t.book, START_KEY)) || {};
  const total = Object.values(first).reduce((s, x) => s + x, 0);
  if (total >= 20) {
    try {
      const [uci, n] = Object.entries(first).reduce((a, x) => (x[1] > a[1] ? x : a));
      const san = new Chess().move(toMove(uci)).san;
      if (n / total >= 0.6) out.push({ id: "loyal", title: `1.${san} loyalist`, line: `As White you open ${san}, game after game.`, fact: `${Math.round(n / total * 100)}% OF ${total.toLocaleString("en-US")} GAMES AS WHITE` });
      else if (n / total < 0.4) out.push({ id: "shapeshifter", title: "Shapeshifter", line: "Nobody can prepare for your first move.", fact: `${Object.keys(first).length} FIRST MOVES · NONE OVER 40%` });
    } catch { /* ignore invalid move */ }
  }
  const replyOf = (firstUci) => {
    try {
      const c = new Chess(); c.move(toMove(firstUci));
      const counts = t.book && own(t.book, c.fen().split(" ").slice(0, 3).join(" ") + " -");
      if (!counts || typeof counts !== "object" || Array.isArray(counts)) return null;
      const tot = Object.values(counts).reduce((s, x) => s + x, 0);
      if (tot < 20) return null;
      const [uci, n] = Object.entries(counts).reduce((a, x) => (x[1] > a[1] ? x : a));
      return { san: c.move(toMove(uci)).san, n, tot };
    } catch { return null; }
  };
  const e4 = replyOf("e2e4"), d4 = replyOf("d2d4");
  if (e4 && DEFENCES_E4[e4.san] && e4.n / e4.tot >= 0.4) {
    if (e4.san === "g6" && d4 && d4.san === "g6" && d4.n / d4.tot >= 0.4) {
      out.push({ id: "defence:g6", title: "Fianchetto soul", line: "Against 1.e4 and 1.d4 alike, you reach for g6.", fact: `${Math.round(d4.n / d4.tot * 100)}% VS 1.d4 · ${Math.round(e4.n / e4.tot * 100)}% VS 1.e4` });
    } else {
      out.push({ id: `defence:${e4.san}`, title: DEFENCES_E4[e4.san], line: `Against 1.e4 you answer ${e4.san}.`, fact: `${Math.round(e4.n / e4.tot * 100)}% OF ${e4.tot.toLocaleString("en-US")} TIMES` });
    }
  }
  if (d4 && DEFENCES_D4[d4.san] && d4.n / d4.tot >= 0.4 && !(d4.san === "g6" && e4 && e4.san === "g6" && e4.n / e4.tot >= 0.4)) {
    out.push({ id: `d4:${d4.san}`, title: DEFENCES_D4[d4.san], line: `Against 1.d4 you answer ${d4.san}.`, fact: `${Math.round(d4.n / d4.tot * 100)}% OF ${d4.tot.toLocaleString("en-US")} TIMES` });
  }
  const r = t.tempo_ratings || {};
  const fast = r["tempo-bullet"] || r["tempo-blitz"], slow = r["tempo-classical"] || r["tempo-rapid"];
  if (fast && slow && slow - fast >= 200) out.push({ id: "slow", title: "Slow burner", line: "Give you time and you are a different player.", fact: `+${slow - fast} WITH MORE TIME` });
  else if (fast && slow && fast - slow >= 100) out.push({ id: "fast", title: "Fast hands", line: "You are at your best when the clock runs.", fact: `+${fast - slow} AT FAST SPEEDS` });
  const gCount = gamesOf(t);
  if (gCount >= 1000) out.push({ id: "marathon", title: "Marathoner", line: "You never stopped playing.", fact: `${gCount.toLocaleString("en-US")} GAMES` });
  return out;
}

/* ------------------------------------------------------------------ what would you play here? */
// A position from your own book that you have faced often and answered more than one way
// (the desktop's glimpse): your usual move is the answer, and your Twin says what it would play.
const GLIMPSE_SEEN = 8;
const glimpses = {};
let glimpseId = 0;
function glimpsePositions(t) {
  const out = [];
  for (const [key, counts] of Object.entries((t && t.book) || {})) {
    const seen = Object.values(counts).reduce((s, x) => s + x, 0);
    if (seen < GLIMPSE_SEEN || Math.max(...Object.values(counts)) > 0.9 * seen) continue;
    const placement = key.split(" ")[0];
    if (placement === START_KEY.split(" ")[0] || (placement.match(/[a-z]/gi) || []).length < 24) continue;  // the opening, not move 1
    out.push({ fen: key + " 0 1", seen });
  }
  return out;
}
async function glimpse() {
  const t = await kv.get("twin");
  const all = glimpsePositions(t);
  while (all.length) {
    const idx = Math.floor(Math.random() * all.length);
    const { fen, seen } = all.splice(idx, 1)[0];
    try {
      const c = new Chess(fen), id = ++glimpseId;
      glimpses[id] = fen;
      return { id, mode: "yours", fen, orientation: c.turn() === "w" ? "white" : "black", last_move: null, seen,
        legal: c.moves({ verbose: true }).map((m) => ({ uci: uciOf(m), san: m.san })),
        position: String(Math.abs([...fen].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) % 1e6).padStart(6, "0"),
        number: "" };
    } catch { /* skip invalid FEN */ }
  }
  return { mode: "none" };
}
async function glimpseAnswer(b) {
  const fen = glimpses[b.id];
  if (!fen) throw new Error("that position has gone; take another");
  const t = await kv.get("twin");
  if (!t) throw new Error("there is no Twin on this phone yet");
  const c = new Chess(fen);
  const m = c.moves({ verbose: true }).find((x) => uciOf(x) === b.uci);
  if (!m) throw new Error(`illegal move ${b.uci}`);
  const here = own(t.book, fen.split(" ").slice(0, 4).join(" ")) || {};
  const seen = Object.values(here).reduce((s, x) => s + x, 0);
  const usual = Object.keys(here).reduce((a, u) => (a === null || here[u] > here[a] ? u : a), null);
  const san = (u) => new Chess(fen).move(toMove(u)).san;
  const { engine, runPrior } = await ready();
  const lp = (await new Twin(t, runPrior, engine, Chess).analyze(new Chess(fen))).final;
  const top = Object.keys(lp).sort((a, x) => lp[x] - lp[a]).slice(0, 3).map((u) => ({ uci: u, san: san(u), p: Math.exp(lp[u]) }));
  return { mode: "yours", you: { uci: b.uci, san: m.san, count: here[b.uci] || 0, p: Math.exp(lp[b.uci] ?? -Infinity) },
    usual: usual && { uci: usual, san: san(usual), count: here[usual] }, seen, twin: top };
}

async function home() {
  const t = await kv.get("twin");
  const saved = await loadGame();
  const facts = {};
  for (const l of LEGENDS) facts[l.slug] = { rating: l.rating };
  return {
    player: t ? t.player : null, has_twin: !!t, games: t ? gamesOf(t) : 0, rating: t ? t.elo : null,
    built: t ? t.created_at : null, last_game: t ? t.last_game : null, signature: signatureOf(t), style: styleOf(t), traits: traitsOf(t),
    job: null, setup: { ready: true, missing: [], problem: null }, update: null,
    game: saved && !saved.over && saved.moves.length ? { version: saved.view.label, plies: saved.moves.length } : null,
    legends: LEGENDS.map((l) => l.slug), legend_facts: facts,
    shared: Object.values((await kv.get("shared")) || {}).sort((a, b) => b.followed - a.followed).map((x) =>
      ({ id: x.id, name: x.name, rating: x.rating, games: x.games, updated: x.updated, changed: !!x.changed, gone: !!x.gone,
         bio: x.bio || "", styles: x.styles || [], signature: signatureOf(x.twin) })),
    others: Object.entries((await kv.get("others")) || {}).map(([name, o]) =>
      ({ name, rating: o.elo, games: gamesOf(o), meta: `RATING ${o.elo} · ${gamesOf(o).toLocaleString("en-US")} GAMES`, signature: signatureOf(o) })),
  };
}

/* ------------------------------------------------------------------ bots shared with you */
// A followed bot lives on the phone (it plays offline); once a day one request asks the
// cloud for every followed bot's version, and only a changed bot is downloaded again.
const DAY = 24 * 60 * 60 * 1000;
async function follow(id) {
  if (!(await Cloud.configured())) throw new Error("Opening shared bots needs the phone app.");
  const { info, twin } = await Cloud.fetchBot(id);
  const problem = validateTwin(twin);
  if (problem) throw new Error(problem);
  const all = (await kv.get("shared")) || {};
  const existing = own(all, id);
  const first = !existing;
  all[id] = { ...info, twin, followed: (existing && existing.followed) || Date.now(), changed: false, gone: false };
  await kv.put("shared", all);
  if (first) Cloud.countDownload(id).catch(() => {});  // its "played by": once per phone
  return { followed: id, name: info.name };
}
async function checkShared(force) {
  const snapshot = (await kv.get("shared")) || {}, ids = Object.keys(snapshot);
  if (!ids.length || !(await Cloud.configured())) return { checked: false, updated: [] };
  if (!force && Date.now() - ((await kv.get("shared-checked")) || 0) < DAY) return { checked: false, updated: [] };
  const now = await Cloud.versions(ids), updated = [], changes = Object.create(null);
  for (const id of ids) {
    const was = own(snapshot, id), is = own(now, id);
    if (!was) continue;
    if (!is) { changes[id] = { ...was, gone: true }; continue; }  // taken down: keep playing the copy you have
    if (is.version === was.version) {
      if (was.gone) changes[id] = { ...was, gone: false };
      continue;
    }
    try {
      const { info, twin } = await Cloud.fetchBot(id);
      if (validateTwin(twin)) continue;
      changes[id] = { ...was, ...info, twin, gone: false, changed: true };
      updated.push(id);
    } catch { /* offline or mid-update: try again tomorrow */ }
  }
  // Re-read current map so concurrent follow/unfollow during network fetch is never clobbered.
  const latest = (await kv.get("shared")) || {};
  for (const [id, next] of Object.entries(changes)) {
    if (Object.hasOwn(latest, id)) latest[id] = next;
  }
  await kv.put("shared", latest);
  await kv.put("shared-checked", Date.now());
  return { checked: true, updated };
}

const routes = {
  "GET /api/home": home,
  "GET /api/glimpse": glimpse,
  "POST /api/glimpse": glimpseAnswer,
  "POST /api/shared/peek": async (b) => {
    const id = Cloud.botIdOf(b.link);
    if (!id) throw new Error("That isn't a You vs. You link.");
    if (!(await Cloud.configured())) throw new Error("Opening shared bots needs the phone app.");
    const info = await Cloud.botInfo(id);
    return { ...info, following: !!own(await kv.get("shared"), id) };
  },
  "POST /api/shared/follow": async (b) => follow(String(b.id || "")),
  "POST /api/shared/unfollow": async (b) => {
    const all = (await kv.get("shared")) || {}, id = String(b.id || "");
    if (Object.hasOwn(all, id)) delete all[id];
    await kv.put("shared", all);
    if (g && g.id === "shared:" + id) { g = null; await kv.del("game"); }
    return home();
  },
  "POST /api/shared/seen": async (b) => {
    const all = (await kv.get("shared")) || {}, x = own(all, String(b.id || ""));
    if (x && x.changed) { x.changed = false; await kv.put("shared", all); }
    return { ok: true };
  },
  "POST /api/shared/check": async (b) => checkShared(!!b.force),
  // your Twin's file itself, for publishing it (cloud.js); only ever leaves with you signed in
  "GET /api/twinfile": async () => {
    const t = await kv.get("twin");
    if (!t) throw new Error("there is no Twin on this phone yet");
    const { tempo_ratings, ...sharedTwin } = t;
    return sharedTwin;
  },
  "GET /api/state": async () => { await loadGame(); return state(); },
  "GET /api/reflection": async () => { await loadGame(); return reflection(); },
  "GET /api/versions": async () => { const t = await kv.get("twin"); return { versions: t ? versionsOf(t) : [] }; },
  "GET /api/twin": async () => {
    const t = await kv.get("twin");
    if (!t) throw new Error("there is no Twin yet");
    return { games: gamesOf(t), decisions: 0, years: [], versions: versionsOf(t), observations: [],
      built: t.created_at, last_game: t.last_game, built_games: gamesOf(t),
      model: { rating: t.elo, temperature: t.play_temperature, has_covariance: true, decisions: 0, depth: null } };
  },
  "GET /api/archive": async () => ({ years: [] }),
  // Paired, the computer's build is this phone's build: the same job, followed here, and
  // its bot taken home the moment it is ready.
  "GET /api/job": async () => {
    if (!(await kv.get("pair"))) return { job: null };
    const { job } = await remote("GET", "/pair/job");
    if (job && job.status === "done" && job.result && job.result.built && (await kv.get("taken-job")) !== job.id) {
      const who = job.result.someone || job.result.player;
      await take(who, job.result.someone ? "player" : "you");
      await kv.put("taken-job", job.id);
    }
    return { job };
  },
  "GET /api/pair": async () => { const p = await kv.get("pair"); return { paired: !!(p && p.token), address: p ? p.address : null }; },
  "POST /api/practice": async (b) => remote("POST", "/pair/practice", b),
  "POST /api/pair": pair,
  "POST /api/unpair": async () => { await kv.del("pair"); return { paired: false }; },
  "GET /api/pair/bots": async () => remote("GET", "/pair/bots"),
  "POST /api/pair/take": async (b) => take(String(b.name || ""), b.kind === "you" ? "you" : "player"),
  "GET /api/progress": async () => ({ progress: (await kv.get("progress")) || null }),
  "POST /api/progress": async (b) => { await kv.put("progress", b.progress); return { progress: b.progress }; },
  "GET /api/faces": async () => ({ faces: (await kv.get("faces")) || {} }),
  "POST /api/faces": async ({ faces }) => {
    if (!faces || typeof faces !== "object" || Array.isArray(faces) || JSON.stringify(faces).length > 128 * 1024) {
      throw new Error("Couldn't keep these faces.");
    }
    for (const [key, face] of Object.entries(faces)) {
      if (face && Object.hasOwn(face, "photo") && (key !== "you" || !portraitPhoto(face.photo))) {
        throw new Error("Only your small JPEG match photo can be kept.");
      }
    }
    await kv.put("faces", faces);
    return { faces };
  },
  "GET /api/avatar": async () => { throw new Error("Use a photo here. Your Chess.com picture comes in on the computer."); },
  "POST /api/new": newGame,
  "POST /api/move": async (b) => { await loadGame(); return humanMove(String(b.uci || "")); },
  "POST /api/opponent": async () => { await loadGame(); return opponentMove(); },
  "POST /api/resign": async () => {
    await loadGame();
    if (g && !g.over) { finishGame({ result: g.color === "white" ? "0-1" : "1-0", reason: "resignation" }); await save(); }
    return state();
  },
  "POST /api/forget": async (b) => {
    if (b.confirm !== "FORGET") throw new Error("type FORGET to confirm");
    await loadGame();
    await kv.del("twin");
    if (b.what === "everything") {
      for (const k of ["progress", "faces", "others", "shared", "pair", "shared-checked", "taken-job", "game"]) {
        await kv.del(k);
      }
      g = null;
    } else if (g && !/^(bot|player|shared):/.test(g.id)) {
      g = null;
      await kv.del("game");
    }
    return home();
  },
  "POST /api/import": async (b) => {
    if (!(await kv.get("pair"))) throw new Error("On the phone, bots are built on your computer. Pair with it below.");
    if (b.source === "pgn") throw new Error("Open PGN files on the computer.");
    return remote("POST", "/pair/build", { source: b.source, username: b.username, mine: !b.as_player });
  },
  "POST /api/build": async () => { throw new Error("On the phone, bots are built on your computer."); },
};

// A bot file from the computer (desktop: Settings → Your Twin, for the phone).
export async function openTwinFile(file) {
  if (file.size > MAX_TWIN_BYTES) throw new Error("This file is too large to be a Twin.");
  let t;
  try { t = JSON.parse(await file.text()); } catch { throw new Error("This is not a Twin file."); }
  const problem = validateTwin(t);
  if (problem) throw new Error(problem);
  await kv.put("twin", t);
  return t;
}

export function open() {
  ready().catch(() => {});  // warm the model and the engine in the background: the first game starts sooner
  return {
    async request(path, body) {
      const fn = routes[`${body === undefined ? "GET" : "POST"} ${path}`];
      if (!fn) return fail("not on the phone");
      try { return ok(await fn(body || {})); } catch (e) { return fail(e.message || String(e)); }
    },
    openTwinFile,
  };
}
