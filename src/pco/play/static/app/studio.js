// The post studio: one square, and everything a person can put on it. Words, a finger's
// drawing, stickers cut from their face, colours from their face, and the lines their games
// measured. The page gives it a post and gets one back on save; it stores nothing itself.
import * as P from "./posts.js";
import * as C from "./cards.js";

const $ = id => document.getElementById(id);
const reduced = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const MODES = ["write", "draw", "stickers", "colours", "words"];
let s = null;  // the open studio

// post: the post to change (a copy is made). ctx: { face, handle, rating, words, templates,
// measure, onSave, onDelete, share, isNew }.
export function openStudio(post, ctx) {
  // a post already made keeps the face it was posted with; a new one uses today's
  s = { ...ctx, face: post.face || ctx.face, post: structuredClone(post), sel: -1, mode: "write", undo: [], redo: [], boxes: [],
    pen: { size: "m", kind: "pen", color: "fg" }, editing: false, dirty: false, guides: ctx.guides || "thirds", glow: 0, glowTo: 0 };
  $("ps-title").textContent = ctx.isNew ? "New post" : "Edit post";
  $("ps-done").textContent = ctx.isNew ? "Post" : "Save";
  notice(null);
  showGuides();
  setMode("write");
}
// The face changed while the studio was away: draw with the new one.
export function refresh(ctx) { if (s) { Object.assign(s, ctx, { face: s.post.face || ctx.face }); render(); } }
export const isOpen = () => !!s;
export const dirty = () => !!(s && s.dirty);

/* ------------------------------------------------------------ history */
function snapshot() {
  s.undo.push(JSON.stringify(s.post.items) + "\u0000" + s.post.bg + "\u0000" + s.post.sign);
  if (s.undo.length > 80) s.undo.shift();
  s.redo = []; s.dirty = true;
}
function restore(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(s.post.items) + "\u0000" + s.post.bg + "\u0000" + s.post.sign);
  const [items, bg, sign] = from.pop().split("\u0000");
  s.post.items = JSON.parse(items); s.post.bg = bg; s.post.sign = sign === "true";
  s.sel = -1; s.editing = false; s.dirty = true;
  renderAll();
}
$("ps-undo").addEventListener("click", () => restore(s.undo, s.redo));
$("ps-redo").addEventListener("click", () => restore(s.redo, s.undo));

