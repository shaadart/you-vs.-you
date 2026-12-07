// Replay the portrait tuning runs on the checksum-pinned Commons photographs.
// node scripts/portrait_bench.mjs [MANIFEST] [RESULTS]
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as F from "../src/pco/play/static/app/face.js";

const S = 96, N = F.N;
const cache = ".pco/portrait-world/cache";
const manifestPath = process.argv[2] || "scripts/portrait_corpus.json";
const resultPath = process.argv[3] || ".pco/portrait-world/results.json";
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
assert.equal(new Set(manifest.map(r => r.sha256)).size, manifest.length);
assert.ok(manifest.length > 144 && new Set(manifest.map(r => r.region)).size === 6);
assert.ok(manifest.every(r => r.split === "tune" || r.split === "check"));
mkdirSync(cache, { recursive: true });

async function source(row) {
  assert.match(row.file, /^[a-f0-9]{24}\.img$/);
  const path = join(cache, row.file);
  if (!existsSync(path)) {
    const original = row.url.replace(/\/thumb\/(.+)\/[^/]+$/, "/$1");
    const sources = new Set([row.url, original]);
    for (const url of sources) {
      const response = await fetch(url, { headers: { "User-Agent": "PCOAvatarBench/1.0 (local chess avatar rendering benchmark)" } });
      if (!response.ok) continue;
      const bytes = Buffer.from(await response.arrayBuffer());
      if (digest(bytes) === row.sha256) { writeFileSync(path, bytes); break; }
    }
  }
  assert.ok(existsSync(path), `source unavailable: ${row.page}`);
  assert.equal(digest(readFileSync(path)), row.sha256, row.page);
  return path;
}

const changes = {
  dim: (v) => 255 * (v / 255) ** 1.8,
  bright: (v) => v * 1.45,
  warm: (v, c) => v * [1.12, 0.98, 0.76][c],
  sideLight: (v, c, x) => v * (0.52 + 0.85 * x / S),
  noise: (v, c, x, y) => v + ((Math.imul(x + 7381 * y + 64377 * c, 53410847) >>> 20) % 33 - 16),
};

function prepare(rgba) {
  const hi = Uint8ClampedArray.from(rgba), alpha = F.cutout(hi, S);
  for (let i = 0; i < alpha.length; i++) hi[i * 4 + 3] = Math.min(hi[i * 4 + 3], alpha[i]);
  F.relight(hi, S);
  return { hi, small: F.shrink(hi, S) };
}

// A local dark stroke measure around independently estimated facial landmarks.
// Ignore blank patches and paper so a solid or empty bitmap cannot win by matching itself.
function landmarksTarget(rgba, crop, landmarks) {
  const points = landmarks.map(([x, y]) => [(x - crop.sx) * N / crop.side, (y - crop.sy) * N / crop.side]);
  const [a, b] = points.slice(3);
  points.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  const small = F.shrink(rgba, S);
  const lum = i => 0.2126 * small[i * 4] + 0.7152 * small[i * 4 + 1] + 0.0722 * small[i * 4 + 2];
  const area = [], target = new Uint8Array(N * N);
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    if (!points.some(([u, v]) => (x + 0.5 - u) ** 2 + (y + 0.5 - v) ** 2 <= 2.6 ** 2)) continue;
    const i = y * N + x;
    if (small[i * 4 + 3] < 128) continue;
    let total = 0, n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const j = i + dy * N + dx;
      if (small[j * 4 + 3] >= 128) { total += lum(j); n++; }
    }
    area.push(i);
    target[i] = lum(i) < total / n - 9 ? 1 : 0;
  }
  return { area, target };
}

