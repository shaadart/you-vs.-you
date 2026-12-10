// node --test mobile/test: the phone app's checks on Twin files from outside the app.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ENGINE_ID, MODEL_ID, TWIN_FORMAT, validateTwin } from "../src/twinfile.js";

const good = () => ({
  format: TWIN_FORMAT, player: "Me", created_at: "2026-12-07T00:00:00Z", games: { chesscom: 3 },
  last_game: "2026-12-01", prior_model: MODEL_ID, engine_id: ENGINE_ID, elo: 1500, elo_offset: -50,
  feature_groups: [], weights: Array(23).fill(0.1),
  analysis_config: { k_max: 5, mass: 0.95, nodes: 10000, best_nodes: 5000 },
  book_alpha: 32, book: { "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -": { e2e4: 3 } },
  play_temperature: 1,
});

test("a desktop export is accepted", () => {
  assert.equal(validateTwin(good()), null);
  assert.equal(validateTwin({ ...good(), tempo_ratings: { "tempo-blitz": 1200 } }), null);
  assert.equal(validateTwin({ ...good(), traits: [{ id: "slow", title: "Slow burner", line: "Time helps.", fact: "+640" }] }), null);
});

test("everything the Twin reads is checked", () => {
  const broken = [
    (t) => (t.format = "other"),
    (t) => (t.prior_model = "maia3-5m-onnx@000000000000"),
    (t) => (t.engine_id = "Stockfish 18|threads=1|hash=4"),
    (t) => (t.player = ""),
    (t) => (t.feature_groups = ["clock"]),
    (t) => (t.weights = t.weights.slice(1)),
    (t) => (t.weights[0] = "1"),
    (t) => (t.weights[0] = Infinity),
    (t) => (t.elo = 1500.5),
    (t) => (t.tempo_ratings = { "tempo-blitz": 1501 }),
    (t) => (t.tempo_ratings = { current: 1200 }),
    (t) => (t.traits = [{ id: "x", title: "<b>".repeat(60), line: "a", fact: "b" }]),
    (t) => (t.traits = "nope"),
    (t) => (t.analysis_config.nodes = 1e9),
    (t) => (t.analysis_config.mass = 0),
    (t) => (t.book_alpha = -1),
    (t) => (t.play_temperature = NaN),
    (t) => (t.book = []),
    (t) => (t.book["x"] = { e2e4: -1 }),
    (t) => (t.book["x"] = null),
    (t) => (t.book["x"] = [1]),
    (t) => (t.book["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -"] = { xxxx: 1 }),
    (t) => (t.book["constructor"] = { e2e4: 1 }),
    (t) => (t.last_game = 2026),
    (t) => (t.games = { chesscom: "10" }),
  ];
  for (const breakIt of broken) {
    const t = good();
    breakIt(t);
    assert.notEqual(validateTwin(t), null, breakIt.toString());
  }
  assert.notEqual(validateTwin(null), null);
  assert.notEqual(validateTwin("{}"), null);
});
