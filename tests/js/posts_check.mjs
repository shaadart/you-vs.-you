// Posts (posts.js) and profile links (cloud.js webLink): what is kept is bounded, a post's
// shapes stay where its items are, a measured card becomes items that can move, a pixel pen
// leaves no gaps, and only web addresses are ever published as links.
import assert from "node:assert/strict";
import * as P from "../../src/pco/play/static/app/posts.js";
import * as C from "../../src/pco/play/static/app/cards.js";
import * as F from "../../src/pco/play/static/app/face.js";
import { webLink } from "../../src/pco/play/static/app/cloud.js";

const measure = (t, font) => t.length * 0.6 * Number(/(\d+(?:\.\d+)?)px/.exec(font)[1]);
const face = F.normalize(null, "sam");
const ctx = { face, handle: "sam", rating: 1500 };

// keeping: junk is dropped, numbers are clamped, text and points are capped
assert.equal(P.normalize(null), null);
assert.equal(P.normalize({ id: "x", items: [] }), null);
const kept = P.normalize({ id: "pabc123", made: 5, bg: "neon", sign: false, items: [
  { k: "text", t: "a".repeat(999), kind: "comic", size: 9999, x: -1e9, y: "1", w: 5, color: "red", align: "justify" },
  { k: "text", t: "   " },
  { k: "sticker", s: "face", x: 540, y: 540, size: 1 },
  { k: "sticker", s: "nope" },
  { k: "bar", x: 0, y: 0, w: 99999, h: 0 },
  { k: "stroke", pts: Array(30000).fill(500), w: 999, color: "accent", pixel: 1 },
  { k: "stroke", pts: [1] },
  { k: "script", src: "x" }] });
assert.equal(kept.bg, "own");
assert.equal(kept.sign, false);
assert.deepEqual(kept.items.map(i => i.k), ["text", "sticker", "bar", "stroke"]);
const [t0, s0, b0, k0] = kept.items;
assert.equal(t0.t.length, P.MAX_TEXT);
assert.deepEqual([t0.kind, t0.size, t0.x, t0.y, t0.w, t0.color, t0.align], ["serif", 420, -540, 380, 120, "fg", "left"]);
assert.equal(s0.size, 48);
assert.deepEqual([b0.w, b0.h], [1080, 4]);
assert.equal(k0.pts.length, P.MAX_POINTS * 2);
assert.equal(k0.w, 120);
assert.equal(k0.pixel, true);
assert.equal(P.normalize({ id: "pabc123", items: Array(99).fill({ k: "sticker", s: "face" }) }).items.length, P.MAX_ITEMS);

// laying out: one box per item, in order; text wraps inside its box; the square comes first
const post = { ...P.blank(1), items: [
  { ...P.textItem("Fast, stubborn, and fond of an early h4 in every game I play.", "serif"), w: 600 },
  P.stickerItem("framed"), P.stickerItem("eyes"), P.stickerItem("mark"), P.stickerItem("rating"), P.stickerItem("rule"),
  { k: "stroke", pts: [100, 100, 200, 150, 300, 120], w: 20, color: "accent", pixel: false }] };
for (const bg of C.SCHEMES.map(s => s[0])) {
  const L = P.layout({ ...post, bg }, ctx, measure);
  assert.equal(L.boxes.length, post.items.length);
  assert.deepEqual(L.ops[0], { k: "rect", x: 0, y: 0, w: P.SIZE, h: P.SIZE, fill: L.colours.bg });
  const text = L.ops.find(o => o.k === "text");
  assert.ok(text.lines.length > 1, "long words wrap");
  for (const l of text.lines) assert.ok(measure(l, text.font) <= 600, l);
  // every text op on the square reads on its ground (soft ink keeps 4.5:1 only as full ink; checked in cards_check)
  for (const o of L.ops.filter(o => o.k === "text" && o.fill.length === 7)) assert.ok(F.contrast(o.fill, L.colours.bg) >= 4.5, `${bg} ${o.lines}`);
}
// a sticker sits centred on its point; the rating says the measured number, never a made-up one
const L = P.layout(post, ctx, measure);
const fb = L.boxes[1];
assert.ok(Math.abs(fb.x + fb.w / 2 - 540) < 1 && Math.abs(fb.y + fb.h / 2 - 540) < 40);
assert.ok(L.ops.some(o => o.k === "text" && o.lines[0] === "RATING 1500"));
assert.ok(P.layout(post, { ...ctx, rating: 0 }, measure).ops.some(o => o.k === "text" && o.lines[0] === "RATING –"));
// signed: the handle and the wordmark; unsigned: neither
// (the framed sticker carries the handle too)
const handles = ops => ops.filter(o => o.k === "text" && o.lines[0] === "@sam").length;
assert.equal(handles(L.ops), 2);
assert.equal(handles(P.layout({ ...post, sign: false }, ctx, measure).ops), 1);
// a word too wide for its box breaks instead of spilling out
const long = P.layout({ ...P.blank(), items: [{ ...P.textItem("Supercalifragilisticexpialidocious", "pixel"), w: 200, size: 60 }] }, ctx, measure);
for (const l of long.ops[1].lines) assert.ok(measure(l, long.ops[1].font) <= 200, l);