async function samples(row) {
  const path = await source(row);
  const f = F.frame(row.box, row.w, row.h);
  const side = Math.round(f.side), sx = Math.min(Math.round(f.sx), row.w - side), sy = Math.min(Math.round(f.sy), row.h - side);
  const rgba = new Uint8ClampedArray(execFileSync("magick", [path, "-auto-orient", "-resize", "320x320>",
    "-crop", `${side}x${side}+${sx}+${sy}`, "+repage", "-resize", `${S}x${S}!`, "-depth", "8", "RGBA:-"]));
  assert.equal(rgba.length, S * S * 4, row.page);
  const variants = Object.values(changes).map(change => prepare(rgba.map((v, i) => {
    const c = i % 4, pixel = i >> 2;
    return c === 3 ? v : change(v, c, pixel % S, Math.floor(pixel / S));
  })));
  const clean = prepare(rgba);
  return { ...row, clean, variants, ...landmarksTarget(rgba, { sx, sy, side }, row.box.landmarks) };
}

const allPixels = Array.from({ length: N * N }, (_, i) => i);
const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
function dice(a, b, area) {
  let overlap = 0, foreground = 0;
  for (const i of area) { overlap += a[i] * b[i]; foreground += a[i] + b[i]; }
  return foreground ? 2 * overlap / foreground : 0;
}
function render(sample, tuning) {
  return F.dither(sample.small, { contrast: 110, hi: sample.hi, S, tuning });
}

function evaluate(set, tuning) {
  const groups = new Map();
  for (const row of set) {
    const clean = render(row.clean, tuning);
    const stability = mean(row.variants.map(variant => dice(clean, render(variant, tuning), allPixels)));
    const detail = dice(clean, row.target, row.area);
    const ink = mean(clean);
    const result = { stability, detail, ink, extreme: Number(ink < 0.08 || ink > 0.65) };
    if (!groups.has(row.region)) groups.set(row.region, []);
    groups.get(row.region).push(result);
  }
  const regions = Object.fromEntries([...groups.entries()].map(([region, rows]) => [region,
    Object.fromEntries(Object.keys(rows[0]).map(key => [key, mean(rows.map(row => row[key]))]))]));
  const stats = Object.fromEntries(["stability", "detail", "ink", "extreme"].map(key =>
    [key, mean(Object.values(regions).map(row => row[key]))]));
  return { ...stats, score: 0.65 * stats.stability + 0.35 * stats.detail - 0.15 * stats.extreme, regions };
}

const baseline = { sharpness: 0.9, markRatio: 0.16, shadow: 0, clear: 0.86 };
const candidates = [baseline];
for (const sharpness of [0.35, 0.65, 0.9]) for (const markRatio of [0.12, 0.16, 0.20]) {
  for (const shadow of [0, 0.045]) for (const clear of [0.76, 0.86]) {
    const tuning = { sharpness, markRatio, shadow, clear };
    if (Object.keys(baseline).some(key => baseline[key] !== tuning[key])) candidates.push(tuning);
  }
}
assert.equal(candidates.length - 1, 35);

console.log(`Preparing ${manifest.length} unique portrait sources`);
const tune = [];
for (const row of manifest.filter(r => r.split === "tune")) tune.push(await samples(row));
assert.ok(tune.length > 144);
const results = candidates.map((tuning, i) => {
  const metrics = evaluate(tune, tuning);
  console.log(`${String(i).padStart(2, "0")}  ${metrics.score.toFixed(4)}  ${metrics.stability.toFixed(4)}  ${metrics.detail.toFixed(4)}  ${JSON.stringify(tuning)}`);
  return { iteration: i, tuning, ...metrics };
});
// The holdout is loaded after tuning has selected a single candidate.
const best = results.reduce((a, b) => a.score >= b.score ? a : b);
const check = [];
for (const row of manifest.filter(r => r.split === "check")) check.push(await samples(row));
const reference = evaluate(check, baseline), winner = evaluate(check, best.tuning);
mkdirSync(dirname(resultPath), { recursive: true });
writeFileSync(resultPath, JSON.stringify({ images: manifest.length, tune: tune.length, check: check.length,
  variants: Object.keys(changes), results, holdout: { baseline: reference, candidate: winner, iteration: best.iteration } }, null, 2) + "\n");
console.log(`Holdout (${check.length} portraits), iteration ${best.iteration}: ${reference.score.toFixed(4)} → ${winner.score.toFixed(4)}`);