/* ------------------------------------------------------------ drawing the square */
let machine = null;
function render() {
  if (!s) return;
  const cv = $("ps-canvas"), ctx = cv.getContext("2d");
  const L = P.layout(s.post, s, s.measure);
  s.boxes = L.boxes;
  ctx.clearRect(0, 0, P.SIZE, P.SIZE);
  P.paint(ctx, L.ops);
  if (!s.post.items.length) {  // an empty square says where to start, and never leaves with it
    ctx.save(); ctx.fillStyle = L.colours.fg + "8c"; ctx.textAlign = "center";
    ctx.font = C.FONTS.serif(52); ctx.fillText("Start with words,", P.SIZE / 2, 500);
    ctx.fillText("a drawing or your face.", P.SIZE / 2, 568); ctx.restore();
  }
  drawGuides(ctx);
  const b = s.boxes[s.sel];
  if (b && s.mode !== "draw") {  // the chosen item: a cobalt hairline, the machine's colour
    machine ||= getComputedStyle(document.documentElement).getPropertyValue("--machine").trim() || "#2F55D4";
    ctx.save(); ctx.strokeStyle = machine; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(b.x - 10, b.y - 10, b.w + 20, b.h + 20);
    ctx.setLineDash([]); ctx.fillStyle = machine;
    for (const [x, y] of [[b.x - 10, b.y - 10], [b.x + b.w + 10, b.y - 10], [b.x - 10, b.y + b.h + 10], [b.x + b.w + 10, b.y + b.h + 10]])
      ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.restore();
  }
  cv.setAttribute("aria-label", P.describe(s.post, s.handle));
  $("ps-undo").disabled = !s.undo.length; $("ps-redo").disabled = !s.redo.length;
  $("ps-sel").hidden = !(b && s.mode !== "draw");
}
// The guides fade in while something moves or changes size, and out after; the line an item
// snapped to shows in ochre. Drawn on the screen only, never in the picture.
let human = null;
function drawGuides(ctx) {
  if (s.glow < 0.02 || s.guides === "off") return;
  machine ||= getComputedStyle(document.documentElement).getPropertyValue("--machine").trim() || "#2F55D4";
  human ||= getComputedStyle(document.documentElement).getPropertyValue("--human").trim() || "#8A5A12";
  const lines = P.guideLines(s.guides);
  ctx.save();
  ctx.globalAlpha = 0.42 * s.glow; ctx.strokeStyle = machine; ctx.lineWidth = 2;
  ctx.beginPath();
  for (const l of lines) { ctx.moveTo(l, 0); ctx.lineTo(l, P.SIZE); ctx.moveTo(0, l); ctx.lineTo(P.SIZE, l); }
  ctx.stroke();
  ctx.setLineDash([6, 10]); ctx.globalAlpha = 0.3 * s.glow;  // the middle, lighter
  ctx.beginPath(); ctx.moveTo(P.SIZE / 2, 0); ctx.lineTo(P.SIZE / 2, P.SIZE); ctx.moveTo(0, P.SIZE / 2); ctx.lineTo(P.SIZE, P.SIZE / 2); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 0.95 * s.glow; ctx.strokeStyle = human; ctx.lineWidth = 3;
  ctx.beginPath();
  if (s.snapX != null) { ctx.moveTo(s.snapX, 0); ctx.lineTo(s.snapX, P.SIZE); }
  if (s.snapY != null) { ctx.moveTo(0, s.snapY); ctx.lineTo(P.SIZE, s.snapY); }
  ctx.stroke();
  ctx.restore();
}
let fading = 0, fadeTimer = null;
function glow(on, linger = 500) {
  clearTimeout(fadeTimer);
  if (on) s.glowTo = 1;
  else fadeTimer = setTimeout(() => { s.glowTo = 0; s.snapX = s.snapY = null; animate(); }, linger);
  animate();
}
function animate() {
  if (fading) return;
  const step = () => {
    if (!s) { fading = 0; return; }
    const d = s.glowTo - s.glow;
    s.glow = Math.abs(d) < 0.02 || reduced() ? s.glowTo : s.glow + d * 0.22;
    render();
    fading = s.glow !== s.glowTo ? requestAnimationFrame(step) : 0;
  };
  fading = requestAnimationFrame(step);
}
// a change made with a button shows the guides for a moment too
const flash = () => { glow(true); glow(false, 700); };
function setGuides(kind) {
  s.guides = kind; s.setGuides?.(kind);
  showGuides();
  flash();
}
function showGuides() {
  const name = P.GUIDES.find(g => g[0] === s.guides)[1];
  $("ps-guides-t").textContent = name;
  $("ps-guides").setAttribute("aria-label", `Grid: ${name}. Change the grid`);
}
$("ps-guides").addEventListener("click", () => {
  const i = P.GUIDES.findIndex(g => g[0] === s.guides);
  setGuides(P.GUIDES[(i + 1) % P.GUIDES.length][0]);
});
let queued = false;
const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
function renderAll() { render(); renderTools(); }

/* ------------------------------------------------------------ the modes */
function setMode(mode) {
  s.mode = mode;
  if (mode === "draw") s.sel = -1;
  for (const b of document.querySelectorAll("#ps-modes [role=tab]")) b.setAttribute("aria-selected", String(b.dataset.mode === mode));
  for (const m of MODES) $("ps-panel-" + m).hidden = m !== mode;
  $("ps-canvas").classList.toggle("drawing", mode === "draw");
  renderAll();
}
for (const b of document.querySelectorAll("#ps-modes [role=tab]")) b.addEventListener("click", () => setMode(b.dataset.mode));

