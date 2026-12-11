// Posts: squares a person makes on their own page. Words they write, lines they draw with a
// finger, stickers cut from their own face, on the colours their face chose. A post is kept as
// a short list of items, not as pixels, so it stays sharp at any size, follows the face when
// the face changes, and is small enough to publish later. Pure: no DOM.
import * as F from "./face.js";
import * as C from "./cards.js";
import * as V from "./voice.js";

export const SIZE = C.SIZE;
export const MAX_ITEMS = 40, MAX_POINTS = 12000, MAX_TEXT = 280, MAX_POSTS = 60;
export const KINDS = [["serif", "Serif"], ["pixel", "Pixel"], ["mono", "Mono"]];
export const PENS = [["s", "Fine", 8], ["m", "Marker", 20], ["l", "Thick", 40]];
// a pixel pen paints whole cells on a grid, as the faces are drawn
export const CELLS = { s: 18, m: 36, l: 54 };
export const COLOURS = ["fg", "accent", "soft", "bg"];
const ALIGNS = ["left", "center", "right"];
export const STICKERS = [["face", "Your face"], ["cutout", "Cut out"], ["framed", "Framed"], ["close", "Close up"],
  ["eyes", "Eyes"], ["mark", "you vs. you"], ["rating", "Rating"], ["rule", "Rule"]];
// sticker art: [columns, rows] of the face it shows, and its share of a width
const CROPS = { face: [0, 0, 32, 32], cutout: [0, 0, 32, 32], framed: [0, 0, 32, 32], close: [5, 3, 22, 22], eyes: [6, 10, 20, 8] };

/* ------------------------------------------------------------ making */
export const newId = (now = Date.now()) => "p" + now.toString(36);
export function blank(now = Date.now()) {
  return { v: 1, id: newId(now), made: now, bg: "own", sign: true, items: [] };
}
export function textItem(t = "", kind = "serif") {
  return { k: "text", t, kind, size: kind === "pixel" ? 96 : kind === "mono" ? 40 : 72, x: 120, y: 380, w: 840, color: "fg", align: "left" };
}
export function stickerItem(s) {
  if (s === "rule") return { k: "bar", x: 240, y: 535, w: 600, h: 12, color: "accent" };
  const size = s === "mark" || s === "rating" ? 440 : s === "eyes" ? 560 : s === "framed" ? 288 : 320;
  return { k: "sticker", s, x: SIZE / 2, y: SIZE / 2, size };
}

