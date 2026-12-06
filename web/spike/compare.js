// Compare one position's JS trace with the native trace, stage by stage.
const maxAbs = (a, b) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let m = 0;
  for (const k of keys) m = Math.max(m, Math.abs((a[k] ?? -Infinity) - (b[k] ?? -Infinity)) || 0);
  return keys.size === Object.keys(a).length && keys.size === Object.keys(b).length ? m : Infinity;
};
const probs = (lp) => Object.fromEntries(Object.entries(lp).map(([k, v]) => [k, Math.exp(v)]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pick = (e) => e && { uci: e.uci, cp: e.cp, mate: e.mate, depth: e.depth };

export function compare(ref, got) {
  const out = {
    fen: ref.fen === got.fen,
    epd: ref.epd === got.epd,
    prior_max_dlogp: maxAbs(ref.prior, got.prior),
    candidates: same(ref.candidates, got.candidates),
  };
  if (ref.live) {
    out.live = same(ref.live, got.live);
    out.best = same(pick(ref.best), pick(got.best));
    out.evals = same(
      Object.fromEntries(Object.entries(ref.evals).map(([k, e]) => [k, pick(e)])),
      Object.fromEntries(Object.entries(got.evals || {}).map(([k, e]) => [k, pick(e)])),
    );
    if (!out.best || !out.evals)
      out.engine_diff = {
        native: [pick(ref.best), Object.values(ref.evals).map(pick)],
        js: [pick(got.best), Object.values(got.evals || {}).map(pick)],
      };
  }
  out.final_max_dp = maxAbs(probs(ref.final), probs(got.final));
  out.final_max_dlogp = maxAbs(ref.final, got.final);
  out.ms = got.ms;
  return out;
}