function radio(label, on, onPick, extra) {
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on));
  b.textContent = label;
  if (extra) extra(b);
  b.addEventListener("click", onPick);
  return b;
}
const item = () => s.post.items[s.sel];
// what is already on the square, the signature included, for placing something new
const taken = () => (s.post.sign ? [...s.boxes, P.SIGN_BOX] : s.boxes);
const COLOUR_NAMES = { fg: "Ink", accent: "Accent", soft: "Soft", bg: "Ground" };
function swatches(current, list, onPick) {
  const c = C.colours(s.post.bg, s.face), fills = { fg: c.fg, accent: c.accent, soft: c.fg + "b8", bg: c.bg };
  return list.map(k => radio(COLOUR_NAMES[k], current === k, () => onPick(k), b => {
    b.className = "ps-swatch"; b.style.setProperty("--sw", fills[k]); b.style.setProperty("--sw-bg", c.bg);
    b.prepend(Object.assign(document.createElement("i"), { ariaHidden: "true" }));
  }));
}
function renderTools() {
  if (!s) return;
  const it = item();
  // write: the chosen words, their type, size, colour and alignment
  const text = it && it.k === "text";
  $("ps-text-tools").hidden = !text;
  $("ps-write-hint").hidden = text;
  if (text) {
    if (document.activeElement !== $("ps-text")) $("ps-text").value = it.t;
    $("ps-kinds").replaceChildren(...P.KINDS.map(([k, label]) => radio(label, it.kind === k, () => change(x => {
      x.kind = k; x.size = k === "pixel" ? Math.max(40, x.size) : x.size; }), b => { b.className = "ps-kind ps-kind-" + k; })));
    $("ps-size").value = String(it.size);
    $("ps-text-colours").replaceChildren(...swatches(it.color, ["fg", "accent", "soft"], k => change(x => { x.color = k; })));
    $("ps-aligns").replaceChildren(...[["left", "Left"], ["center", "Centre"], ["right", "Right"]].map(([k, label]) =>
      radio(label, it.align === k, () => change(x => { x.align = k; }))));
  }
  // draw: the pen
  $("ps-pens").replaceChildren(...P.PENS.map(([k, label, w]) => radio(label, s.pen.size === k, () => { s.pen.size = k; renderTools(); }, b => {
    b.className = "ps-pen"; b.style.setProperty("--pen", `${Math.max(2, w / 4)}px`);
    b.prepend(Object.assign(document.createElement("i"), { ariaHidden: "true" }));
  })));
  $("ps-pen-kinds").replaceChildren(...[["pen", "Pen"], ["pixel", "Pixel"]].map(([k, label]) =>
    radio(label, s.pen.kind === k, () => { s.pen.kind = k; renderTools(); })));
  $("ps-pen-colours").replaceChildren(...swatches(s.pen.color, ["fg", "accent", "bg"], k => { s.pen.color = k; renderTools(); }));
  $("ps-clear").hidden = !s.post.items.some(x => x.k === "stroke");
  // colours
  $("ps-schemes").replaceChildren(...C.SCHEMES.map(([id, label]) => {
    const c = C.colours(id, s.face);
    return radio("", s.post.bg === id, () => { if (s.post.bg !== id) { snapshot(); s.post.bg = id; renderAll(); } }, b => {
      b.className = "cd-scheme";
      b.style.setProperty("--s-bg", c.bg); b.style.setProperty("--s-fg", c.fg); b.style.setProperty("--s-ac", c.accent);
      b.innerHTML = `<i aria-hidden="true"></i><span></span>`;
      b.querySelector("span").textContent = label;
    });
  }));
  $("ps-sign").checked = s.post.sign;
  $("ps-sign-text").textContent = s.handle ? `Sign it @${s.handle}` : "Sign it";
  if (s.mode === "stickers") renderStickers();
  if (s.mode === "words") renderWords();
}
function change(fn) {
  const it = item();
  if (!it) return;
  if (!s.editing) snapshot();
  fn(it);
  renderAll();
}