/* ------------------------------------------------------------ keeping */
const num = (v, lo, hi, d) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const SCHEMES = C.SCHEMES.map(s => s[0]);
// A post read from storage or from the cloud: keep only what is known and bounded.
export function normalize(p) {
  if (!p || typeof p !== "object" || !Array.isArray(p.items)) return null;
  const id = typeof p.id === "string" && /^p[0-9a-z]{4,14}$/.test(p.id) ? p.id : null;
  if (!id) return null;
  const items = [];
  let points = 0;
  for (const it of p.items.slice(0, MAX_ITEMS)) {
    if (!it || typeof it !== "object") continue;
    const color = pick(it.color, COLOURS, "fg");
    if (it.k === "text" && typeof it.t === "string" && it.t.trim()) {
      items.push({ k: "text", t: it.t.slice(0, MAX_TEXT), kind: pick(it.kind, KINDS.map(k => k[0]), "serif"),
        size: num(it.size, 18, 420, 72), x: num(it.x, -540, 1620, 120), y: num(it.y, -540, 1620, 380),
        w: num(it.w, 120, 1080, 840), color, align: pick(it.align, ALIGNS, "left"),
        ...(it.lh ? { lh: Math.max(0.8, Math.min(1.6, Number(it.lh) || 1.15)) } : {}),
        ...(it.track ? { track: num(it.track, 0, 12, 0) } : {}) });
    } else if (it.k === "sticker" && STICKERS.some(s => s[0] === it.s) && it.s !== "rule") {
      items.push({ k: "sticker", s: it.s, x: num(it.x, -540, 1620, 540), y: num(it.y, -540, 1620, 540), size: num(it.size, 48, 1080, 384) });
    } else if (it.k === "wave") {
      items.push({ k: "wave", x: num(it.x, -540, 1620, 88), y: num(it.y, -540, 1620, 440), w: num(it.w, 120, 1080, 904), h: num(it.h, 24, 1080, 200), color });
    } else if (it.k === "bar") {
      items.push({ k: "bar", x: num(it.x, -540, 1620, 240), y: num(it.y, -540, 1620, 535), w: num(it.w, 8, 1080, 600), h: num(it.h, 4, 1080, 12), color });
    } else if (it.k === "stroke" && Array.isArray(it.pts) && it.pts.length >= 2) {
      const pts = it.pts.slice(0, (MAX_POINTS - points) * 2 & ~1).map(v => num(v, -540, 1620, 0));
      if (pts.length < 2) continue;
      points += pts.length / 2;
      items.push({ k: "stroke", pts, w: num(it.w, 2, 120, 20), color, pixel: !!it.pixel });
    }
  }
  const face = frozen(p.face), voice = voiceOf(p.voice);
  // a waveform means nothing without its sound
  const kept = voice ? items : items.filter(i => i.k !== "wave");
  return { v: 1, id, made: num(p.made, 0, 8.64e15, 0), bg: pick(p.bg, SCHEMES, "own"), sign: p.sign !== false, items: kept,
    ...(face ? { face } : {}), ...(voice ? { voice } : {}) };
}
// A voice note: which sound (kept apart, voice.js), how long, its waveform, its words.
export const MAX_WORDS = 1200, MAX_TITLE = 60;
export function voiceOf(v) {
  if (!v || typeof v !== "object" || typeof v.id !== "string" || !/^v[0-9a-z]{4,14}$/.test(v.id)) return null;
  if (typeof v.peaks !== "string" || !V.PEAKS.test(v.peaks) || !v.peaks.length) return null;
  const mime = typeof v.mime === "string" && /^audio\/[a-z0-9.+-]+(;\s?codecs="?[a-z0-9.]+"?)?$/i.test(v.mime) ? v.mime : "audio/webm";
  const title = typeof v.title === "string" ? v.title.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE) : "";
  return { id: v.id, ms: num(v.ms, 0, V.MAX_MS, 0), peaks: v.peaks, mime, words: typeof v.words === "string" ? v.words.slice(0, MAX_WORDS) : "",
    ...(title ? { title } : {}) };
}
export const waveItem = () => ({ k: "wave", x: 88, y: 440, w: 904, h: 200, color: "fg" });
// A posted post keeps the face it was made with: its three colours and its pixels, so changing
// your face or your accent later never repaints what you already posted.
const HEX = /^#[0-9a-f]{6}$/i;
export function frozen(f) {
  if (!f || typeof f !== "object" || ![f.ink, f.ground, f.accent].every(c => typeof c === "string" && HEX.test(c))) return null;
  if (typeof f.px !== "string" || !F.decode(f.px)) return null;
  return { ink: f.ink, ground: f.ground, accent: f.accent, px: f.px };
}
export const freeze = face => ({ ink: face.ink, ground: face.ground, accent: face.accent, px: F.encode(F.grid(face)) });
export const points = post => post.items.reduce((a, it) => a + (it.k === "stroke" ? it.pts.length / 2 : 0), 0);

/* ------------------------------------------------------------ the words */
function wrapText(t, font, maxW, measure, track = 0) {
  const m = s => measure(s, font) + track * s.length, out = [];
  for (const para of String(t).split("\n")) {
    let cur = "";
    for (const word of para.split(/ +/)) {
      if (!word) continue;
      const next = cur ? `${cur} ${word}` : word;
      if (m(next) <= maxW) { cur = next; continue; }
      if (cur) out.push(cur);
      cur = "";
      // a word wider than the box breaks where it must
      let w = word;
      while (m(w) > maxW && w.length > 1) {
        let k = w.length - 1;
        while (k > 1 && m(w.slice(0, k)) > maxW) k--;
        out.push(w.slice(0, k)); w = w.slice(k);
      }
      cur = w;
    }
    out.push(cur);
  }
  return out;
}
const LH = { serif: 1.18, pixel: 0.98, mono: 1.3 };
const ASCENT = { serif: 0.8, pixel: 0.74, mono: 0.76 };

