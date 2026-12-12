// Cards: what your games measured about you, as square pictures to keep, post or put on a
// site. Each card is one measured thing (a trait from the server) in your own voice, dressed
// in your face: its pixels and its three colours. Pure: no DOM. `build` lays a card out as a
// list of shapes on a 1080 square; `paint` draws that list on any 2D canvas context.
import * as F from "./face.js";

export const SIZE = 1080;
const P = 88;  // the margin
export const LAYOUTS = [["plate", "Plate"], ["quote", "Quote"], ["poster", "Poster"], ["sticker", "Sticker"]];
export const SCHEMES = [["own", "Your colours"], ["night", "Night"], ["bright", "Bright"], ["paper", "Paper"]];

/* ------------------------------------------------------------ the words */
// The server speaks to the player ("You often delay castling."); a card is the player speaking.
export function firstPerson(line) {
  return String(line || "")
    .replace(/\bGive you\b/g, "Give me")
    .replace(/\b[Yy]ou are\b/g, "I am")
    .replace(/\bYour\b/g, "My").replace(/\byour\b/g, "my")
    .replace(/\bYou\b/g, "I").replace(/\byou\b/g, "I");
}
const count = v => Number(v || 0).toLocaleString("en-US");

// Every card the player can make: their name first, then each measured trait, strongest first.
export function cards(home, bio = "") {
  const h = home || {}, traits = Array.isArray(h.traits) ? h.traits : [];
  const facts = [h.games ? `${count(h.games)} GAMES` : "", h.rating ? `RATING ${h.rating}` : ""].filter(Boolean).join(" · ");
  const out = [{ id: "me", title: String(h.player || "you"), line: bio || "My chess, read from my own games.", fact: facts, name: true }];
  for (const t of traits) {
    if (!t || typeof t.id !== "string" || !t.title) continue;
    out.push({ id: t.id, title: String(t.title), line: firstPerson(t.line), fact: String(t.fact || "") });
  }
  return out;
}
// A new card's look, before the player picks one: the layouts take turns so a row of cards varies.
export function defaultStyle(index) { return { layout: LAYOUTS[index % LAYOUTS.length][0], scheme: "own" }; }
export function style(saved, index) {
  const d = defaultStyle(index), s = saved && typeof saved === "object" ? saved : {};
  return { layout: LAYOUTS.some(l => l[0] === s.layout) ? s.layout : d.layout,
    scheme: SCHEMES.some(c => c[0] === s.scheme) ? s.scheme : d.scheme };
}

/* ------------------------------------------------------------ the colours */
// Text always takes whichever of the candidates reads best on the ground (>= 4.5:1 when any does).
const PAPER = { bg: "#F3F0E9", fg: "#191816", accent: "#8A5A12" };
function best(bg, candidates) {
  return candidates.reduce((a, c) => (F.contrast(c, bg) > F.contrast(a, bg) ? c : a), candidates[0]);
}
export function colours(id, face) {
  const ink = face.ink, ground = face.ground, accent = face.accent;
  if (id === "night") return { bg: ink, fg: best(ink, [ground, "#FFFFFF"]), accent, plate: ground };
  if (id === "bright") {  // the accent as the ground, a shade deeper when no text reads on it
    let bg = accent;
    for (let k = 0.95; F.contrast(best(bg, [ink, "#191816", "#FFFFFF"]), bg) < 4.5 && k > 0.4; k -= 0.05) bg = shade(accent, k);
    const fg = best(bg, [ink, "#191816", "#FFFFFF"]);
    return { bg, fg, accent: fg, plate: ground };
  }
  if (id === "paper") return { ...PAPER, plate: ground };
  return { bg: ground, fg: best(ground, [ink, "#191816"]), accent, plate: ground };
}
const shade = (hex, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const soft = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, "0");