/* ------------------------------------------------------------ write */
$("ps-add-text").addEventListener("click", () => {
  snapshot();
  const it = P.textItem("", "serif");
  // the first words start near the top, as a page does; later words go where it is emptiest
  it.y = s.post.items.length ? Math.round(P.freeSpot(taken(), it.w, it.size * 2.4)[1] - it.size * 1.2) : 120;
  s.post.items.push(it); s.sel = s.post.items.length - 1;
  renderAll();
  $("ps-text").value = ""; $("ps-text").focus();
});
$("ps-text").addEventListener("focus", () => { if (item() && !s.editing) { snapshot(); s.editing = true; } });
$("ps-text").addEventListener("input", () => {
  const it = item();
  if (!it || it.k !== "text") return;
  it.t = $("ps-text").value.slice(0, P.MAX_TEXT); s.dirty = true;
  soon();
});
$("ps-text").addEventListener("blur", () => {
  s.editing = false;
  const it = item();
  if (it && it.k === "text" && !it.t.trim()) { s.post.items.splice(s.sel, 1); s.sel = -1; renderAll(); }
});
$("ps-size").addEventListener("input", () => {
  const it = item();
  if (!it || it.k !== "text") return;
  if (!s.sizing) { snapshot(); s.sizing = true; }
  const box = s.boxes[s.sel];
  P.scale(it, Number($("ps-size").value) / it.size, box);
  flash();
});
$("ps-size").addEventListener("change", () => { s.sizing = false; });

/* ------------------------------------------------------------ the chosen item */
$("ps-smaller").addEventListener("click", () => { change(it => P.scale(it, 1 / 1.15, s.boxes[s.sel])); flash(); });
$("ps-bigger").addEventListener("click", () => { change(it => P.scale(it, 1.15, s.boxes[s.sel])); flash(); });
$("ps-front").addEventListener("click", () => {
  if (s.sel < 0 || s.sel === s.post.items.length - 1) return;
  snapshot();
  s.post.items.push(...s.post.items.splice(s.sel, 1)); s.sel = s.post.items.length - 1;
  renderAll();
});
$("ps-copy").addEventListener("click", () => {
  const it = item();
  if (!it || s.post.items.length >= P.MAX_ITEMS) return;
  snapshot();
  const twin = structuredClone(it); P.move(twin, 40, 40);
  s.post.items.push(twin); s.sel = s.post.items.length - 1;
  renderAll();
});
$("ps-remove").addEventListener("click", removeSelected);
function removeSelected() {
  if (s.sel < 0) return;
  snapshot();
  s.post.items.splice(s.sel, 1); s.sel = -1;
  renderAll();
}

/* ------------------------------------------------------------ draw */
$("ps-clear").addEventListener("click", () => {
  snapshot();
  s.post.items = s.post.items.filter(x => x.k !== "stroke"); s.sel = -1;
  renderAll();
});

/* ------------------------------------------------------------ stickers */
function sampleCanvas(post, px) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  c.setAttribute("aria-hidden", "true");
  const L = P.layout(post, s, s.measure);
  P.paint(c.getContext("2d"), L.ops, px / P.SIZE);
  return c;
}
function renderStickers() {
  const list = P.STICKERS.filter(([k]) => k !== "rating" || s.rating);
  $("ps-stickers").replaceChildren(...list.map(([k, label]) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "ps-sticker"; b.setAttribute("aria-label", `Add ${label}`);
    const one = P.stickerItem(k);
    if (one.k === "sticker") one.size = k === "mark" || k === "rating" ? 900 : k === "eyes" ? 960 : 760;
    else { one.x = 140; one.w = 800; one.h = 36; one.y = 522; }
    b.append(sampleCanvas({ ...s.post, sign: false, items: [one] }, 192), Object.assign(document.createElement("span"), { textContent: label }));
    b.addEventListener("click", () => {
      if (s.post.items.length >= P.MAX_ITEMS) return notice("A post holds 40 things. Remove one first.", false);
      snapshot();
      const it = P.stickerItem(k);
      s.post.items.push(it);
      // measured where it would sit, then moved to the freest spot on the square
      const box = P.layout(s.post, s, s.measure).boxes.pop(), [cx, cy] = P.freeSpot(taken(), box.w, box.h);
      P.move(it, cx - (box.x + box.w / 2), cy - (box.y + box.h / 2));
      s.sel = s.post.items.length - 1;
      renderAll();
    });
    li.append(b);
    return li;
  }));
}

