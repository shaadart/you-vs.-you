// The Twin's live move pipeline, ported from Python for the phase 2 on-device spike.
// Mirrors src/pco/personal/opponent.py PersonalOpponent.analyze step by step:
// Maia-3 prior (priors/maia3.py, maia3_tokens.py) -> prior_candidates -> analyze_engine
// (decisions/analysis.py) -> featurize base columns (personal/features.py) -> residual
// distribution (personal/model.py) -> book_blend (evaluation/predictors.py).
// Scope: profiles with no feature groups (the shipped default).

const HISTORY = 8;
const PIECES = ["p", "n", "b", "r", "q", "k"];
const PIECE_NAMES = ["pawn", "knight", "bishop", "rook", "queen", "king"];
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const CP_CLIP = 1000;
const MATE_CP = 10000;
const FILES = "abcdefgh";

export function allMoves() {
  const sq = (i) => FILES[i % 8] + (Math.floor(i / 8) + 1);
  const out = [];
  for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) out.push(sq(a) + sq(b));
  for (const f of FILES) for (const t of FILES) for (const p of "qrbn") out.push(`${f}7${t}8${p}`);
  return out;
}
const VOCAB = allMoves();
const INDEX = new Map(VOCAB.map((m, i) => [m, i]));

export const mirrorMove = (uci) => {
  const flip = (s) => s[0] + (9 - Number(s[1]));
  return flip(uci.slice(0, 2)) + flip(uci.slice(2, 4)) + uci.slice(4);
};
const uciOf = (m) => m.from + m.to + (m.promotion || "");
const squareIndex = (name) => FILES.indexOf(name[0]) + 8 * (Number(name[1]) - 1);
const rankOf = (name) => Number(name[1]) - 1;

// (64, 12) one-hot planes from the side to move's point of view (board.mirror() for Black).
function tokenizeBoard(chess) {
  const planes = new Float32Array(64 * 12);
  const black = chess.turn() === "b";
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      let sq = squareIndex(cell.square);
      let color = cell.color;
      if (black) {
        sq ^= 56;
        color = color === "w" ? "b" : "w";
      }
      planes[sq * 12 + PIECES.indexOf(cell.type) + (color === "b" ? 6 : 0)] = 1;
    }
  }
  return planes;
}

// (64, 12*HISTORY) oldest first, padded with the earliest (historical_tokens).
export function encode(chess, ChessCtor) {
  const copy = new ChessCtor();
  copy.loadPgn(chess.pgn());
  const boards = [tokenizeBoard(copy)];
  while (boards.length < HISTORY && copy.undo()) boards.push(tokenizeBoard(copy));
  boards.reverse();
  while (boards.length < HISTORY) boards.unshift(boards[0]);
  const out = new Float32Array(64 * 12 * HISTORY);
  for (let s = 0; s < 64; s++)
    for (let h = 0; h < HISTORY; h++)
      out.set(boards[h].subarray(s * 12, s * 12 + 12), s * 12 * HISTORY + h * 12);
  return out;
}

// Python round(x, 6): the stored precision (decisions/cache.py canonical_logprobs).
const canonical = (x) => Number(x.toFixed(6));

// Masked log-softmax over legal moves, mapped back to real UCI (Maia3Prior.predict).
export function priorFromLogits(chess, logits) {
  const black = chess.turn() === "b";
  const legal = chess.moves({ verbose: true }).map(uciOf);
  const vals = legal.map((u) => logits[INDEX.get(black ? mirrorMove(u) : u)]);
  const peak = Math.max(...vals);
  let sum = 0;
  for (const v of vals) sum += Math.exp(v - peak);
  const logZ = peak + Math.log(sum);
  const dist = {};
  legal.forEach((u, i) => (dist[u] = canonical(vals[i] - logZ)));
  return dist;
}

const ranked = (dist) => Object.keys(dist).sort((a, b) => dist[b] - dist[a]);

export function priorCandidates(dist, config) {
  const out = [];
  let mass = 0;
  const n = Object.keys(dist).length;
  for (const u of ranked(dist).slice(0, config.k_max)) {
    out.push(u);
    mass += Math.exp(dist[u]);
    if (mass >= config.mass && out.length >= Math.min(2, n)) break;
  }
  return out;
}

// ---------------------------------------------------------------- engine (UCI)
export function parseInfo(line) {
  const t = line.trim().split(/\s+/);
  if (t[0] !== "info" || !t.includes("pv") || !t.includes("score")) return null;
  const s = t.indexOf("score");
  const kind = t[s + 1];
  const value = Number(t[s + 2]);
  let cp, mate;
  if (kind === "mate") {
    mate = value;
    cp = value > 0 ? MATE_CP - value : -MATE_CP - value;
  } else {
    mate = null;
    cp = value;
  }
  const multipv = t.includes("multipv") ? Number(t[t.indexOf("multipv") + 1]) : 1;
  const depth = t.includes("depth") ? Number(t[t.indexOf("depth") + 1]) : 0;
  return [multipv, { uci: t[t.indexOf("pv") + 1], cp, mate, depth }];
}

