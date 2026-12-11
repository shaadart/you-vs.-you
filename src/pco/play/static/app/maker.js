// The face maker: parts, a photo or a pen, on one 32 × 32 face (face.js). The page gives it
// a face and gets one back on save; it never stores anything itself.
import * as F from "./face.js";

const S = 96;  // the photo is cut out at 3× the grid, then averaged down
const $ = id => document.getElementById(id);
const sliders = [["face-zoom", "zoom"], ["face-tilt", "tilt"], ["face-light", "light"], ["face-contrast", "contrast"]];
const zoomCanvas = document.createElement("canvas");
zoomCanvas.width = zoomCanvas.height = S * 4;  // two steps down: no shimmer
let m = null;  // the open maker

export function openMaker({ face, title, lede, fact, phone, owner, onSave, onLeave, avatar }) {
  m?.photo?.img.close?.();
  m = { face: structuredClone(face), mode: "parts", cat: "looks", pen: 1, undo: [], cursor: null,
    photo: null, owner, onSave, onLeave, avatar };
  $("face-title").textContent = title;
  $("face-lede").textContent = lede;
  $("face-fact").textContent = fact;
  $("face-take").hidden = !phone;
  $("face-avatar").hidden = !avatar;
  $("face-photo-copy").textContent = owner ? "We frame the head automatically. Your photo appears beside you in matches and stays on this device."
    : "We frame the head automatically and turn it into a pixel portrait.";
  $("face-photo-tools").hidden = true;
  $("face-notice").hidden = true;
  setMode("parts");
}

export function setAvatar(fetcher) { if (m) m.avatar = fetcher; }

/* ------------------------------------------------------------ drawing the face */
function paint() {
  const f = m.face;
  $("face-remove-photo").hidden = !(m.owner && (m.usePhoto || f.photo));
  $("face-big").innerHTML = F.svg(f);
  const svg = $("face-big").firstElementChild;
  if (m.mode === "draw" && m.cursor) {
    const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("x", m.cursor[0] + 0.1); r.setAttribute("y", m.cursor[1] + 0.1);
    r.setAttribute("width", 0.8); r.setAttribute("height", 0.8); r.setAttribute("class", "cursor");
    svg.append(r);
  }
  const touched = F.touches(f).reduce((a, v) => a + (v ? 1 : 0), 0);
  $("face-codes").textContent = `${name(F.INKS, f.ink)} ON ${name(F.GROUNDS, f.ground)} · ${name(F.ACCENTS, f.accent)}`
    + (f.px ? " · FROM A PHOTO" : " · PARTS") + (touched ? ` · ${touched} TOUCHED` : "");
  if (m.mode === "parts") renderOptions();
  if (m.mode === "colours") renderSwatches();
}
const name = (list, hex) => ((list.find(c => c[1].toLowerCase() === hex.toLowerCase()) || [hex.toUpperCase()])[0]).toUpperCase();

function setMode(mode) {
  m.mode = mode;
  for (const b of $("face-modes").children) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
  for (const p of document.querySelectorAll("[data-face-panel]")) p.hidden = p.dataset.facePanel !== mode;
  $("face-big").classList.toggle("drawing", mode === "draw");
  $("face-big").tabIndex = mode === "draw" ? 0 : -1;
  $("face-big").setAttribute("aria-label", mode === "draw" ? "Drawing: arrow keys move, space paints" : "Your face");
  if (mode === "parts") renderCats();
  if (mode === "draw") renderPens();
  paint();
}

/* ------------------------------------------------------------ parts */
// Seven tabs, each with every part a person looks for there; small parts are shown zoomed in.
const CAT_LABEL = { looks: "Looks", head: "Face shape", cheeks: "Details", hair: "Hair", eyes: "Eyes",
  brows: "Brows", glasses: "Glasses", mouth: "Mouth", nose: "Nose", beard: "Facial hair", hat: "Headwear",
  wear: "Clothes", ears: "Ears" };
const TABS = [["looks", "Looks", ["looks"]], ...F.GROUPS];
// [x, y, side] of the square each part is seen through, in face pixels
const ZOOM = { eyes: [7, 6, 18], brows: [7, 4, 18], glasses: [6, 5, 20], nose: [9, 11, 14], mouth: [8, 13, 16],
  beard: [5, 11, 22], cheeks: [5, 6, 22], ears: [1, 8, 16] };
