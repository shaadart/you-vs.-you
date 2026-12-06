// Browser bench: cold start, parity with the native trace, then a seeded self-play game
// timed reply by reply. Posts the run to the dev server (serve.mjs).
import * as ort from "/node_modules/onnxruntime-web/dist/ort.wasm.min.mjs";
import { Chess } from "/node_modules/chess.js/dist/esm/chess.js";
import { Twin, UciEngine } from "./twin.js";
import { compare } from "./compare.js";

const q = new URLSearchParams(location.search);
const flavor = q.get("engine") || "full";
const plies = Number(q.get("n") || 40);
const logEl = document.getElementById("log");
const lines = [];
const log = (s) => {
  lines.push(s);
  logEl.textContent = lines.join("\n");
};

const heap = () => performance.memory?.usedJSHeapSize ?? null;
let peakHeap = 0;
const sampleHeap = () => (peakHeap = Math.max(peakHeap, heap() || 0));

// mulberry32: a seeded RNG so every device plays the same game when parity holds
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pct = (xs, p) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};

async function main() {
  await fetch("/reset");
  const t0 = performance.now(); // ms since navigation start
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = "/node_modules/onnxruntime-web/dist/";

  const engineLoad = (async () => {
    const file = flavor === "lite" ? "stockfish-19-lite-single.js" : "stockfish-19-single.js";
    const worker = new Worker(`/node_modules/stockfish/bin/${file}`);
    const engine = new UciEngine((cmd) => worker.postMessage(cmd));
    worker.onmessage = (e) => engine.feed(String(e.data));
    await engine.start();
    return engine;
  })();
  const [session, profile, trace, engine] = await Promise.all([
    fetch("/model.onnx")
      .then((r) => r.arrayBuffer())
      .then((b) => ort.InferenceSession.create(b)),
    fetch("/trace/port_profile.json").then((r) => r.json()),
    fetch("/trace/trace.json").then((r) => r.json()),
    engineLoad,
  ]);
  const ready = performance.now();
  sampleHeap();
  log(`ready: ${(ready - t0).toFixed(0)} ms after start (${t0.toFixed(0)} ms after navigation)`);
  log(`engine: ${engine.engineId}`);

  const runPrior = async (tokens, selfElo, oppoElo) => {
    const out = await session.run({
      tokens: new ort.Tensor("float32", tokens, [1, 64, tokens.length / 64]),
      self_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(selfElo)]), [1]),
      oppo_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(oppoElo)]), [1]),
    });
    return out.logits.data;
  };
  const twin = new Twin(profile, runPrior, engine, Chess);

  const parity = {};
  for (const [name, ref] of Object.entries(trace)) {
    const chess = new Chess(ref.fen);
    const got = await twin.analyze(chess);
    got.fen = chess.fen();
    got.epd = chess.fen().split(" ").slice(0, 4).join(" ");
    const c = compare(ref, got);
    delete c.engine_diff;
    parity[name] = c;
    log(`${name}: engine same=${c.evals ?? "-"} max dp=${c.final_max_dp.toExponential(2)}`);
  }

  const chess = new Chess();
  const rand = rng(400);
  const replies = [];
  const moves = [];
  for (let i = 0; i < plies && !chess.isGameOver(); i++) {
    const r = await twin.analyze(chess);
    const uci = twin.sample(r.final, rand);
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    moves.push(uci);
    replies.push(r.ms);
    sampleHeap();
  }
  const total = replies.map((r) => r.total);
  const summary = {
    label: q.get("label") || (navigator.userAgentData?.mobile ? "mobile" : "desktop"),
    engine: flavor,
    engine_id: engine.engineId,
    user_agent: navigator.userAgent,
    hardware_concurrency: navigator.hardwareConcurrency,
    device_memory_gb: navigator.deviceMemory ?? null,
    navigation_to_start_ms: t0,
    cold_start_ms: ready - t0,
    replies: total.length,
    reply_ms: { median: pct(total, 50), p95: pct(total, 95), max: Math.max(...total) },
    prior_ms_median: pct(replies.map((r) => r.prior), 50),
    engine_ms_median: pct(replies.map((r) => r.engine), 50),
    peak_js_heap_bytes: peakHeap || null,
    parity,
    game: moves.join(" "),
  };
  log(JSON.stringify({ ...summary, parity: undefined }, null, 1));
  await fetch("/result", { method: "POST", body: JSON.stringify(summary) });
  log("saved to the dev server");
}

main().catch((e) => log(`ERROR ${e.stack || e}`));