// A UCI client over any line transport: send(cmd), and feed(line) for each output line.
// Same protocol as analysis/stockfish.py: Threads 1, Hash 4, ucinewgame per search.
export class UciEngine {
  constructor(send) {
    this.send = send;
    this.waiters = [];
    this.multipv = 1;
    this.name = "stockfish";
    this._queue = Promise.resolve();
  }
  fail(err) {
    const e = err instanceof Error ? err : new Error(String(err || "engine failed"));
    for (const w of [...this.waiters]) w(null, e);
    this.waiters = [];
  }
  feed(line) {
    for (const w of [...this.waiters]) w(line, null);
  }
  until(prefix, onLine) {
    return new Promise((resolve, reject) => {
      const w = (line, err) => {
        if (err) {
          const i = this.waiters.indexOf(w);
          if (i >= 0) this.waiters.splice(i, 1);
          reject(err);
          return;
        }
        if (onLine) onLine(line);
        if (line.startsWith(prefix)) {
          const i = this.waiters.indexOf(w);
          if (i >= 0) this.waiters.splice(i, 1);
          resolve();
        }
      };
      this.waiters.push(w);
    });
  }
  async start() {
    const done = this.until("uciok", (l) => {
      if (l.startsWith("id name ")) this.name = l.slice(8).trim();
    });
    this.send("uci");
    await done;
    this.send("setoption name Threads value 1");
    this.send("setoption name Hash value 4");
    await this.ready();
    this.engineId = `${this.name}|threads=1|hash=4`;
  }
  async ready() {
    const done = this.until("readyok");
    this.send("isready");
    await done;
  }
  search(fen, nodes, moves, multipv) {
    // Serialize searches so concurrent calls never interleave UCI commands on one worker.
    const run = async () => {
      this.send("ucinewgame");
      if (multipv !== this.multipv) {
        this.send(`setoption name MultiPV value ${multipv}`);
        this.multipv = multipv;
      }
      await this.ready();
      const last = {};
      const done = this.until("bestmove", (l) => {
        const p = parseInfo(l);
        if (p) last[p[0]] = p[1];
      });
      this.send(`position fen ${fen}`);
      this.send(`go nodes ${nodes}${moves.length ? " searchmoves " + moves.join(" ") : ""}`);
      await done;
      if (!Object.keys(last).length) throw new Error(`no evaluation returned for ${fen}`);
      return last;
    };
    const next = this._queue.then(run, run);
    this._queue = next.catch(() => {});
    return next;
  }
  async best(fen, nodes) {
    return (await this.search(fen, nodes, [], 1))[1];
  }
  async evaluate(fen, cands, nodes) {
    const last = await this.search(fen, nodes, cands, cands.length);
    const got = Object.values(last).map((e) => e.uci);
    if (got.length !== cands.length || !cands.every((c) => got.includes(c)))
      throw new Error(`engine scored ${got} for candidates ${cands} in ${fen}`);
    return Object.keys(last)
      .map(Number)
      .sort((a, b) => a - b)
      .map((k) => last[k]);
  }
}

// ---------------------------------------------------------------- features
const clipCp = (cp) => Math.max(-CP_CLIP, Math.min(CP_CLIP, cp));
const winProb = (cp) => 1 / (1 + 10 ** (-cp / 400));

function phase(chess) {
  let npm = 0;
  for (const row of chess.board())
    for (const c of row) if (c && c.type !== "p") npm += PIECE_VALUE[c.type];
  const fullmove = Number(chess.fen().split(" ")[5]);
  if (fullmove <= 12 && npm >= 50) return "opening";
  if (npm <= 26) return "endgame";
  return "middlegame";
}