/* ------------------------------------------------------------ laying out */
// ctx: { face, handle, rating }. Returns the shapes to paint and each item's box, in order.
export function layout(post, { face: live, handle = "", rating = 0 }, measure) {
  const face = post.face || live, c = C.colours(post.bg, face), fill = k => ({ fg: c.fg, accent: c.accent, soft: c.fg + "b8", bg: c.bg })[k] || c.fg;
  const ops = [{ k: "rect", x: 0, y: 0, w: SIZE, h: SIZE, fill: c.bg }], boxes = [];
  for (const it of post.items) {
    if (it.k === "text") {
      const font = C.FONTS[it.kind](it.size), lh = it.lh || LH[it.kind], track = it.track || 0;
      const lines = wrapText(it.t, font, it.w, measure, track);
      const ax = it.align === "center" ? it.x + it.w / 2 : it.align === "right" ? it.x + it.w : it.x;
      ops.push({ k: "text", lines, font, size: it.size, x: ax, y: it.y + it.size * ASCENT[it.kind], fill: fill(it.color), lh, align: it.align, track });
      boxes.push({ x: it.x, y: it.y, w: it.w, h: Math.max(it.size, (lines.length - 1) * it.size * lh + it.size * 1.02) });
    } else if (it.k === "sticker") {
      const s = sticker(it, c, face, { handle, rating }, measure);
      ops.push(...s.ops); boxes.push(s.box);
    } else if (it.k === "wave") {
      // the note's shape, bar by bar, mirrored about its middle as a recorder draws it
      const levels = V.decodePeaks(post.voice && post.voice.peaks), bar = Math.max(4, Math.round(it.h / 22)), step = bar * 1.75;
      const n = Math.max(1, Math.floor((it.w + step - bar) / step)), mid = it.y + it.h / 2;
      V.resample(levels, n).forEach((v, i) => {
        const hh = Math.max(bar / 2, v * it.h / 2);
        ops.push({ k: "rect", x: Math.round(it.x + i * step), y: Math.round(mid - hh), w: bar, h: Math.round(hh * 2), fill: fill(it.color) });
      });
      boxes.push({ x: it.x, y: it.y, w: it.w, h: it.h });
    } else if (it.k === "bar") {
      ops.push({ k: "rect", x: it.x, y: it.y, w: it.w, h: it.h, fill: fill(it.color) });
      boxes.push({ x: it.x, y: it.y - 12, w: it.w, h: it.h + 24 });
    } else if (it.k === "stroke") {
      ops.push({ k: "stroke", pts: it.pts, w: it.w, fill: fill(it.color), pixel: it.pixel });
      boxes.push(strokeBox(it));
    }
  }
  if (post.sign) ops.push(...signature(c, handle, measure));
  return { ops, boxes, colours: c };
}
export function strokeBox(it) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < it.pts.length; i += 2) {
    x0 = Math.min(x0, it.pts[i]); x1 = Math.max(x1, it.pts[i]);
    y0 = Math.min(y0, it.pts[i + 1]); y1 = Math.max(y1, it.pts[i + 1]);
  }
  const r = it.w / 2;
  return { x: x0 - r, y: y0 - r, w: x1 - x0 + it.w, h: y1 - y0 + it.w };
}
// The handle on the left, the wordmark on the right, as every card signs itself.
function signature(c, handle, measure) {
  const P = 88, y = SIZE - P + 6, soft = c.fg + "b8", ops = [];
  if (handle) ops.push({ k: "text", lines: [`@${handle}`], font: C.FONTS.mono(26), size: 26, x: P, y, fill: soft, lh: 1, align: "left" });
  const you = C.FONTS.pixel(30), vs = C.FONTS.mono(26), yw = measure("you", you);
  ops.push({ k: "text", lines: ["you"], font: you, size: 30, x: SIZE - P, y, fill: c.fg, lh: 1, align: "right" });
  ops.push({ k: "text", lines: ["you vs."], font: vs, size: 26, x: SIZE - P - yw - measure(" ", vs), y, fill: soft, lh: 1, align: "right" });
  return ops;
}

