// Stage-by-stage parity of the JS port against the native trace (scripts/phase2_trace.py).
// Usage: node parity.mjs TRACE_DIR MODEL.onnx [full|lite]
// Checks trace.json (history-free FENs) and, when present, game_trace.json (a played game).
// Runs the same onnxruntime-web and Stockfish WASM builds the browser page loads.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import * as ort from "onnxruntime-web";
import { Twin, UciEngine } from "./twin.js";
import { compare } from "./compare.js";

const [dir, modelPath, flavor = "full"] = process.argv.slice(2);
const profile = JSON.parse(readFileSync(`${dir}/port_profile.json`, "utf8"));
const trace = JSON.parse(readFileSync(`${dir}/trace.json`, "utf8"));

ort.env.wasm.numThreads = 1;
const session = await ort.InferenceSession.create(readFileSync(modelPath));
const runPrior = async (tokens, selfElo, oppoElo) => {
  const out = await session.run({
    tokens: new ort.Tensor("float32", tokens, [1, 64, tokens.length / 64]),
    self_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(selfElo)]), [1]),
    oppo_elo: new ort.Tensor("int64", BigInt64Array.from([BigInt(oppoElo)]), [1]),
  });
  return out.logits.data;
};

const require = createRequire(import.meta.url);
const sf = require("stockfish")(flavor === "lite" ? "lite-single" : "single");
const sfReady = typeof sf.then === "function" ? await sf : sf;
const engine = new UciEngine((cmd) => sfReady.processCommand(cmd));
sfReady.listener = (line) => engine.feed(line);
await engine.start();
console.log(`engine ${engine.engineId} (native: ${profile.engine_id})`);

const twin = new Twin(profile, runPrior, engine, Chess);
const results = {};
for (const [name, ref] of Object.entries(trace)) {
  const chess = new Chess(ref.fen);
  const got = await twin.analyze(chess);
  got.fen = chess.fen();
  got.epd = chess.fen().split(" ").slice(0, 4).join(" ");
  results[name] = compare(ref, got);
  console.log(name, JSON.stringify(results[name]));
}
// Positions with move history (phase2_trace.py --game): replayed from the start, so chess.js
// carries the same history the native board does.
let game = null;
try {
  game = JSON.parse(readFileSync(`${dir}/game_trace.json`, "utf8"));
} catch {
  console.log("no game_trace.json: history not checked");
}
if (game) {
  const worst = { dp: 0, dlogp: 0, prior: 0 };
  const failed = [];
  for (const [name, ref] of Object.entries(game)) {
    const chess = new Chess();
    for (const u of ref.moves) chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    const got = await twin.analyze(chess);
    got.fen = chess.fen();
    got.epd = chess.fen().split(" ").slice(0, 4).join(" ");
    const c = compare(ref, got);
    worst.dp = Math.max(worst.dp, c.final_max_dp);
    worst.dlogp = Math.max(worst.dlogp, c.final_max_dlogp);
    worst.prior = Math.max(worst.prior, c.prior_max_dlogp);
    const ok = c.fen && c.epd && c.candidates && c.live !== false && c.best !== false && c.evals !== false;
    if (!ok) failed.push([name, c]);
  }
  console.log(`game: ${Object.keys(game).length} positions with history, ${failed.length} with a stage mismatch`);
  console.log(`game: max final dp ${worst.dp}, max final dlogp ${worst.dlogp}, max prior dlogp ${worst.prior}`);
  for (const [name, c] of failed.slice(0, 5)) console.log(name, JSON.stringify(c));
}
sfReady.terminate?.();
process.exit(0);
