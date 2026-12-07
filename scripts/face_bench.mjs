// How steady the photo path is: the same face under other light, noise and framing should
// give the same face. Run on the legends' pinned public-domain/CC0 photos (never a private
// picture), each changed the ways real photos differ, and compared with its own clean run.
//
//   node scripts/face_bench.mjs [--yunet PATH_TO_face_detection_yunet_2026may.onnx]
//
// agree: the share of the 1,024 pixels that match the clean face (1 = identical).
// eyes / mouth: how far, in grid pixels, the found features moved (0 = not at all).
// Framing changes move the face itself, so their pixels are compared after the best
// shift of up to 2 pixels, and their features after the same shift.
import * as F from "../src/pco/play/static/app/face.js";
import { SOURCES, source, develop } from "./legend_faces.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const [flag, model] = process.argv.slice(2);
if (flag && (flag !== "--yunet" || !model)) throw new Error("usage: node scripts/face_bench.mjs [--yunet MODEL]");

const LIGHT = {
  "dim (gamma 2.2)": ["-gamma", "0.45"],
  "bright (gamma 0.5)": ["-gamma", "2"],
  "underexposed ×0.35": ["-evaluate", "multiply", "0.35"],
  "overexposed ×1.7": ["-evaluate", "multiply", "1.7"],
  "flat (contrast -60)": ["-brightness-contrast", "0x-60"],
  "warm room": ["-channel", "R", "-evaluate", "multiply", "1.2", "-channel", "B", "-evaluate", "multiply", "0.75", "+channel"],
  "cool room": ["-channel", "B", "-evaluate", "multiply", "1.2", "-channel", "R", "-evaluate", "multiply", "0.8", "+channel"],
  "noise σ 10": ["-seed", "7", "-attenuate", "0.6", "+noise", "Gaussian"],
  "soft (blur 1)": ["-blur", "0x1"],
};
const FRAME = { "shifted 6% right": [0.06, 0, 1], "shifted 6% down": [0, 0.06, 1], "10% closer": [0, 0, 0.9], "10% further": [0, 0, 1.1] };

function agree(a, b, slack = 0) {
  let best = { a: 0, dx: 0, dy: 0 };
  for (let dy = -slack; dy <= slack; dy++) for (let dx = -slack; dx <= slack; dx++) {
    let same = 0;
    for (let y = 0; y < F.N; y++) for (let x = 0; x < F.N; x++) {
      const xx = x + dx, yy = y + dy;
      const v = xx >= 0 && yy >= 0 && xx < F.N && yy < F.N ? b[yy * F.N + xx] : 0;
      same += (a[y * F.N + x] === 1) === (v === 1) ? 1 : 0;
    }
    if (same / F.N ** 2 > best.a) best = { a: same / F.N ** 2, dx, dy };
  }
  return best;
}
function moved(f0, f1, dx = 0, dy = 0) {
  if (!f0 || !f1) return { eyes: NaN, mouth: NaN };
  const d = (p, q) => Math.hypot(p[0] - q[0] + dx, p[1] - q[1] + dy);
  return { eyes: (d(f0.eyes[0], f1.eyes[0]) + d(f0.eyes[1], f1.eyes[1])) / 2, mouth: Math.abs(f0.mouth[0] - f1.mouth[0] + dy) };
}