/* ------------------------------------------------------------ stickers */
// Every sticker is cut from the person's own face, or says something measured about them.
function sticker(it, c, face, { handle, rating }, measure) {
  const { x, y, size } = it;
  if (it.s === "mark" || it.s === "rating") {
    const words = it.s === "mark" ? null : `RATING ${rating || "–"}`;
    const k = size / 520, ops = [];
    if (words) {
      const font = C.FONTS.mono(Math.round(44 * k)), w = measure(words, font) + 4 * k * words.length, h = 96 * k;
      const bx = x - w / 2 - 28 * k, by = y - h / 2;
      ops.push({ k: "frame", x: bx, y: by, w: w + 56 * k, h, lw: Math.max(2, 3 * k), fill: c.fg });
      ops.push({ k: "text", lines: [words], font, size: 44 * k, x, y: y + 16 * k, fill: c.fg, lh: 1, align: "center", track: 4 * k });
      return { ops, box: { x: bx, y: by, w: w + 56 * k, h } };
    }
    const you = C.FONTS.pixel(Math.round(120 * k)), vs = C.FONTS.mono(Math.round(92 * k));
    const yw = measure("you", you), vw = measure("you vs. ", vs), w = yw + vw, left = x - w / 2;
    ops.push({ k: "text", lines: ["you vs."], font: vs, size: 92 * k, x: left, y: y + 36 * k, fill: c.fg + "b8", lh: 1, align: "left" });
    ops.push({ k: "text", lines: ["you"], font: you, size: 120 * k, x: left + vw, y: y + 36 * k, fill: c.fg, lh: 1, align: "left" });
    return { ops, box: { x: left - 12, y: y - 72 * k, w: w + 24, h: 132 * k } };
  }
  const [, , cw, ch] = CROPS[it.s], u = size / cw, w = size, h = ch * u, left = x - w / 2, top = y - h / 2;
  const ops = [{ k: "cells", x: left, y: top, u, crop: CROPS[it.s], face, cut: it.s === "cutout" || it.s === "eyes" }];
  if (it.s === "framed") {
    const pad = 18 * (size / 384), lw = Math.max(2, 2 * (size / 384));
    ops.push({ k: "frame", x: left - pad, y: top - pad, w: w + 2 * pad, h: h + 2 * pad, lw, fill: c.fg });
    if (handle) {
      const fs = Math.round(30 * (size / 384));
      ops.push({ k: "text", lines: [`@${handle}`], font: C.FONTS.mono(fs), size: fs, x, y: top + h + pad + fs * 1.6, fill: c.fg, lh: 1, align: "center" });
      return { ops, box: { x: left - pad, y: top - pad, w: w + 2 * pad, h: h + 2 * pad + fs * 1.9 } };
    }
    return { ops, box: { x: left - pad, y: top - pad, w: w + 2 * pad, h: h + 2 * pad } };
  }
  return { ops, box: { x: left, y: top, w, h } };
}

/* ------------------------------------------------------------ painting */
export function paint(ctx, ops, k = 1) {
  ctx.save();
  ctx.scale(k, k);
  for (const o of ops) {
    if (o.k === "stroke") paintStroke(ctx, o);
    else if (o.k === "cells") paintCells(ctx, o);
    else if (o.k === "frame") { ctx.strokeStyle = o.fill; ctx.lineWidth = o.lw; ctx.strokeRect(o.x + o.lw / 2, o.y + o.lw / 2, o.w - o.lw, o.h - o.lw); }
    else C.paint(ctx, [o]);
  }
  ctx.restore();
}
function paintStroke(ctx, { pts, w, fill, pixel }) {
  ctx.fillStyle = ctx.strokeStyle = fill;
  if (pixel) { for (let i = 0; i < pts.length; i += 2) ctx.fillRect(pts[i] - w / 2, pts[i + 1] - w / 2, w, w); return; }
  ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (pts.length === 2) { ctx.beginPath(); ctx.arc(pts[0], pts[1], w / 2, 0, Math.PI * 2); ctx.fill(); return; }
  // through the midpoints: a finger's line, smoothed without moving its ends
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length - 2; i += 2) ctx.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
  ctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
  ctx.stroke();
}
function paintCells(ctx, { x, y, u, crop: [cx, cy, cw, ch], face, cut }) {
  const g = F.grid(face), fills = [face.ground, face.ink, face.accent];
  if (!cut) { ctx.fillStyle = fills[0]; ctx.fillRect(x, y, cw * u, ch * u); }
  for (let r = 0; r < ch; r++) for (let c = 0; c < cw;) {
    const v = g[(cy + r) * F.N + cx + c];
    let e = c + 1;
    while (e < cw && g[(cy + r) * F.N + cx + e] === v) e++;
    // whole pixels, a hair wide, so no seams show between cells
    if (v) { ctx.fillStyle = fills[v]; ctx.fillRect(Math.floor(x + c * u), Math.floor(y + r * u), Math.ceil((e - c) * u) + 1, Math.ceil(u) + 1); }
    c = e;
  }
}