/* ------------------------------------------------------------ the type */
export const FONTS = {
  pixel: s => `500 ${s}px "Geist Pixel", "Plex Mono", monospace`,
  serif: s => `italic 400 ${s}px Newsreader, Georgia, serif`,
  mono: s => `500 ${s}px "Plex Mono", ui-monospace, monospace`,
};
// Greedy word wrap with `measure(text, font)`; a word wider than the line is a failure, so
// the caller tries the next size down.
function wrap(text, font, maxW, measure) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(next, font) <= maxW) cur = next;
    else { if (!cur || measure(w, font) > maxW) return null; lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function fit(text, kind, sizes, maxW, maxLines, measure, track = 0) {
  const m = (t, f) => measure(t, f) + track * t.length;
  for (const size of sizes) {
    const font = FONTS[kind](size), lines = wrap(text, font, maxW - track, m);
    if (lines && lines.length <= maxLines) return { size, lines, font, widths: lines.map(l => m(l, font)) };
  }
  const size = sizes[sizes.length - 1], font = FONTS[kind](size);
  return { size, lines: [clip(text, font, maxW, m)], font, widths: [maxW] };
}
function clip(text, font, maxW, m) {
  let t = String(text);
  while (t.length > 1 && m(t + "…", font) > maxW) t = t.slice(0, -1);
  return t === text ? t : t + "…";
}
const text = (f, x, y, fill, { lh = 1.12, align = "left", track = 0 } = {}) =>
  ({ k: "text", lines: f.lines, font: f.font, size: f.size, x, y, fill, lh, align, track });

/* ------------------------------------------------------------ the layouts */
// `y` of a text op is the first line's baseline. Pixel and mono caps sit at about .72 of the
// size above the baseline, Newsreader's x-height lower; the numbers below place them by eye.
export function build(card, { layout = "plate", scheme = "own", face, handle = "" }, measure) {
  const c = colours(scheme, face), ops = [{ k: "rect", x: 0, y: 0, w: SIZE, h: SIZE, fill: c.bg }];
  const W = SIZE - 2 * P, title = card.name ? card.title.toUpperCase() : card.title;
  const fact = fit(card.fact || " ", "mono", [26, 24, 22, 20], W, 1, measure, 3);
  const foot = () => {  // the handle on the left, the wordmark on the right, on one baseline
    const y = SIZE - P + 6;
    if (handle) ops.push(text(fit(`@${handle}`, "mono", [26, 22], W / 2, 1, measure), P, y, soft(c.fg, .72)));
    const you = fit("you", "pixel", [30], 200, 1, measure), vs = fit("you vs.", "mono", [26], 400, 1, measure);
    ops.push(text(you, SIZE - P, y, c.fg, { align: "right" }));
    ops.push(text(vs, SIZE - P - you.widths[0] - measure(" ", vs.font), y, soft(c.fg, .72), { align: "right" }));
  };

  if (layout === "quote") {
    ops.push(text({ lines: ["“"], font: FONTS.serif(400), size: 400 }, P - 18, P + 300, c.accent));
    const s = 5 * F.N, fy = SIZE - P - 64 - s;
    // the words centred between the quote mark and the face, as large as they fit
    const line = fit(card.line, "serif", [104, 94, 86, 78, 70, 62, 56, 50, 44], W, 5, measure);
    const block = (line.lines.length - 1) * line.size * 1.16 + line.size * 0.8, top = 396, bottom = fy - 56;
    ops.push(text(line, P, top + Math.max(0, (bottom - top - block) / 2) + line.size * 0.8, c.fg, { lh: 1.16 }));
    ops.push({ k: "face", x: P, y: fy, s, face });
    const t = fit(title, "pixel", [52, 46, 40, 34, 30], W - s - 36, 1, measure);
    ops.push(text(t, P + s + 36, fy + 62, c.fg));
    ops.push(text(fact, P + s + 36, fy + 122, soft(c.fg, .8), { track: 3 }));
    foot();
    return ops;
  }
  if (layout === "poster") {
    const t = fit(title.toUpperCase(), "pixel", [228, 200, 176, 154, 136, 120, 104, 92], W, 3, measure);
    ops.push(text(t, P - 6, P + t.size * 0.74, c.fg, { lh: 0.96 }));
    const barY = P + t.size * 0.74 + (t.lines.length - 1) * t.size * 0.96 + 46;
    ops.push({ k: "rect", x: P, y: barY, w: W, h: 16, fill: c.accent });
    const s = 8 * F.N, fx = SIZE - P - s, fy = SIZE - P - 64 - s;
    ops.push({ k: "face", x: fx, y: fy, s, face });
    const line = fit(card.line, "serif", [48, 44, 40, 36], W - s - 44, 4, measure);
    const lineY = fy + 20 + line.size * 0.8;
    ops.push(text(line, P, Math.max(lineY, barY + 60 + line.size * 0.8), c.fg, { lh: 1.2 }));
    ops.push(text(fit(card.fact || " ", "mono", [24, 22, 20, 18], W - s - 44, 1, measure, 3), P, fy + s - 6, soft(c.fg, .8), { track: 3 }));
    foot();
    return ops;
  }
  if (layout === "sticker") {
    const s = 15 * F.N, fx = (SIZE - s) / 2, fy = P - 16;
    ops.push({ k: "face", x: fx, y: fy, s, face });
    const t = fit(title, "pixel", [104, 92, 80, 70, 60, 52], W, 1, measure);
    const ty = fy + s + 56 + t.size * 0.74;
    ops.push(text(t, SIZE / 2, ty, c.fg, { align: "center" }));
    const line = fit(card.line, "serif", [46, 42, 38, 34], W, 2, measure);
    ops.push(text(line, SIZE / 2, ty + 40 + line.size * 0.86, soft(c.fg, .9), { align: "center", lh: 1.2 }));
    ops.push(text(fact, SIZE / 2, SIZE - P - 74, soft(c.fg, .8), { align: "center", track: 3 }));
    foot();
    return ops;
  }
  // plate: the face as a framed plate at the top, the words stacked from the bottom up
  const s = 11 * F.N;
  ops.push({ k: "face", x: P, y: P, s, face });
  const line = fit(card.line, "serif", [58, 52, 46, 42, 38], W, 3, measure);
  const t = fit(title, "pixel", [150, 132, 116, 102, 90, 78, 68], W, 2, measure);
  const factY = SIZE - P - 74, lineLast = factY - 62;
  const lineY = lineLast - (line.lines.length - 1) * line.size * 1.18;
  const barY = lineY - line.size * 0.8 - 46;
  const titleLast = barY - 30, titleY = titleLast - (t.lines.length - 1) * t.size * 0.98;
  ops.push(text(t, P - 4, titleY, c.fg, { lh: 0.98 }));
  ops.push({ k: "rect", x: P, y: barY, w: Math.min(W, Math.max(...t.widths)), h: 10, fill: c.accent });
  ops.push(text(line, P, lineY, c.fg, { lh: 1.18 }));
  ops.push(text(fact, P, factY, soft(c.fg, .8), { track: 3 }));
  foot();
  return ops;
}

/* ------------------------------------------------------------ painting */
// Integer pixel steps keep the face crisp; `k` scales the whole card for thumbnails.
export function paint(ctx, ops, k = 1) {
  ctx.save();
  ctx.scale(k, k);
  ctx.textBaseline = "alphabetic";
  for (const o of ops) {
    if (o.k === "rect") { ctx.fillStyle = o.fill; ctx.fillRect(o.x, o.y, o.w, o.h); }
    else if (o.k === "face") paintFace(ctx, o);
    else if (o.k === "text") {
      ctx.font = o.font; ctx.fillStyle = o.fill; ctx.textAlign = o.align;
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${o.track || 0}px`;
      o.lines.forEach((l, i) => ctx.fillText(l, o.x, o.y + i * o.size * o.lh));
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    }
  }
  ctx.restore();
}
function paintFace(ctx, { x, y, s, face }) {
  const g = F.grid(face), u = s / F.N, fills = [face.ground, face.ink, face.accent];
  ctx.save();
  ctx.fillStyle = fills[0]; ctx.fillRect(x, y, s, s);
  for (let r = 0; r < F.N; r++) for (let c = 0; c < F.N;) {
    const v = g[r * F.N + c];
    let e = c + 1;
    while (e < F.N && g[r * F.N + e] === v) e++;
    if (v) { ctx.fillStyle = fills[v]; ctx.fillRect(x + c * u, y + r * u, (e - c) * u, u); }
    c = e;
  }
  ctx.restore();
}

// What a screen reader hears, and the alt text of an embedded card.
export function describe(card, handle = "") {
  return [card.title + ".", card.line, card.fact ? `(${card.fact.toLowerCase()})` : "", handle ? `@${handle} on You vs. You` : "You vs. You"]
    .filter(Boolean).join(" ");
}
// The embed: one self-contained image tag a person pastes into their own site.
export function embed(dataUrl, card, handle = "") {
  const alt = describe(card, handle).replace(/[&"<>]/g, ch => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[ch]);
  return `<img src="${dataUrl}" alt="${alt}" width="540" height="540" style="max-width:100%;height:auto">`;
}