// The two SRT operations share the maker's oval pivot. The known inverse models a
// person levelling the eyes and gives an upper bound on 2D roll correction.
const turn = (size, angle) => ["-virtual-pixel", "transparent", "-distort", "SRT", `${size / 2 - 0.5},${size * F.FACE.cy - 0.5} 1 ${angle}`];
const rows = [], tilted = [], levelled = [], rollFrames = [], fmt = v => (Number.isNaN(v) ? "  -  " : v.toFixed(2).padStart(5));
for (const s of SOURCES) {
  const path = await source(s), clean = develop(path, s.crop);
  for (const [name, extra] of Object.entries(LIGHT)) {
    const r = develop(path, s.crop, extra), a = agree(clean.g, r.g), m = moved(clean.features, r.features);
    rows.push({ slug: s.slug, name, agree: a.a, ...m });
  }
  for (const [name, [fx, fy, k]] of Object.entries(FRAME)) {
    const [sx, sy, side] = s.crop, ns = Math.round(side * k);
    const crop = [Math.round(sx + side * fx - (ns - side) / 2), Math.round(sy + side * fy - (ns - side) / 2), ns];
    const r = develop(path, crop), a = agree(clean.g, r.g, 2), m = moved(clean.features, r.features, a.dx, a.dy);
    rows.push({ slug: s.slug, name, agree: a.a, ...m });
  }
  for (const angle of [-20, -10, 10, 20]) {
    tilted.push(agree(clean.g, develop(path, s.crop, turn(96, angle)).g).a);
    levelled.push(agree(clean.g, develop(path, s.crop, [...turn(96, angle), ...turn(96, -angle)]).g).a);
  }
  if (model) {
    const [sx, sy, side] = s.crop, size = 256;
    for (const angle of [0, -20, -10, 10, 20]) {
      const rgba = execFileSync("magick", [path, "-auto-orient", "-crop", `${side}x${side}+${sx}+${sy}`, "+repage",
        "-resize", `${size}x${size}!`, ...(angle ? turn(size, angle) : []), "-depth", "8", "RGBA:-"]);
      rollFrames.push({ slug: s.slug, angle, w: size, h: size, rgba: rgba.toString("base64") });
    }
  }
}
console.log("legend      change                agree  eyes  mouth");
for (const r of rows) console.log(`${r.slug.padEnd(11)} ${r.name.padEnd(21)} ${fmt(r.agree)} ${fmt(r.eyes)} ${fmt(r.mouth)}`);
const mean = k => rows.map(r => r[k]).filter(v => !Number.isNaN(v)).reduce((a, b, _, x) => a + b / x.length, 0);
const worst = rows.reduce((w, r) => (r.agree < w.agree ? r : w));
console.log(`\nmean agree ${mean("agree").toFixed(3)} · mean eye shift ${mean("eyes").toFixed(2)} px · mean mouth shift ${mean("mouth").toFixed(2)} px`);
console.log(`worst: ${worst.slug}, ${worst.name}, agree ${worst.agree.toFixed(3)}`);
console.log(`2D roll (12 cases): pixel agreement ${avg(tilted).toFixed(3)} before, ${avg(levelled).toFixed(3)} with the known correction`);

// Framing: does findFace() + frame() cut the square a person cut? Each photo is also placed
// smaller and off-centre on a larger ground (a far-off face), where the pinned crop moves
// with it, so the right answer is known exactly. IoU: 1 = the same square.
const iou = (a, b) => {
  const ix = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  const iy = Math.max(0, Math.min(a[1] + a[2], b[1] + b[2]) - Math.max(a[1], b[1]));
  return (ix * iy) / (a[2] ** 2 + b[2] ** 2 - ix * iy);
};
const framed = [], centred = [], candidates = [];
console.log("\nlegend      placement          framing IoU  (centre crop)");
for (const s of SOURCES) {
  const path = await source(s), [sx, sy, side] = s.crop;
  const [W, H] = execFileSync("identify", ["-format", "%w %h", path]).toString().split(" ").map(Number);
  for (const [name, sc, ox, oy] of [["as taken", 1, 0, 0], ["half size, right", 0.5, 0.25, 0.1], ["third, far right", 0.33, 0.55, 0.3], ["0.6, low", 0.6, 0, 0.4]]) {
    const pw = Math.round(W * sc), ph = Math.round(H * sc), px = Math.round(ox * (W - pw)), py = Math.round(oy * (H - ph));
    const k = 128 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
    const scene = ["-size", `${W}x${H}`, "xc:#6b6258", "(", path, "-resize", `${pw}x${ph}!`, ")",
      "-geometry", `+${px}+${py}`, "-composite"];
    const pixels = (w, h) => execFileSync("magick", [...scene, "-resize", `${w}x${h}!`, "-depth", "8", "RGBA:-"]);
    const small = new Uint8ClampedArray(pixels(w, h));
    const truth = [px + sx * sc, py + sy * sc, side * sc], box = F.findFace(small, w, h);
    const f = box && F.frame({ x: box.x / k, y: box.y / k, w: box.w / k, h: box.h / k }, W, H);
    const got = f ? iou([f.sx, f.sy, f.side], truth) : 0, c = Math.min(W, H), base = iou([(W - c) / 2, (H - c) / 2, c], truth);
    framed.push(got); centred.push(base);
    console.log(`${s.slug.padEnd(11)} ${name.padEnd(18)} ${got.toFixed(2).padStart(11)}  (${base.toFixed(2)})`);
    if (model) {
      const k = Math.min(1, 320 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k);
      candidates.push({ slug: s.slug, name, w, h, rgba: pixels(w, h).toString("base64"), W, H, truth });
    }
  }
}
console.log(`\nframing mean IoU ${avg(framed).toFixed(3)} · a plain centre crop ${avg(centred).toFixed(3)}`);