/* ------------------------------------------------------------ touching */
// The topmost item under a point, with a margin so thin things can be caught by a finger.
export function hit(boxes, x, y, pad = 18) {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) return i;
  }
  return -1;
}
/* ------------------------------------------------------------ guides */
// Lines to design against, faint behind whatever is moving: the rule of thirds, the golden
// section (1 : 1.618 from either edge), or the board's own eight squares. The middle is always
// there to snap to, drawn or not.
export const GUIDES = [["thirds", "Thirds"], ["golden", "Golden"], ["squares", "Squares"], ["off", "Off"]];
const PHI = (3 - Math.sqrt(5)) / 2;  // 0.382: the short part of a golden cut
export function guideLines(kind) {
  if (kind === "thirds") return [SIZE / 3, SIZE * 2 / 3];
  if (kind === "golden") return [SIZE * PHI, SIZE * (1 - PHI)];
  if (kind === "squares") return [1, 2, 3, 4, 5, 6, 7].map(k => k * SIZE / 8);
  return [];
}
// How far to nudge a box so an edge or its centre lands on a line within `tol`; which lines it
// landed on, to light them. One axis at a time, the nearest line winning.
export function snap(box, lines, tol = 14) {
  const all = [...lines, SIZE / 2];
  const axis = (start, size) => {
    let best = null;
    for (const p of [start, start + size / 2, start + size]) for (const l of all) {
      const d = l - p;
      if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best[0]))) best = [d, l];
    }
    return best || [0, null];
  };
  const [dx, lx] = axis(box.x, box.w), [dy, ly] = axis(box.y, box.h);
  return { dx, dy, x: lx, y: ly };
}

// Where a new thing of this size covers the least of what is already there, kept inside the
// margins; between equal spots, the one nearest the middle. A sticker never lands on the words.
export const SIGN_BOX = { x: 64, y: 940, w: 952, h: 90 };
export function freeSpot(boxes, w, h, margin = 64) {
  const lo = v => Math.min(SIZE / 2, margin + v / 2), hi = v => Math.max(SIZE / 2, SIZE - margin - v / 2);
  let best = [SIZE / 2, SIZE / 2], least = Infinity;
  const steps = v => { const out = []; for (let c = SIZE / 2; c >= lo(v); c -= 24) out.push(c); for (let c = SIZE / 2 + 24; c <= hi(v); c += 24) out.push(c); return out; };
  for (const cy of steps(h)) for (const cx of steps(w)) {
    const x0 = cx - w / 2, y0 = cy - h / 2;
    let over = 0;
    for (const b of boxes) over += Math.max(0, Math.min(x0 + w, b.x + b.w) - Math.max(x0, b.x)) * Math.max(0, Math.min(y0 + h, b.y + b.h) - Math.max(y0, b.y));
    const cost = over + Math.hypot(cx - SIZE / 2, cy - SIZE / 2) * 40;
    if (cost < least) { least = cost; best = [Math.round(cx), Math.round(cy)]; }
  }
  return best;
}
export function move(it, dx, dy) {
  if (it.k === "stroke") it.pts = it.pts.map((v, i) => Math.round(v + (i % 2 ? dy : dx)));
  else { it.x = Math.round(it.x + dx); it.y = Math.round(it.y + dy); }
}
// Bigger or smaller about the item's own centre.
export function scale(it, f, box) {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  if (it.k === "text") {
    const size = Math.max(18, Math.min(420, it.size * f)), g = size / it.size;
    it.size = Math.round(size); it.w = Math.round(Math.max(120, Math.min(1080, it.w * g)));
    it.x = Math.round(cx - (cx - it.x) * g); it.y = Math.round(cy - (cy - it.y) * g);
  } else if (it.k === "sticker") it.size = Math.round(Math.max(48, Math.min(1080, it.size * f)));
  else if (it.k === "wave") {
    const w = Math.max(120, Math.min(1080, it.w * f)), g = w / it.w;
    it.w = Math.round(w); it.h = Math.round(Math.max(24, Math.min(1080, it.h * g))); it.x = Math.round(cx - it.w / 2); it.y = Math.round(cy - it.h / 2);
  }
  else if (it.k === "bar") {
    const w = Math.max(8, Math.min(1080, it.w * f)), g = w / it.w;
    it.w = Math.round(w); it.h = Math.round(Math.max(4, it.h * g)); it.x = Math.round(cx - it.w / 2); it.y = Math.round(cy - it.h / 2);
  } else if (it.k === "stroke") {
    it.pts = it.pts.map((v, i) => Math.round((i % 2 ? cy : cx) + (v - (i % 2 ? cy : cx)) * f));
    it.w = Math.max(2, Math.min(120, Math.round(it.w * f)));
  }
}
// A pixel pen's line: the cells between two points, so a fast finger leaves no gaps.
export function cellsBetween(x0, y0, x1, y1, u) {
  let a = Math.floor(x0 / u), b = Math.floor(y0 / u);
  const c = Math.floor(x1 / u), d = Math.floor(y1 / u), dx = Math.abs(c - a), dy = -Math.abs(d - b);
  const sx = a < c ? 1 : -1, sy = b < d ? 1 : -1, out = [];
  let err = dx + dy;
  for (;;) {
    out.push(a * u + u / 2, b * u + u / 2);
    if (a === c && b === d) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; a += sx; }
    if (e2 <= dx) { err += dx; b += sy; }
  }
  return out;
}