// touching: the topmost item wins; moving and scaling keep items whole
assert.equal(P.hit(L.boxes, 540, 540), 5);  // the rule, the last thing laid across the middle
assert.equal(P.hit(L.boxes, 5, 1075), -1);
const it = structuredClone(post.items[6]);
P.move(it, 10, -10);
assert.deepEqual(it.pts, [110, 90, 210, 140, 310, 110]);
const tx = P.textItem("hi", "serif"), box = { x: tx.x, y: tx.y, w: tx.w, h: tx.size };
P.scale(tx, 100, box);
assert.equal(tx.size, 420);
P.scale(tx, 0.0001, box);
assert.equal(tx.size, 18);

// a new thing goes where it covers nothing, when there is room; on an empty square, the middle
assert.deepEqual(P.freeSpot([], 300, 300), [540, 540]);
const [fx, fy] = P.freeSpot([{ x: 64, y: 400, w: 952, h: 200 }], 300, 300);
assert.ok(fy + 150 <= 400 || fy - 150 >= 600, `${fx},${fy} clear of the words`);

// a pixel pen: every cell between two points, each touching the last
const cells = P.cellsBetween(0, 0, 500, 230, 36);
for (let i = 2; i < cells.length; i += 2) {
  assert.ok(Math.abs(cells[i] - cells[i - 2]) <= 36 && Math.abs(cells[i + 1] - cells[i - 1]) <= 36);
}
assert.deepEqual(cells.slice(-2), [Math.floor(500 / 36) * 36 + 18, Math.floor(230 / 36) * 36 + 18]);

// a measured card becomes a post: its face, bar and words, but not its signature
for (const [layout] of C.LAYOUTS) for (const [scheme] of C.SCHEMES) {
  const card = { id: "castle:1", title: "Late castler", line: "I often delay castling.", fact: "MEASURED HABIT" };
  const ops = C.build(card, { layout, scheme, face, handle: "sam" }, measure);
  const p = P.fromCard(ops, { scheme, colours: C.colours(scheme, face), measure });
  assert.equal(p.bg, scheme);
  assert.ok(p.items.some(i => i.k === "sticker" && i.s === "face"), layout);
  assert.ok(p.items.some(i => i.k === "text" && i.t.includes("delay")), layout);
  assert.ok(!p.items.some(i => i.k === "text" && /@sam|you vs\./.test(i.t)), `${layout}: the signature stays the post's own`);
  assert.deepEqual(P.normalize(p).items.length, p.items.length, `${layout}: a card's post survives keeping`);
  // and it wraps line for line as the card did
  const cardLines = ops.filter(o => o.k === "text").slice(0, p.items.filter(i => i.k === "text").length).map(o => o.lines.length);
  const postLines = P.layout(p, { face, handle: "sam" }, measure).ops.filter(o => o.k === "text").slice(0, cardLines.length).map(o => o.lines.length);
  assert.deepEqual(postLines, cardLines, `${layout} ${scheme}`);
}

// posted is posted: a post keeps the face and colours it was made with
const posted = { ...P.blank(1765500000000), items: [P.stickerItem("face")], face: P.freeze(face) };
const other = { ...face, ink: "#000000", ground: "#ffffff", accent: "#ff0000", px: undefined, parts: { ...face.parts, hair: "none" } };
const before = JSON.stringify(P.layout(posted, { ...ctx, face }, measure).ops);
assert.equal(JSON.stringify(P.layout(posted, { ...ctx, face: other }, measure).ops), before);
assert.deepEqual(P.normalize(posted).face, posted.face);
assert.equal(P.normalize({ ...posted, face: { ink: "red", ground: "#fff", accent: "#000", px: "x" } }).face, undefined);
assert.equal(P.frozen({ ink: "#111111", ground: "#eeeeee", accent: "#cc0000", px: "nope" }), null);

// guides: thirds, golden cuts, the board's squares; snapping lands an edge or centre on a line
assert.deepEqual(P.guideLines("thirds"), [360, 720]);
assert.deepEqual(P.guideLines("golden").map(Math.round), [413, 667]);
assert.equal(P.guideLines("squares").length, 7);
assert.deepEqual(P.guideLines("off"), []);
assert.deepEqual(P.snap({ x: 350, y: 10, w: 100, h: 100 }, [360, 720]), { dx: 10, dy: 0, x: 360, y: null });
assert.deepEqual(P.snap({ x: 100, y: 485, w: 100, h: 100 }, []), { dx: 0, dy: 5, x: null, y: 540 });  // the middle, always
assert.deepEqual(P.snap({ x: 100, y: 100, w: 100, h: 100 }, [360]), { dx: 0, dy: 0, x: null, y: null });

// alt text: the words, then who made it
assert.equal(P.describe({ items: [{ k: "text", t: "Fast\nand stubborn." }] }, "sam"), "Fast and stubborn. @sam on You vs. You");
assert.equal(P.describe({ items: [{ k: "stroke" }] }), "A drawing. You vs. You");

// links: a scheme is added, only http(s) is kept, nothing that could run or hide
assert.equal(webLink("lichess.org/@/sam"), "https://lichess.org/@/sam");
assert.equal(webLink(" https://sam.dev "), "https://sam.dev/");
assert.equal(webLink("http://sam.dev/a?b=1#c"), "http://sam.dev/a?b=1#c");
for (const bad of ["javascript:alert(1)", "data:text/html,x", "ftp://sam.dev", "https://user:pw@sam.dev", "localhost",
  "sam dev.com", "", "x".repeat(201) + ".com", "mailto:sam@sam.dev", "//", "https://"]) assert.equal(webLink(bad), "", bad);

console.log("posts_check ok");