// The 23 base columns of personal/features.py BASE_FEATURES, for a live decision
// (no clocks, so the low-clock columns are 0).
function featurize(chess, live, evals, bestUci, base) {
  const me = chess.turn();
  const r = ranked(base);
  const top = clipCp(Math.max(...Object.values(evals).map((e) => e.cp)));
  const ph = phase(chess);
  const hist = chess.history({ verbose: true });
  const last = hist.length ? hist[hist.length - 1] : null;
  const verbose = new Map(chess.moves({ verbose: true }).map((m) => [uciOf(m), m]));
  return live.map((uci) => {
    const m = verbose.get(uci);
    const captured = m.flags.includes("e") ? "p" : m.captured || null;
    const cp = clipCp(evals[uci].cp);
    const cpLoss = Math.max(0, top - cp) / 100;
    const wpLoss = Math.max(0, winProb(top) - winProb(cp));
    const delta = rankOf(m.to) - rankOf(m.from);
    chess.move(m);
    const check = chess.inCheck();
    chess.undo();
    const piece = PIECE_NAMES[PIECES.indexOf(m.piece)];
    return [
      base[uci], // prior_logp
      r[0] === uci ? 1 : 0, // rank_1
      r[1] === uci ? 1 : 0, // rank_2
      cpLoss,
      wpLoss,
      uci === bestUci ? 1 : 0, // engine_best
      ph === "opening" ? cpLoss : 0,
      ph === "endgame" ? cpLoss : 0,
      0, // cp_loss_low_clock
      0, // wp_loss_low_clock
      m.flags.includes("c") || m.flags.includes("e") ? 1 : 0, // capture
      captured ? PIECE_VALUE[captured] / 9 : 0,
      last && captured && m.to === last.to ? 1 : 0, // recapture
      check ? 1 : 0,
      m.flags.includes("k") || m.flags.includes("q") ? 1 : 0, // castle
      m.promotion ? 1 : 0,
      Math.max(-2, Math.min(2, me === "w" ? delta : -delta)) / 2, // advance
      ...PIECE_NAMES.map((p) => (p === piece ? 1 : 0)),
    ];
  });
}

const logsumexp = (vals) => {
  const peak = Math.max(...vals);
  let s = 0;
  for (const v of vals) s += Math.exp(v - peak);
  return peak + Math.log(s);
};

// ---------------------------------------------------------------- the Twin
export class Twin {
  // runPrior(tokens Float32Array, selfElo, oppoElo) -> Promise<Float32Array of 4352 logits>
  constructor(profile, runPrior, engine, ChessCtor) {
    if (profile.feature_groups.length) throw new Error("spike supports no feature groups");
    this.p = profile;
    this.runPrior = runPrior;
    this.engine = engine;
    this.Chess = ChessCtor;
  }

  async analyze(chess) {
    const t = { start: performance.now() };
    const { elo, analysis_config: cfg } = this.p;
    const tokens = encode(chess, this.Chess);
    // Candidates come from the prior at the game's ratings; with an Elo offset the base
    // distribution is the prior at the shifted rating (opponent.py analyze).
    const gameDist = priorFromLogits(chess, await this.runPrior(tokens, elo, elo));
    const shifted = Math.max(0, elo + this.p.elo_offset);
    const base = this.p.elo_offset
      ? priorFromLogits(chess, await this.runPrior(tokens, shifted, elo))
      : gameDist;
    t.prior = performance.now();
    const trace = { prior: gameDist };
    let logprobs = base;
    if (Object.keys(base).length > 1) {
      const fen = chess.fen();
      const cands = priorCandidates(gameDist, cfg);
      const best = await this.engine.best(fen, cfg.best_nodes);
      const live = [...new Set([...cands, best.uci])];
      const list = await this.engine.evaluate(fen, live, cfg.nodes);
      const evals = Object.fromEntries(list.map((e) => [e.uci, e]));
      Object.assign(trace, { candidates: cands, live, best, evals });
      const x = featurize(chess, live, evals, best.uci, base);
      const logitsOut = { ...base };
      live.forEach((u, i) => {
        logitsOut[u] = base[u] + x[i].reduce((s, v, j) => s + v * this.p.weights[j], 0);
      });
      const logZ = logsumexp(Object.values(logitsOut));
      logprobs = Object.fromEntries(Object.entries(logitsOut).map(([u, v]) => [u, v - logZ]));
    }
    t.engine = performance.now();
    const epd = chess.fen().split(" ").slice(0, 4).join(" ");
    const seen = this.p.book[epd];
    if (seen) {
      const total = Object.values(seen).reduce((a, b) => a + b, 0);
      const a = this.p.book_alpha;
      logprobs = Object.fromEntries(
        Object.entries(logprobs).map(([u, lp]) => [
          u,
          Math.log(((seen[u] || 0) + a * Math.exp(lp)) / (total + a)),
        ]),
      );
    }
    trace.final = logprobs;
    trace.ms = { prior: t.prior - t.start, engine: t.engine - t.prior, total: t.engine - t.start };
    return trace;
  }

  // Sample a move at the profile's play temperature (MoveDistribution.sample).
  sample(logprobs, rand = Math.random) {
    const T = this.p.play_temperature;
    const moves = Object.keys(logprobs);
    if (T <= 0) return moves.reduce((a, b) => (logprobs[b] > logprobs[a] ? b : a));
    const scaled = moves.map((m) => logprobs[m] / T);
    const peak = Math.max(...scaled);
    const w = scaled.map((s) => Math.exp(s - peak));
    let x = rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < moves.length; i++) if ((x -= w[i]) <= 0) return moves[i];
    return moves[moves.length - 1];
  }
}