// Check room for hair above and beside the detected face. This is a geometric proxy,
// since the corpus pins face landmarks but has no ground-truth hair masks.
const corpus = JSON.parse(readFileSync(new URL("portrait_corpus.json", import.meta.url), "utf8"));
for (const preserveHair of [false, true]) {
  let heads = 0, features = 0;
  for (const { w, h, box } of corpus) {
    const { sx, sy, side } = F.frame(box, w, h, { preserveHair });
    const includes = (x, y) => x >= sx - 1e-8 && y >= sy - 1e-8 && x <= sx + side + 1e-8 && y <= sy + side + 1e-8;
    heads += Number(includes(Math.max(0, box.x - 0.5 * box.w), Math.max(0, box.y - 0.65 * box.h))
      && includes(Math.min(w, box.x + 1.5 * box.w), Math.min(h, box.y + box.h)));
    features += Number(box.landmarks.every(([x, y]) => includes(x, y)));
  }
  console.log(`${preserveHair ? "Hair-first" : "Original"} framing: ${heads}/${corpus.length} head windows · ${features}/${corpus.length} landmark sets`);
}

if (model) {
  const script = fileURLToPath(new URL("face_yunet.py", import.meta.url));
  const batch = [...candidates, ...rollFrames].map(({ w, h, rgba }) => ({ w, h, rgba }));
  const detections = JSON.parse(execFileSync("uv", ["run", "--no-sync", "python", script, model], { input: JSON.stringify(batch) }));
  const placements = detections.splice(0, candidates.length);
  const overlap = placements.map(({ box }, i) => {
    const { slug, name, w, h, W, H, truth } = candidates[i];
    if (!box) { console.log(`${slug} ${name}: YuNet missed`); return 0; }
    const f = F.frame({ x: box.x * W / w, y: box.y * H / h, w: box.w * W / w, h: box.h * H / h }, W, H);
    const got = iou([f.sx, f.sy, f.side], truth);
    console.log(`${slug} ${name}: YuNet IoU ${got.toFixed(2)} · score ${box.score.toFixed(2)} · eye tilt correction ${F.levelEyes(box.landmarks.slice(0, 2))}°`);
    return got;
  });
  console.log(`YuNet IoU ${avg(overlap).toFixed(3)} · ${placements.filter(r => r.box).length}/${candidates.length} detected · ${avg(placements.map(d => d.ms)).toFixed(1)} ms mean CPU latency, warm session`);
  const initial = {}, rollErrors = [];
  for (const [i, { slug, angle }] of rollFrames.entries()) {
    const box = detections[i].box;
    const tilt = box ? F.levelEyes(box.landmarks.slice(0, 2)) : null;
    if (!angle) initial[slug] = tilt;
    else if (tilt !== null && initial[slug] !== null) rollErrors.push(Math.abs(tilt - initial[slug] + angle));
  }
  console.log(`YuNet roll: ${rollErrors.length}/${rollFrames.length - SOURCES.length} comparisons · ${avg(rollErrors).toFixed(1)}° mean error vs the untilted estimate`);
}
