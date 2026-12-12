// Voice notes (voice.js, and their place in posts.js): the waveform survives keeping at its
// 64 levels, bars are resampled without losing a peak, the clock reads as a person reads one,
// and a post keeps a note only when everything about it is bounded.
import assert from "node:assert/strict";
import * as V from "../../src/pco/play/static/app/voice.js";
import * as P from "../../src/pco/play/static/app/posts.js";
import * as F from "../../src/pco/play/static/app/face.js";

// peaks: one character a bar, 64 levels, round trip within one level
const levels = Array.from({ length: 300 }, (_, i) => Math.abs(Math.sin(i / 7)));
const s = V.encodePeaks(levels);
assert.equal(s.length, 300);
assert.match(s, V.PEAKS);
V.decodePeaks(s).forEach((v, i) => assert.ok(Math.abs(v - levels[i]) <= 1 / 63, `${i}`));
assert.deepEqual(V.decodePeaks("A_"), [0, 1]);
assert.deepEqual(V.decodePeaks("!"), [0]);  // junk reads as silence
assert.equal(V.encodePeaks([-1, 2]), "A_");  // out of range is clamped

// loudness: quiet speech still shows, loud never passes the top; a recording spans 0..1
assert.ok(V.level(0.02) > 0.2 && V.level(0.02) < V.level(0.1));
assert.equal(V.level(10), 1);
assert.equal(Math.max(...V.normalize([0.1, 0.2, 0.4])), 1);
assert.deepEqual(V.normalize([0, 0]), [0, 0]);  // silence stays silence

// resampling keeps every peak: the loudest of what each bar covers
assert.deepEqual(V.resample([0, 1, 0, 0, 0.5, 0], 3), [1, 0, 0.5]);
assert.equal(V.resample(levels, 40).length, 40);
assert.equal(Math.max(...V.resample(levels, 7)), Math.max(...levels));
assert.deepEqual(V.resample([], 5), []);

// the clock
assert.equal(V.clock(0), "0:00");
assert.equal(V.clock(9_400), "0:09");
assert.equal(V.clock(V.MAX_MS), "1:30");

// the waveform fills the width: a short note is stretched, a long one gathered, the line where it plays
const fake = () => { const rects = []; let fill = ""; return { rects, clearRect() {}, set fillStyle(v) { fill = v; }, get fillStyle() { return fill; },
  fillRect(x, y, w, h) { rects.push({ x, y, w, h, fill }); } }; };
const colours = { ink: "ink", faint: "faint", line: "line" };
for (const n of [3, 40, 1800]) {
  const ctx = fake();
  V.drawWave(ctx, 600, 100, levels.slice(0, n).concat(Array(Math.max(0, n - 300)).fill(0.5)), { progress: 0.5, colours });
  const bars = ctx.rects.slice(1, -1);
  assert.equal(bars.length, Math.floor((600 + 5 - 3) / 5), `${n} bars span the width`);
  assert.ok(bars.at(-1).x + bars.at(-1).w >= 595 && bars.at(-1).x + bars.at(-1).w <= 600);
  assert.equal(bars.filter(b => b.fill === "ink").length, Math.ceil(bars.length / 2), "heard up to the line");
  assert.equal(ctx.rects.at(-1).fill, "line");
}
{  // recording: bars from the left edge, the newest at the line; when full, the newest kept
  const ctx = fake();
  V.drawWave(ctx, 600, 100, [0.2, 0.4, 0.6], { live: true, colours });
  assert.deepEqual(ctx.rects.slice(1, -1).map(b => b.x), [0, 5, 10]);
  assert.equal(ctx.rects.at(-1).x, 15);
  const full = fake();
  V.drawWave(full, 600, 100, Array.from({ length: 500 }, (_, i) => (i === 499 ? 1 : 0.1)), { live: true, colours });
  assert.equal(full.rects.slice(1, -1).at(-1).h, Math.round(100 * 0.44) * 2);  // the loudest, newest bar is the last drawn
}

// live words are never asked of an embedded Chromium: Android's WebView kills the app for it
const WV = "Mozilla/5.0 (Linux; Android 16; Pixel 9a Build/BP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0 Mobile Safari/537.36";
assert.equal(V.embedded({ userAgent: WV }, {}), true);
assert.equal(V.embedded({ userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) QtWebEngine/6.8.0 Chrome/122.0 Safari/537.36" }, {}), true);
assert.equal(V.embedded({ userAgent: "Mozilla/5.0 (Linux; Android 16; Pixel 9a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36" }, {}), false);
assert.equal(V.embedded({ userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/157.0 Safari/537.36" }, { Capacitor: { isNativePlatform: () => true } }), true);
assert.equal(V.embedded({ userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/157.0 Safari/537.36" }, {}), false);

// a post keeps a voice note only whole: its id, a waveform, a known kind of audio
const base = { id: "pmxjg9gxx", items: [P.waveItem(), P.textItem("hi")] };
const voice = { id: "vmxjg9abc", ms: 12_345, peaks: s, mime: "audio/webm;codecs=opus", words: "Give me time." };
const kept = P.normalize({ ...base, voice });
assert.deepEqual(kept.voice, voice);
assert.equal(kept.items[0].k, "wave");
assert.equal(P.normalize({ ...base, voice: { ...voice, ms: 1e9 } }).voice.ms, V.MAX_MS);
assert.equal(P.normalize({ ...base, voice: { ...voice, mime: "text/html" } }).voice.mime, "audio/webm");
assert.equal(P.normalize({ ...base, voice: { ...voice, words: "x".repeat(5000) } }).voice.words.length, P.MAX_WORDS);
for (const bad of [{ ...voice, id: "../x" }, { ...voice, peaks: "<script>" }, { ...voice, peaks: "" }, null, "v1"]) {
  const p = P.normalize({ ...base, voice: bad });
  assert.equal(p.voice, undefined);
  assert.ok(!p.items.some(i => i.k === "wave"), "a waveform without its sound is dropped");
}

// on the square: one bar per step, inside the item, mirrored about its middle
const face = F.normalize(null, "sam"), measure = (t, font) => t.length * 0.6 * Number(/(\d+)px/.exec(font)[1]);
const L = P.layout(kept, { face, handle: "sam" }, measure), w = kept.items[0];
const bars = L.ops.filter(o => o.k === "rect").slice(1);
assert.ok(bars.length > 20);
for (const b of bars) {
  assert.ok(b.x >= w.x && b.x + b.w <= w.x + w.w + 1 && b.y >= w.y - 1 && b.y + b.h <= w.y + w.h + 1, JSON.stringify(b));
  assert.ok(Math.abs(b.y + b.h / 2 - (w.y + w.h / 2)) <= 1);
}
assert.match(P.describe(kept, "sam"), /^A voice note, 0:12\. hi @sam/);
// a title: kept, tidied, bounded, and said first
const titled = P.normalize({ ...base, voice: { ...voice, title: "  Late   night\n blitz " + "x".repeat(99) } });
assert.equal(titled.voice.title.length, P.MAX_TITLE);
assert.ok(titled.voice.title.startsWith("Late night blitz x"));
assert.equal(P.normalize({ ...base, voice: { ...voice, title: 5 } }).voice.title, undefined);
assert.match(P.describe(P.normalize({ ...base, voice: { ...voice, title: "Blitz" } }), "sam"), /^A voice note, “Blitz”, 0:12\./);

console.log("voice_check ok");