/* ------------------------------------------------------------ words: what the games measured */
function renderWords() {
  $("ps-templates").replaceChildren(...s.templates.map(t => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "ps-template"; b.setAttribute("aria-label", `Start from: ${t.label}`);
    const c = document.createElement("canvas"); c.width = c.height = 192; c.setAttribute("aria-hidden", "true");
    C.paint(c.getContext("2d"), t.ops, 192 / C.SIZE);
    b.append(c);
    b.addEventListener("click", () => {
      snapshot();
      const p = P.fromCard(t.ops, { scheme: t.scheme, colours: C.colours(t.scheme, s.face), measure: s.measure });
      s.post.items = p.items; s.post.bg = p.bg; s.post.sign = true; s.sel = -1;
      renderAll();
      notice("Every word and the face can move now. Tap one to change it.");
    });
    li.append(b);
    return li;
  }));
  $("ps-lines").replaceChildren(...s.words.map(w => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "ps-line";
    b.innerHTML = `<span class="ps-line-title"></span><span class="ps-line-words"></span>`;
    b.firstChild.textContent = w.title; b.lastChild.textContent = w.line;
    b.addEventListener("click", () => {
      snapshot();
      const it = P.textItem(w.line, "serif");
      it.y = s.post.items.length ? Math.round(P.freeSpot(taken(), it.w, it.size * 2.4)[1] - it.size * 1.2) : 120;
      s.post.items.push(it); s.sel = s.post.items.length - 1;
      setMode("write");
    });
    li.append(b);
    return li;
  }));
}

/* ------------------------------------------------------------ colours */
$("ps-sign").addEventListener("change", () => { snapshot(); s.post.sign = $("ps-sign").checked; render(); });