function replaceChoices(id, buttons) {
  const group = $(id), focused = Array.from(group.querySelectorAll("button")).indexOf(document.activeElement);
  group.replaceChildren(...buttons);
  if (focused >= 0) group.querySelectorAll("button")[focused]?.focus({ preventScroll: true });
}
function renderCats() {
  if (!TABS.some(t => t[0] === m.cat)) m.cat = "looks";
  replaceChoices("face-cats", TABS.map(([id, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.dataset.cat = id;
    b.setAttribute("aria-pressed", String(id === m.cat));
    b.addEventListener("click", () => { m.cat = id; renderCats(); renderOptions(); });
    return b;
  }));
}
function optionButton(cat, label, parts) {
  const f = m.face, b = document.createElement("button");
  b.type = "button"; b.className = "opt";
  b.setAttribute("aria-pressed", String(!f.px && Object.entries(parts).every(([key, id]) => f.parts[key] === id)));
  b.setAttribute("aria-label", `${CAT_LABEL[cat]}: ${label}`);
  const next = { ...f, px: undefined, parts: { ...f.parts, ...parts } };
  let art = F.svg(next);
  if (ZOOM[cat]) art = art.replace(/viewBox="[^"]*"/, `viewBox="${ZOOM[cat][0]} ${ZOOM[cat][1]} ${ZOOM[cat][2]} ${ZOOM[cat][2]}"`);
  b.innerHTML = art + `<span>${label}</span>`;
  b.addEventListener("click", () => { m.face = next; paint(); });
  return b;
}
function renderOptions() {
  const f = m.face, tab = TABS.find(t => t[0] === m.cat) || TABS[0];
  $("face-drawn").hidden = !f.px;
  const sections = tab[2].map(cat => {
    const options = cat === "looks" ? F.LOOKS.map(([label, parts]) => [label, { ...F.defaults(), ...parts }])
      : F.PARTS[cat].map(([id, label]) => [label, { [cat]: id }]);
    const sec = document.createElement("section");
    sec.className = "fm-part";
    if (tab[2].length > 1) sec.append(Object.assign(document.createElement("p"), { className: "label", textContent: CAT_LABEL[cat] }));
    const grid = document.createElement("div");
    grid.className = "fm-grid";
    grid.append(...options.map(([label, parts]) => optionButton(cat, label, parts)));
    sec.append(grid);
    return sec;
  });
  replaceChoices("face-options", sections);
}

/* ------------------------------------------------------------ colours */
function renderSwatches() {
  const f = m.face, row = (id, list, key) => replaceChoices(id, list.map(([label, hex]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.style.setProperty("--c", hex);
    b.setAttribute("aria-label", `${label}`); b.title = label;
    b.setAttribute("aria-pressed", String(f[key].toLowerCase() === hex.toLowerCase()));
    b.addEventListener("click", () => { m.face = { ...m.face, [key]: hex }; paint(); });
    return b;
  }));
  // after a swap the inks are the grounds: offer each list where it now lives
  const swapped = F.GROUNDS.some(c => c[1].toLowerCase() === f.ink.toLowerCase());
  row("face-ink", swapped ? F.GROUNDS : F.INKS, "ink");
  row("face-ground", swapped ? F.INKS : F.GROUNDS, "ground");
  row("face-accent", F.ACCENTS, "accent");
}
$("face-swap").addEventListener("click", () => { m.face = { ...m.face, ink: m.face.ground, ground: m.face.ink }; paint(); });

/* ------------------------------------------------------------ a photo */
async function loadPicture(source) {
  const maker = m, load = Symbol();
  maker.load = load;
  $("face-notice").hidden = true;
  try {
    const img = typeof source === "string" ? await dataImage(source) : await createImageBitmap(source);
    if (maker !== m || maker.load !== load) { img.close?.(); return; }
    const { width, height } = img, short = Math.min(width, height);
    const scale = 128 / Math.max(width, height), w = Math.ceil(width * scale), h = Math.ceil(height * scale);
    const probe = document.createElement("canvas"); probe.width = w; probe.height = h;
    const ctx = probe.getContext("2d");
    ctx.drawImage(img, 0, 0, width * scale, height * scale);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    const box = await locate(img, rgba, w, h, scale);
    if (maker !== m || maker.load !== load) { img.close?.(); return; }
    m.photo?.img.close?.();
    const tilt = F.levelEyes(box?.eyes), crop = F.autoFrame(rgba, w, h, box, tilt, !!box?.native);
    m.photo = { img, box, scale, tilt, light: 0, contrast: 110, style: "portrait", lift: false,
      zoom: Math.min(8, short * scale / crop.side), cx: (crop.sx + crop.side / 2) / scale,
      cy: (crop.sy + crop.side / 2) / scale };
    m.usePhoto = m.owner;
    $("face-zoom").min = short * scale / (Math.hypot(w, h) * 1.06);
    $("face-photo-tools").hidden = false;
    syncPhotoControls();
    develop();
  } catch (e) {
    if (maker === m && maker.load === load) notice("That picture can't be opened here. Try a JPG or a PNG.");
  }
}
// Keep detection in the small probe's coordinates so the crop has the same scale on both axes.
async function locate(img, rgba, w, h, scale) {
  if (globalThis.FaceDetector) {
    try {
      const [f] = await new FaceDetector({ maxDetectedFaces: 1 }).detect(img);
      if (f) {
        const { x, y, width: w, height: h } = f.boundingBox;
        const eyes = (f.landmarks || []).filter(l => l.type === "eye" && l.locations.length).map(l =>
          ["x", "y"].map(axis => l.locations.reduce((sum, point) => sum + point[axis], 0) / l.locations.length));
        return { x: x * scale, y: y * scale, w: w * scale, h: h * scale, eyes, native: true };
      }
    } catch (e) { /* unsupported here: fall through */ }
  }
  return F.findFace(rgba, w, h);
}
function dataImage(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}
function syncPhotoControls() {
  const p = m.photo;
  for (const [id, key] of sliders) $(id).value = p[key];
  $("face-lift").checked = p.lift;
  for (const b of $("face-style").children) b.setAttribute("aria-pressed", String(b.dataset.style === p.style));
}
function develop() {
  const p = m.photo, key = [p.zoom, p.cx, p.cy, p.tilt, p.lift].join();
  if (p.cropKey !== key) {
    p.rgba = cropPhoto();
    p.small = F.shrink(p.rgba, S);
    p.cropKey = key;
  }
  const g = F.dither(p.small, { light: p.light, contrast: p.contrast, style: p.style, hi: p.rgba, S, assembleFace: p.assembleFace });
  m.face = { ...m.face, px: F.encode(g) };
  paint();
}
function cropPhoto() {
  const p = m.photo, w = p.img.width, h = p.img.height, side = Math.min(w, h) / p.zoom;
  const crop = { sx: p.cx - side / 2, sy: p.cy - side / 2, side };
  const bc = zoomCanvas.getContext("2d"); bc.imageSmoothingQuality = "high";
  bc.resetTransform(); bc.clearRect(0, 0, S * 4, S * 4);
  bc.setTransform(...F.photoTransform(crop, p.tilt, S * 4));
  bc.drawImage(p.img, 0, 0);
  p.assembleFace = false;
  if (p.box) {
    const [a, b, c, d, e, f] = F.photoTransform(crop, p.tilt, 1);
    const x = (p.box.x + p.box.w / 2) / p.scale, y = (p.box.y + p.box.h / 2) / p.scale;
    const height = p.box.h / (side * p.scale);
    p.assembleFace = height >= 0.30 && height <= 0.57 && Math.abs(a * x + c * y + e - F.FACE.cx) < 0.09
      && Math.abs(b * x + d * y + f - F.FACE.cy) < 0.09;
  }
  const src = $("face-source"), c = src.getContext("2d", { willReadFrequently: true });
  c.clearRect(0, 0, S, S); c.imageSmoothingQuality = "high";
  c.drawImage(zoomCanvas, 0, 0, S, S);
  const data = c.getImageData(0, 0, S, S);
  if (p.lift) {
    const alpha = F.cutout(data.data, S, { preserveHair: true });
    for (let i = 0; i < S * S; i++) data.data[i * 4 + 3] = Math.min(data.data[i * 4 + 3], alpha[i]);
    c.putImageData(data, 0, 0);  // the preview shows what was lifted
  }
  return F.relight(data.data, S);
}
$("face-file").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) loadPicture(f); });
$("face-camera").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) loadPicture(f); });
$("face-avatar").addEventListener("click", async () => {
  const maker = m, pending = m.load, b = $("face-avatar"); b.disabled = true;
  try {
    const url = await maker.avatar();
    if (url && maker === m && maker.load === pending) await loadPicture(url);
  } catch (e) { if (maker === m && maker.load === pending) notice(e.message); }
  b.disabled = false;
});
$("face-tilt").min = -F.MAX_TILT; $("face-tilt").max = F.MAX_TILT;
for (const [id, key] of sliders) {
  $(id).addEventListener("input", e => { if (m.photo) { m.photo[key] = Number(e.target.value); develop(); } });
}
$("face-fit").addEventListener("click", () => {
  const p = m.photo;
  p.zoom = Math.min(p.img.width, p.img.height) / F.fullPhotoSide(p.img.width, p.img.height, p.tilt);
  p.cx = p.img.width / 2; p.cy = p.img.height / 2;
  syncPhotoControls(); develop();
});
$("face-lift").addEventListener("change", e => { if (m.photo) { m.photo.lift = e.target.checked; develop(); } });
for (const b of $("face-style").children) b.addEventListener("click", () => { if (m.photo) { m.photo.style = b.dataset.style; syncPhotoControls(); develop(); } });
$("face-remove-photo").addEventListener("click", () => {
  m.usePhoto = false;
  delete m.face.photo;
  paint();
});

