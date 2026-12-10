// Faces (src/pco/play/static/app/face.js). Run by tests/test_ui_js.py.
import assert from "node:assert/strict";
import * as F from "../../src/pco/play/static/app/face.js";
import { LEGENDS } from "../../src/pco/play/static/app/legends.js";

const N = F.N, ink = g => g.reduce((a, v) => a + (v === 1 ? 1 : 0), 0);

// every ink reads on every ground
for (const [, i] of F.INKS) for (const [, g] of F.GROUNDS) assert.ok(F.contrast(i, g) >= 4.5, `${i} on ${g}`);

// a name always gives the same face, two names usually differ
assert.deepEqual(F.seeded("keerkeet"), F.seeded("keerkeet"));
assert.notDeepEqual(F.seeded("keerkeet").parts, F.seeded("morphy_fan").parts);

// every part draws, and is symmetric where it should be (the default face)
for (const [k, opts] of Object.entries(F.PARTS)) for (const [id] of opts) assert.ok(ink(F.compose({ [k]: id })) > 40, `${k}:${id}`);
const looks = F.LOOKS.map(([label, parts]) => {
  const saved = F.normalize({ parts: { ...F.defaults(), ...parts } });
  assert.equal(saved.parts.beard, "none", label);
  for (const [key, id] of Object.entries(parts)) assert.equal(saved.parts[key], id, label);
  return F.encode(F.grid(saved));
});
assert.equal(new Set(looks).size, F.LOOKS.length);
const d = F.compose({});
let mirrored = 0;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) mirrored += d[y * N + x] === d[y * N + N - 1 - x] ? 1 : 0;
assert.ok(mirrored / N ** 2 > 0.95, "the plain face is (nearly) symmetric");

// storage: two bits a pixel round-trip; bad input is refused, not trusted
const g = F.compose(F.seeded("x").parts);
assert.deepEqual(F.decode(F.encode(g)), g);
assert.equal(F.decode("not base64!"), null);
assert.equal(F.decode(btoa("short")), null);
const bad = F.normalize({ ink: "red; }", ground: "#zzzzzz", accent: 3, parts: { hair: "<script>", eyes: "ring" }, px: "nope" }, "s");
assert.equal(bad.ink, F.seeded("s").ink);
assert.equal(bad.parts.hair, F.seeded("s").parts.hair);
assert.equal(bad.parts.eyes, "ring");
assert.equal(bad.px, undefined);
assert.ok(!F.svg(bad, { title: "<b>" }).includes("<b>"));
assert.equal(F.normalize({ photo: "data:image/jpeg;base64,/9j/AA==" }).photo, "data:image/jpeg;base64,/9j/AA==");
assert.equal(F.normalize({ photo: "https://example.test/face.jpg" }).photo, undefined);
assert.equal(F.portraitPhoto(`data:image/jpeg;base64,/9j/${"A".repeat(24_000)}`), undefined);

// touches sit on top of any base and survive a change of base
const t = new Uint8Array(N * N); t[5] = 1; t[6] = 3; t[7] = 2;
const face = { ...F.seeded("y"), touch: F.encode(t) };
const tg = F.grid(face);
assert.deepEqual([tg[5], tg[6], tg[7]], [1, 0, 2]);
const reshuffled = F.shuffle(face, () => 0.5);
assert.equal(reshuffled.touch, face.touch);
assert.equal(F.grid(reshuffled)[5], 1);

// the legends' faces are pixels from the photo path, valid and not blank
for (const l of LEGENDS) { const f = F.normalize(l.face, l.slug); assert.ok(f.px, l.slug); assert.ok(ink(F.grid(f)) > 150, l.slug); }

// a picture: a dark head on a plain light wall is lifted, framed and marked
const S = 96, img = new Uint8ClampedArray(S * S * 4);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const i = (y * S + x) * 4, u = (x + 0.5) / S, v = (y + 0.5) / S;
  const headp = ((u - 0.5) / 0.22) ** 2 + ((v - 0.5) / 0.3) ** 2 <= 1, eye = Math.hypot(u - 0.42, v - 0.45) < 0.025 || Math.hypot(u - 0.58, v - 0.45) < 0.025;
  const c = eye ? 30 : headp ? 190 : v > 0.82 && Math.abs(u - 0.5) < 0.4 ? 60 : 235;
  img.set([c, headp && !eye ? c - 40 : c, headp && !eye ? c - 70 : c, 255], i);
}
const a = F.cutout(img, S);
assert.equal(a[0], 0, "the wall is lifted");
assert.equal(a[(48 * S + 48)], 255, "the face is kept");
const lit = Uint8ClampedArray.from(img);
for (let i = 0; i < S * S; i++) lit[i * 4 + 3] = a[i];
const out = F.dither(F.shrink(lit, S), { style: "portrait", hi: lit, S });
assert.ok(out.every(v => v === 0 || v === 1));
const f = F.findFeatures(lit, S);
assert.ok(f && Math.abs(f.eyes[0][0] - 13) <= 1 && Math.abs(f.eyes[1][0] - 18) <= 1, JSON.stringify(f && f.eyes));
// relight: a dim copy and a bright copy reach the same face tone
const tone = rgba => { const c = []; for (let y = 44; y < 56; y++) for (let x = 44; x < 52; x++) c.push(rgba[(y * S + x) * 4 + 1]); return c.sort((p, q) => p - q)[c.length >> 1]; };
const dim = Uint8ClampedArray.from(lit).map((v, i) => (i % 4 === 3 ? v : v * 0.3));
const bright = Uint8ClampedArray.from(lit).map((v, i) => (i % 4 === 3 ? v : Math.min(255, v * 1.3)));
assert.ok(Math.abs(tone(F.relight(dim, S)) - tone(F.relight(bright, S))) < 25);
// a picture with nothing to find returns no face, not a guess
assert.equal(F.findFace(new Uint8ClampedArray(64 * 64 * 4).fill(128), 64, 64), null);