/* ------------------------------------------------------------ touching the square */
const pointers = new Map();
let gesture = null, lastTap = { t: 0, i: -1 };
function at(e) {
  const r = $("ps-canvas").getBoundingClientRect();
  return [(e.clientX - r.left) * P.SIZE / r.width, (e.clientY - r.top) * P.SIZE / r.height];
}
$("ps-canvas").addEventListener("pointerdown", e => {
  if (!s) return;
  try { $("ps-canvas").setPointerCapture(e.pointerId); } catch { /* a pointer the page did not see start */ }
  const [x, y] = at(e);
  pointers.set(e.pointerId, [x, y]);
  if (pointers.size === 2 && s.sel >= 0 && s.mode !== "draw") {  // two fingers: bigger or smaller
    const [a, b] = [...pointers.values()];
    if (gesture?.kind === "stroke") s.post.items.pop();
    glow(true);
    gesture = { kind: "pinch", d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, base: structuredClone(item()), box: { ...s.boxes[s.sel] } };
    if (!gesture.moved) snapshot();
    return;
  }
  if (pointers.size > 1) return;
  if (s.mode === "draw") {
    if (P.points(s.post) >= P.MAX_POINTS || s.post.items.length >= P.MAX_ITEMS) return notice("This drawing is full. Undo a line or start another post.", false);
    snapshot();
    const w = s.pen.kind === "pixel" ? P.CELLS[s.pen.size] : P.PENS.find(p => p[0] === s.pen.size)[2];
    const pts = s.pen.kind === "pixel" ? P.cellsBetween(x, y, x, y, w) : [Math.round(x), Math.round(y)];
    s.post.items.push({ k: "stroke", pts, w, color: s.pen.color, pixel: s.pen.kind === "pixel" });
    gesture = { kind: "stroke", last: [x, y] };
    soon();
    return;
  }
  const i = P.hit(s.boxes, x, y);
  const now = performance.now();
  if (i >= 0 && i === lastTap.i && now - lastTap.t < 350 && s.post.items[i].k === "text") {  // double tap: change the words
    s.sel = i; setMode("write"); $("ps-text").focus();
    lastTap = { t: 0, i: -1 };
    return;
  }
  lastTap = { t: now, i };
  s.sel = i;
  gesture = i >= 0 ? { kind: "drag", start: [x, y], orig: structuredClone(s.post.items[i]), box: { ...s.boxes[i] }, moved: false } : null;
  renderAll();
});
$("ps-canvas").addEventListener("pointermove", e => {
  if (!s || !pointers.has(e.pointerId)) return;
  const [x, y] = at(e);
  pointers.set(e.pointerId, [x, y]);
  if (!gesture) return;
  if (gesture.kind === "pinch" && pointers.size === 2) {
    const [a, b] = [...pointers.values()], it = structuredClone(gesture.base);
    P.scale(it, Math.hypot(a[0] - b[0], a[1] - b[1]) / gesture.d0, gesture.box);
    s.post.items[s.sel] = it; s.dirty = true;
    soon();
  } else if (gesture.kind === "stroke") {
    const it = s.post.items[s.post.items.length - 1], [lx, ly] = gesture.last;
    if (it.pixel) {
      const cells = P.cellsBetween(lx, ly, x, y, it.w).slice(2);
      if (!cells.length) return;
      it.pts.push(...cells);
    } else {
      if (Math.hypot(x - lx, y - ly) < 4) return;
      it.pts.push(Math.round(x), Math.round(y));
    }
    gesture.last = [x, y];
    if (P.points(s.post) >= P.MAX_POINTS) { gesture = null; notice("This drawing is full. Undo a line or start another post.", false); }
    soon();
  } else if (gesture.kind === "drag" && s.sel >= 0) {
    const [sx, sy] = gesture.start;
    if (!gesture.moved) { if (Math.hypot(x - sx, y - sy) < 6) return; snapshot(); gesture.moved = true; glow(true); }
    // where the finger takes it, then a nudge onto a guide when an edge or the centre is close
    const b = gesture.box, dx = x - sx, dy = y - sy;
    const sn = s.guides === "off" ? { dx: 0, dy: 0, x: null, y: null } : P.snap({ ...b, x: b.x + dx, y: b.y + dy }, P.guideLines(s.guides));
    const it = structuredClone(gesture.orig);
    P.move(it, dx + sn.dx, dy + sn.dy);
    s.post.items[s.sel] = it; s.snapX = sn.x; s.snapY = sn.y;
    soon();
  }
});
function release(e) {
  pointers.delete(e.pointerId);
  if (gesture?.kind === "pinch" && pointers.size === 1) gesture = null;
  if (!pointers.size) {
    if (gesture?.kind === "pinch" || gesture?.kind === "drag") { renderTools(); glow(false); }
    gesture = null;
  }
}
$("ps-canvas").addEventListener("pointerup", release);
$("ps-canvas").addEventListener("pointercancel", release);
// a mouse wheel or a trackpad pinch over the chosen item makes it bigger or smaller
$("ps-canvas").addEventListener("wheel", e => {
  if (!s || s.sel < 0 || s.mode === "draw") return;
  e.preventDefault();
  if (!s.wheeling) { snapshot(); }
  clearTimeout(s.wheeling); s.wheeling = setTimeout(() => { s.wheeling = null; renderTools(); }, 300);
  P.scale(item(), Math.exp(-e.deltaY * 0.002), s.boxes[s.sel]);
  flash();
}, { passive: false });
// keys: arrows nudge, Delete removes, Escape lets go
$("ps-canvas").addEventListener("keydown", e => {
  if (!s) return;
  const step = e.shiftKey ? 40 : 4, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (d && s.sel >= 0) { e.preventDefault(); snapshot(); P.move(item(), ...d); flash(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && s.sel >= 0) { e.preventDefault(); removeSelected(); }
  else if (e.key === "Escape") { s.sel = -1; renderAll(); }
  else if (e.key === "Tab" && s.post.items.length && !e.altKey) {  // walk the items, as a list
    const n = s.post.items.length, next = s.sel + (e.shiftKey ? -1 : 1);
    if (next < 0 || next >= n) return;
    e.preventDefault(); s.sel = next; renderAll();
  }
});
document.addEventListener("keydown", e => {
  if (!s || document.body.dataset.route !== "post" || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
  if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  e.preventDefault();
  if (e.shiftKey) restore(s.redo, s.undo); else restore(s.undo, s.redo);
});

/* ------------------------------------------------------------ leaving */
function notice(text, ok = true) {
  $("ps-notice").hidden = !text;
  $("ps-notice").textContent = text || "";
  $("ps-notice").classList.toggle("ok", ok);
}
$("ps-done").addEventListener("click", () => {
  if (!s.post.items.length) return notice("Add something first: words, a drawing or your face.", false);
  s.dirty = false;
  const post = structuredClone(s.post);
  post.face ||= P.freeze(s.face);  // posted: its colours and face stay as they are now
  s.onSave(post);
});
export function leave() { pointers.clear(); gesture = null; }
export const current = () => s && s.post;