/* ------------------------------------------------------------ a pen */
const PENS = [[1, "Ink"], [2, "Accent"], [0, "Ground"]];
function renderPens() {
  $("face-pens").replaceChildren(...PENS.map(([v, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pen";
    b.style.setProperty("--c", v === 1 ? m.face.ink : v === 2 ? m.face.accent : m.face.ground);
    b.setAttribute("aria-pressed", String(m.pen === v));
    b.innerHTML = `<i aria-hidden="true"></i>${label}`;
    b.addEventListener("click", () => { m.pen = v; renderPens(); });
    return b;
  }));
  $("face-undo").disabled = !m.undo.length;
  $("face-clear").disabled = !m.face.touch;
}
// The pen paints touches, never the base: a new photo or new parts keep them.
function dab(x, y, first) {
  const t = F.touches(m.face), v = m.pen === 0 ? 3 : m.pen;
  if (first) m.undo.push(m.face.touch || null);
  if (t[y * F.N + x] === v && !first) return;
  t[y * F.N + x] = v;
  m.face = { ...m.face, touch: F.encode(t) };
  paint(); renderPens();
}
{
  const big = $("face-big");
  let down = false, last = null;
  const cell = e => {
    const r = big.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * F.N), Math.floor((e.clientY - r.top) / r.height * F.N)]
      .map(v => Math.max(0, Math.min(F.N - 1, v)));
  };
  big.addEventListener("pointerdown", e => {
    if (m.mode !== "draw") return;
    down = true; big.setPointerCapture(e.pointerId);
    const [x, y] = cell(e); last = `${x},${y}`; m.cursor = null; dab(x, y, true);
  });
  big.addEventListener("pointermove", e => {
    if (!down) return;
    const [x, y] = cell(e);
    if (`${x},${y}` !== last) { last = `${x},${y}`; dab(x, y, false); }
  });
  big.addEventListener("pointerup", () => { down = false; });
  big.addEventListener("keydown", e => {
    if (m.mode !== "draw") return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    m.cursor ||= [15, 15];
    if (d) { e.preventDefault(); m.cursor = [(m.cursor[0] + d[0] + F.N) % F.N, (m.cursor[1] + d[1] + F.N) % F.N]; paint(); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); dab(m.cursor[0], m.cursor[1], true); }
  });
  big.addEventListener("blur", () => { if (m.cursor) { m.cursor = null; paint(); } });
}
$("face-undo").addEventListener("click", () => {
  if (!m.undo.length) return;
  const touch = m.undo.pop();
  m.face = { ...m.face, touch: touch || undefined };
  paint(); renderPens();
});