/* ------------------------------------------------------------ from a measured card */
// A measured card becomes a post you can change: its words, face and bar as items.
export function fromCard(ops, { scheme = "own", colours, measure, now = Date.now() }) {
  const post = { ...blank(now), bg: scheme };
  const body = ops.slice(1), texts = body.filter(o => o.k === "text");
  const foot = new Set(texts.slice(-(texts.length >= 3 && /^@/.test(texts[texts.length - 3].lines[0]) ? 3 : 2)));
  for (const o of body) {
    if (foot.has(o)) continue;
    if (o.k === "face") post.items.push({ k: "sticker", s: "face", x: Math.round(o.x + o.s / 2), y: Math.round(o.y + o.s / 2), size: Math.round(o.s) });
    else if (o.k === "rect") post.items.push({ k: "bar", x: Math.round(o.x), y: Math.round(o.y), w: Math.round(o.w), h: Math.round(o.h), color: "accent" });
    else if (o.k === "text") {
      const kind = /Pixel/.test(o.font) ? "pixel" : /Newsreader/.test(o.font) ? "serif" : "mono";
      // as wide as its widest line, letter spacing included, so it wraps exactly as the card did
      const w = Math.ceil(Math.max(...o.lines.map(l => measure(l, o.font) + (o.track || 0) * l.length), 0)), width = Math.min(1080, Math.max(120, w + 8));
      const x = o.align === "center" ? o.x - width / 2 : o.align === "right" ? o.x - width : o.x;
      const color = o.fill === colours.accent && colours.accent !== colours.fg ? "accent" : o.fill.length === 9 ? "soft" : "fg";
      post.items.push({ k: "text", t: o.lines.join("\n"), kind, size: Math.round(o.size), x: Math.round(x),
        y: Math.round(o.y - o.size * ASCENT[kind]), w: Math.round(width), color, align: o.align || "left",
        ...(o.lh ? { lh: o.lh } : {}), ...(o.track ? { track: o.track } : {}) });
    }
  }
  return post;
}

// What a screen reader hears, and an embedded post's alt text.
export function describe(post, handle = "") {
  const words = post.items.filter(i => i.k === "text").map(i => i.t.replace(/\s+/g, " ").trim()).join(" ");
  const drawn = post.items.some(i => i.k === "stroke"), faces = post.items.some(i => i.k === "sticker");
  const voice = post.voice ? `A voice note${post.voice.title ? `, “${post.voice.title}”` : ""}, ${V.clock(post.voice.ms)}.` : "";
  const what = [voice, words, drawn ? "A drawing." : "", faces && !words && !voice ? "Their face." : ""].filter(Boolean).join(" ");
  return `${what || "A post."} ${handle ? `@${handle} on You vs. You` : "You vs. You"}`.trim();
}
