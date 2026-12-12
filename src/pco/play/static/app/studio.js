// The post studio: one square, and everything a person can put on it. Words, a finger's
// drawing, stickers cut from their face, colours from their face, and the lines their games
// measured. The page gives it a post and gets one back on save; it stores nothing itself.
import * as P from "./posts.js";
import * as C from "./cards.js";
import * as V from "./voice.js";

const $ = id => document.getElementById(id);
const reduced = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const MODES = ["write", "draw", "voice", "stickers", "colours", "words"];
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
  vcOpen();
  setMode("write");
}
// The face changed while the studio was away: draw with the new one.
// the window changed size or the system went light or dark: draw the waveform again at its new size and ink
export function redraw() { if (s?.vc && s.mode === "voice") vcDraw(); }
export function refresh(ctx) { if (s) { Object.assign(s, ctx, { face: s.post.face || ctx.face }); render(); } }
export const isOpen = () => !!s;
export const dirty = () => !!(s && s.dirty);

/* ------------------------------------------------------------ history */
const state = () => JSON.stringify({ items: s.post.items, bg: s.post.bg, sign: s.post.sign, voice: s.post.voice || null });
function snapshot() {
  s.undo.push(state());
  if (s.undo.length > 80) s.undo.shift();
  s.redo = []; s.dirty = true;
}
function restore(from, to) {
  if (!from.length) return;
  to.push(state());
  const back = JSON.parse(from.pop());
  s.post.items = back.items; s.post.bg = back.bg; s.post.sign = back.sign;
  if (back.voice) s.post.voice = back.voice; else delete s.post.voice;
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
    ctx.font = C.FONTS.serif(52); ctx.fillText("Start with words, a drawing,", P.SIZE / 2, 500);
    ctx.fillText("your voice or your face.", P.SIZE / 2, 568); ctx.restore();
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
  if (mode !== "voice" && s.vc?.phase === "rec") vcStop();  // leaving the tab ends the recording, and keeps it
  s.mode = mode;
  if (mode === "draw") s.sel = -1;
  for (const b of document.querySelectorAll("#ps-modes [role=tab]")) b.setAttribute("aria-selected", String(b.dataset.mode === mode));
  for (const m of MODES) $("ps-panel-" + m).hidden = m !== mode;
  vcBar();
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
  if (s.mode === "voice") vcRender();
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

/* ------------------------------------------------------------ voice */
// Record, stop, and the words follow: from the phone's own recognizer, from a computer's local
// one while it records, or typed while it plays (slower if that helps). Then onto the square.
const lang = () => (globalThis.navigator && navigator.language) || "en-US";
let vcFrame = 0;
function vcOpen() {
  vcStop(true);
  const v = s.post.voice;
  s.vc = v ? { phase: "ready", id: v.id, ms: v.ms, mime: v.mime, levels: V.decodePeaks(v.peaks), words: v.words, title: v.title || "", blob: null, speed: 1, onSquare: true, pos: 1 }
    : { phase: "idle", levels: [], ms: 0, words: "", speed: 1 };
  $("vc-words").value = s.vc.words || "";
  $("vc-title").value = s.vc.title || "";
  vcStatus("");
  vcSay(null);
  if (v) V.getAudio(v.id).then(b => { if (s && s.vc.id === v.id && b) s.vc.blob = b; }).catch(() => {});
}
function vcSay(text, ok = false) { $("vc-notice").hidden = !text; $("vc-notice").textContent = text || ""; $("vc-notice").classList.toggle("ok", ok); }
function vcStatus(text) { $("vc-status").textContent = text; }
const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
function vcDraw() {
  const cv = $("vc-wave"), dpr = Math.min(3, globalThis.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const v = s.vc, playing = v.audio && !v.audio.paused, live = v.phase === "rec";
  V.drawWave(cv.getContext("2d"), w, h, v.levels, { live, progress: v.pos ?? 1, dpr, colours: {
    ink: css("--ink"), faint: css("--rule"), rest: css("--ink-3"), line: live ? css("--check") : v.phase === "ready" ? (playing ? css("--human") : css("--ink-2")) : null } });
}
// the waveform is the seek bar: tap or drag anywhere on it
{
  let seeking = false;
  const seek = e => {
    const v = s && s.vc;
    if (!v || v.phase !== "ready") return;
    v.pos = V.at(e, $("vc-wave"));
    if (v.audio) v.audio.currentTime = v.pos * v.ms / 1000;
    v.playMs = v.pos * v.ms;
    $("vc-time").textContent = V.clock(v.playMs);
    vcDraw();
  };
  $("vc-wave").addEventListener("pointerdown", e => { seeking = true; try { $("vc-wave").setPointerCapture(e.pointerId); } catch { /* fine */ } seek(e); });
  $("vc-wave").addEventListener("pointermove", e => { if (seeking) seek(e); });
  $("vc-wave").addEventListener("pointerup", () => { seeking = false; });
  $("vc-wave").addEventListener("pointercancel", () => { seeking = false; });
}
// On a phone the Post bar floats over the tools. While a note is being made (not yet on the
// square) the next step is the note's own, so the bar steps aside and the wave keeps the room.
function vcBar() {
  const v = s && s.vc;
  $("s-post").classList.toggle("vc-making", !!(s && s.mode === "voice" && v && !(v.phase === "ready" && v.onSquare)));
}
function vcRender() {
  const v = s.vc, rec = v.phase === "rec", ready = v.phase === "ready";
  $("vc-rec").hidden = ready;
  $("vc-rec").classList.toggle("on", rec);
  $("vc-rec-t").textContent = rec ? "Stop" : "Record";
  $("vc-rec").setAttribute("aria-label", rec ? "Stop recording" : "Record a voice note");
  $("vc-play").hidden = $("vc-speed").hidden = $("vc-again").hidden = !ready;
  $("vc-play").textContent = v.audio && !v.audio.paused ? "Pause" : "Play";
  $("vc-speed").textContent = `${v.speed}×`;
  $("vc-words-wrap").hidden = !ready && !(rec && v.live);
  $("vc-use").hidden = !ready;
  $("vc-use").lastChild.textContent = v.onSquare ? " Update it on the square" : " Put it on the square";
  $("vc-time").textContent = V.clock(v.phase === "ready" && v.pos < 1 ? v.pos * v.ms : v.playMs ?? v.ms);
  document.querySelector("#ps-panel-voice .vc-of").textContent = ` / ${ready ? V.clock(v.ms) : "1:30"}`;
  $("vc-wave").classList.toggle("seek", ready);
  vcBar();
  vcDraw();
}
async function vcStart() {
  if (!V.canRecord()) return vcSay("This window can't reach a microphone. Record on your phone, or open the app in your browser.");
  vcSay(null);
  const v = s.vc = { phase: "rec", levels: [], ms: 0, words: "", speed: 1 };
  $("vc-words").value = "";
  try {
    v.rec = await V.record({
      onLevel: (levels, ms) => { if (s?.vc !== v) return; v.levels = levels; v.ms = ms; $("vc-time").textContent = V.clock(ms); vcDraw(); },
      onEnd: () => { if (s?.vc === v) vcStop(); },
    });
  } catch (e) { s.vc = { phase: "idle", levels: [], ms: 0, words: "", speed: 1 }; vcRender(); return vcSay(e.message || String(e)); }
  // a computer with Chrome's local recognizer writes the words down as you speak
  V.liveWords(lang()).then(r => {
    if (!r || s?.vc !== v || v.phase !== "rec") return;
    let heard = "";
    r.onresult = e => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) heard += e.results[i][0].transcript.trim() + " ";
        else live += e.results[i][0].transcript;
      }
      $("vc-words").value = (heard + live).trim(); v.live = true; v.liveText = heard.trim();
      $("vc-words-wrap").hidden = false; vcStatus("WRITTEN ON THIS COMPUTER");
    };
    r.onerror = () => {};
    try { r.start(v.rec.track); } catch { try { r.start(); } catch { return; } }
    v.recognizer = r;
  });
  vcRender();
}
async function vcStop(discard = false) {
  const v = s && s.vc;
  if (!v) return;
  if (v.audio) { v.audio.pause(); URL.revokeObjectURL(v.audio.src); v.audio = null; }
  cancelAnimationFrame(vcFrame);
  if (v.phase !== "rec") return;
  try { v.recognizer?.stop(); } catch { /* it had stopped */ }
  if (discard) { v.rec.cancel(); s.vc = { phase: "idle", levels: [], ms: 0, words: "", speed: 1 }; return; }
  const r = await v.rec.stop();
  if (s?.vc !== v) return;
  if (r.ms < 700) { s.vc = { phase: "idle", levels: [], ms: 0, words: "", speed: 1 }; vcRender(); return vcSay("That was too short to keep. Hold on a moment longer."); }
  Object.assign(v, { phase: "ready", id: V.newVoiceId(), blob: r.blob, mime: r.mime, ms: r.ms, levels: r.levels, onSquare: false, pos: 1 });
  vcRender();
  // the phone writes down what it heard, once the note is whole
  if (v.live) return;
  vcStatus("WRITING DOWN YOUR WORDS");
  try {
    const t = await V.transcribe(r.pcm, lang());
    if (s?.vc !== v) return;
    if (!t) return vcStatus("TYPE ALONG AS IT PLAYS");
    if (t.text && !$("vc-words").value.trim()) $("vc-words").value = t.text;
    vcStatus(!t.text ? "NO WORDS HEARD. TYPE THEM IN" : t.onDevice ? "WRITTEN ON THIS PHONE" : "WRITTEN BY YOUR PHONE'S SPEECH SERVICE");
  } catch { if (s?.vc === v) vcStatus("COULDN'T WRITE IT DOWN. TYPE IT IN"); }
}
$("vc-rec").addEventListener("click", () => (s.vc.phase === "rec" ? vcStop() : vcStart()));
$("vc-again").addEventListener("click", () => { vcStop(true); s.vc = { phase: "idle", levels: [], ms: 0, words: "", speed: 1 }; $("vc-words").value = ""; vcStatus(""); vcRender(); });
$("vc-speed").addEventListener("click", () => {
  const v = s.vc; v.speed = v.speed === 1 ? 0.75 : v.speed === 0.75 ? 0.5 : 1;
  if (v.audio) v.audio.playbackRate = v.speed;
  vcRender();
});
$("vc-play").addEventListener("click", async () => {
  const v = s.vc;
  if (v.audio && !v.audio.paused) { v.audio.pause(); return vcRender(); }
  if (!v.blob) v.blob = await V.getAudio(v.id).catch(() => null);
  if (!v.blob) return vcSay("This note's sound isn't on this device.");
  if (!v.audio) {
    v.audio = await V.player(v.blob);
    v.audio.onended = () => { v.playMs = null; v.pos = 1; cancelAnimationFrame(vcFrame); vcRender(); };
  }
  // from where the line is, or from the start once it has played through
  v.audio.currentTime = (v.pos ?? 1) >= 0.995 ? 0 : v.pos * v.ms / 1000;
  v.audio.playbackRate = v.speed;
  await v.audio.play().catch(() => vcSay("This device couldn't play the note."));
  const loop = () => {
    if (!v.audio || v.audio.paused) return;
    v.playMs = v.audio.currentTime * 1000;
    v.pos = Math.min(1, v.playMs / Math.max(1, v.ms));
    $("vc-time").textContent = V.clock(v.playMs);
    vcDraw();
    vcFrame = requestAnimationFrame(loop);
  };
  vcRender(); loop();
});
$("vc-words").addEventListener("input", () => { s.vc.words = $("vc-words").value; s.dirty = true; });
$("vc-title").addEventListener("input", () => { s.vc.title = $("vc-title").value; s.dirty = true; });
$("vc-use").addEventListener("click", async () => {
  const v = s.vc;
  if (v.phase !== "ready") return;
  if (v.blob) { try { await V.putAudio(v.id, v.blob); } catch { return vcSay("This device is out of room for the sound. Delete an old voice note first."); } }
  snapshot();
  const words = $("vc-words").value.trim().slice(0, P.MAX_WORDS), title = $("vc-title").value.trim().replace(/\s+/g, " ").slice(0, P.MAX_TITLE), first = !s.post.voice;
  s.post.voice = { id: v.id, ms: v.ms, peaks: V.encodePeaks(V.resample(v.levels, Math.min(v.levels.length, 1800))), mime: v.mime, words, ...(title ? { title } : {}) };
  if (!s.post.items.some(i => i.k === "wave")) {
    const it = P.waveItem(), [, cy] = P.freeSpot(taken(), it.w, it.h);
    it.y = Math.round(cy - it.h / 2);
    s.post.items.push(it);
  }
  // the title and the words go on the square once; after that they are yours to change there
  if (first && title) {
    const t = P.textItem(title, "pixel");
    t.size = title.length > 24 ? 64 : 84; t.y = 110;
    s.post.items.push(t);
  }
  if (first && words) {
    const t = P.textItem(words.length > P.MAX_TEXT ? words.slice(0, P.MAX_TEXT - 1).trimEnd() + "…" : words, "serif");
    t.size = words.length > 140 ? 44 : words.length > 60 ? 56 : 72;
    s.post.items.push(t);
    s.boxes = P.layout(s.post, s, s.measure).boxes;
    const b = s.boxes.pop(), [, cy] = P.freeSpot(taken(), b.w, b.h);
    t.y = Math.round(cy - b.h / 2);
  }
  v.onSquare = true;
  s.sel = -1;
  renderAll();
  vcSay("On the square. Post it when it's ready; the sound goes with it.", true);
});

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
export function leave() { pointers.clear(); gesture = null; if (s) vcStop(true); $("s-post").classList.remove("vc-making"); }
export const current = () => s && s.post;
