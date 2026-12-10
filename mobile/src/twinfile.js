// The Twin file the desktop app exports (PersonalProfile.phone_twin, src/pco/personal/profile.py).
// It comes from outside the app, so every field the Twin reads is checked here.
export const TWIN_FORMAT = "you-vs-you-twin/1";
export const MODEL_ID = "maia3-5m-onnx@d8cca3fba620"; // build.mjs checks the bundled file's hash
export const ENGINE_ID = "Stockfish 19|threads=1|hash=4"; // what desktop Twins are built against
export const TEMPO_LABELS = {
  "tempo-bullet": "Bullet", "tempo-blitz": "Blitz", "tempo-rapid": "Rapid", "tempo-classical": "Classical",
};

const finite = (x) => typeof x === "number" && Number.isFinite(x);
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function validateTwin(t) {
  if (!t || typeof t !== "object" || Array.isArray(t)) return "This is not a Twin file.";
  if (t.format !== TWIN_FORMAT) return "This is not a Twin file from You vs. You.";
  if (t.prior_model !== MODEL_ID || t.engine_id !== ENGINE_ID)
    return "This Twin was built with an older You vs. You. On your computer, update the app, rebuild your Twin in Settings, then export it again.";
  if (typeof t.player !== "string" || !t.player || t.player.length > 200) return "The Twin has no name.";
  if (t.last_game !== undefined && t.last_game !== null && (typeof t.last_game !== "string" || t.last_game.length > 64))
    return "This Twin file is damaged.";
  if (t.games !== undefined && (!t.games || typeof t.games !== "object" || Array.isArray(t.games) ||
      !Object.entries(t.games).every(([k, v]) => !BAD_KEYS.has(k) && k.length <= 40 && int(v, 0, 1e7))))
    return "This Twin file is damaged.";
  if (!Array.isArray(t.feature_groups) || t.feature_groups.length)
    return "This Twin uses settings the phone app cannot play yet.";
  if (!Array.isArray(t.weights) || t.weights.length !== 23 || !t.weights.every(finite))
    return "This Twin file is damaged.";
  const c = t.analysis_config || {};
  const ok =
    int(t.elo, 0, 4000) && int(t.elo_offset, -1000, 1000) &&
    int(c.k_max, 1, 20) && finite(c.mass) && c.mass > 0 && c.mass <= 1 &&
    int(c.nodes, 1, 1e6) && int(c.best_nodes, 1, 1e6) &&
    finite(t.book_alpha) && t.book_alpha > 0 &&
    finite(t.play_temperature) && t.play_temperature >= 0 && t.play_temperature <= 5 &&
    t.book && typeof t.book === "object" && !Array.isArray(t.book);
  if (!ok) return "This Twin file is damaged.";
  if (t.tempo_ratings !== undefined &&
      (!t.tempo_ratings || typeof t.tempo_ratings !== "object" || Array.isArray(t.tempo_ratings) ||
       !Object.entries(t.tempo_ratings).every(([key, rating]) =>
         Object.hasOwn(TEMPO_LABELS, key) && int(rating, 1, t.elo)))) return "This Twin file is damaged.";
  // what was measured about the player, for their page (twin.py traits)
  const str = (x) => typeof x === "string" && x.length > 0 && x.length <= 120;
  if (t.traits !== undefined && (!Array.isArray(t.traits) || t.traits.length > 24 ||
      !t.traits.every((x) => x && str(x.id) && str(x.title) && str(x.line) && str(x.fact)))) return "This Twin file is damaged.";
  for (const [fen, counts] of Object.entries(t.book)) {
    if (BAD_KEYS.has(fen) || !counts || typeof counts !== "object" || Array.isArray(counts))
      return "This Twin file is damaged.";
    for (const [uci, n] of Object.entries(counts)) {
      if (!UCI.test(uci) || !int(n, 0, 1e7)) return "This Twin file is damaged.";
    }
  }
  return null;
}