/* ------------------------------------------------------------ the rest */
// The sticky stage's height, for the tab row that sticks under it (it changes when drawing).
if (globalThis.ResizeObserver) new ResizeObserver(([e]) => {
  $("s-face").style.setProperty("--fm-stage-h", `${Math.round(e.target.getBoundingClientRect().height)}px`);
}).observe(document.querySelector("#s-face .fm-stage"));
for (const b of $("face-modes").children) b.addEventListener("click", () => setMode(b.dataset.mode));
$("face-shuffle").addEventListener("click", () => { m.face = F.shuffle(m.face); paint(); });
$("face-clear").addEventListener("click", () => { m.undo.push(m.face.touch || null); m.face = { ...m.face, touch: undefined }; paint(); renderPens(); });
$("face-save").addEventListener("click", async () => {
  const b = $("face-save"); b.disabled = true;
  const face = F.normalize(m.face);
  if (m.usePhoto) {
    const thumb = document.createElement("canvas"); thumb.width = thumb.height = S;
    const ctx = thumb.getContext("2d");
    ctx.fillStyle = face.ground;
    ctx.fillRect(0, 0, S, S);
    ctx.drawImage(zoomCanvas, 0, 0, S, S);
    const photo = F.portraitPhoto(thumb.toDataURL("image/jpeg", 0.76));
    if (photo) face.photo = photo;
  }
  const ok = await m.onSave(face);
  b.disabled = false;
  if (!ok) notice("Couldn't keep the face. Try again.");
});
$("face-leave").addEventListener("click", () => m.onLeave());
function notice(t) { $("face-notice").hidden = false; $("face-notice").textContent = t; }