// A clockwise eye line is levelled without moving the face oval or changing the crop scale.
const eyes = [[103, 95], [118, 102]];
assert.equal(F.levelEyes(eyes), -25);
assert.equal(F.levelEyes([...eyes].reverse()), -25);
assert.equal(F.levelEyes([eyes[0]]), 0);
assert.equal(F.levelEyes([[0, 0], [1, 10]]), 0);
const crop = { sx: 75, sy: 54, side: 80 };
const [aa, bb, cc, dd, ee, ff] = F.photoTransform(crop, F.levelEyes(eyes), S);
const map = ([x, y]) => [aa * x + cc * y + ee, bb * x + dd * y + ff];
const oval = map([crop.sx + crop.side / 2, crop.sy + crop.side * F.FACE.cy]);
assert.ok(Math.hypot(oval[0] - S / 2, oval[1] - S * F.FACE.cy) < 1e-10);
assert.ok(Math.abs(map(eyes[0])[1] - map(eyes[1])[1]) < 0.1);

// A tall, narrow headshot needs a padded square to keep the crown and the chin.
const headshot = { x: 28, y: 130, w: 104, h: 120 };
const headCrop = F.frame(headshot, 160, 330, { preserveHair: true });
assert.ok(headCrop.sx < 0 && headCrop.sx + headCrop.side > 160);
assert.ok(headCrop.sy <= 58 && headCrop.sy + headCrop.side >= 250);
for (const [w, h] of [[160, 330], [330, 160]]) for (const tilt of [-45, 0, 24, 45]) {
  const side = F.fullPhotoSide(w, h, tilt);
  const [a, b, c, d, e, f] = F.photoTransform({ sx: (w - side) / 2, sy: (h - side) / 2, side }, tilt, S);
  for (const x of [0, w]) for (const y of [0, h]) {
    assert.ok([a * x + c * y + e, b * x + d * y + f].every(v => v >= -1e-9 && v <= S + 1e-9));
  }
}

// Dark strands on both sides of a head-only portrait stay connected through the lift.
const headOnly = new Uint8ClampedArray(S * S * 4), hairPixels = [];
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const u = (x + 0.5) / S, v = (y + 0.5) / S;
  const hair = ((u - 0.5) / 0.418) ** 2 + ((v - 0.285) / 0.255) ** 2 <= 1;
  const skin = ((u - 0.5) / 0.175) ** 2 + ((v - 0.54) / 0.21) ** 2 <= 1;
  const strand = v < 0.14 || Math.abs(u - 0.5) > 0.28;
  const i = y * S + x;
  if (hair && !skin) hairPixels.push(i);
  headOnly.set(skin ? [183, 130, 96, 255] : hair ? (strand ? [65, 50, 38, 255] : [132, 85, 52, 255]) : [214, 203, 184, 255], i * 4);
}
const lifted = F.cutout(headOnly, S, { preserveHair: true });
assert.ok(hairPixels.filter(i => lifted[i]).length / hairPixels.length >= 0.98);
assert.equal(lifted[48 * S + 48], 255, "the head stays without shoulders");
assert.equal(lifted[0], 0, "the wall stays out of the portrait");

// Automatic framing includes a strand outside the usual head window on a plain backdrop.
const photo = new Uint8ClampedArray(S * S * 4).fill(245);
const box = { x: 32, y: 52, w: 31, h: 28 };
for (let y = 35; y < 80; y++) for (let x = 32; x < 64; x++) photo.set([80, 65, 47, 255], (y * S + x) * 4);
assert.ok(F.autoFrame(photo, S, S, box, 0).side < S, "a plain backdrop permits a closer automatic crop");
for (let y = 8; y < 35; y++) for (let x = 46; x < 50; x++) photo.set([80, 65, 47, 255], (y * S + x) * 4);
const strandCrop = F.autoFrame(photo, S, S, box, 0);
assert.ok(strandCrop.sy <= 8 && strandCrop.sy + strandCrop.side >= 80, "the expanded crop keeps the strand and chin");
assert.equal(F.autoFrame(photo, S, S, null, 30).side, F.fullPhotoSide(S, S, 30));
photo.set([40, 140, 70, 255], (S - 1) * 4);
assert.equal(F.autoFrame(photo, S, S, box, 0, false).side, S, "an uncertain face on a varied backdrop keeps the source");

console.log("face_check ok");
