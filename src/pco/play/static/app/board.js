// The board: an SVG of 800×800 units, the same on the desktop and the phone.
export const FILES = "abcdefgh";
export const SVGNS = "http://www.w3.org/2000/svg";
export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const reducedMotion = !!(globalThis.matchMedia && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches);

export function el(tag, attrs, text) {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
export function parseBoard(fen) {
  const out = {};
  fen.split(" ")[0].split("/").forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      out[FILES[f] + (8 - r)] = ch; f += 1;
    }
  });
  return out;
}
export const isWhite = p => p === p.toUpperCase();
export const pieceId = p => "#p-" + (isWhite(p) ? "w" : "b") + p.toUpperCase();
// Where pieces stand right after `uci` (castling, en passant, promotion): shown at once,
// before the server answers.
export function afterMove(pieces, uci) {
  const out = { ...pieces }, from = uci.slice(0, 2), to = uci.slice(2, 4), p = out[from];
  if (!p) return out;
  delete out[from];
  if (p.toUpperCase() === "K" && Math.abs(FILES.indexOf(from[0]) - FILES.indexOf(to[0])) === 2) {
    const kingside = to[0] === "g", rank = from[1];
    const rf = (kingside ? "h" : "a") + rank, rt = (kingside ? "f" : "d") + rank;
    out[rt] = out[rf]; delete out[rf];
  }
  if (p.toUpperCase() === "P" && from[0] !== to[0] && !out[to]) delete out[to[0] + from[1]];
  out[to] = uci.length > 4 ? (isWhite(p) ? uci[4].toUpperCase() : uci[4]) : p;
  return out;
}

export function makeBoard(svg) {
  const layers = {};
  for (const name of ["squares", "hl", "coords", "pieces", "dots", "arrows", "drag"]) {
    layers[name] = el("g", { class: name === "drag" ? "drag" : name });
    svg.appendChild(layers[name]);
  }
  const b = { svg, layers, view: null };
  b.flipped = () => !!b.view && b.view.orientation === "black";
  b.xy = sq => {
    const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
    return b.flipped() ? [(7 - f) * 100, r * 100] : [f * 100, (7 - r) * 100];
  };
  b.sqAt = (x, y) => {
    const c = Math.floor(x / 100), r = Math.floor(y / 100);
    if (c < 0 || c > 7 || r < 0 || r > 7) return null;
    return b.flipped() ? FILES[7 - c] + (r + 1) : FILES[c] + (8 - r);
  };
  // view: {pieces, orientation, last, lastBy ("you"|"twin"), check (side), selected, targets, anim, arrows, ghost, over}
  b.render = view => {
    b.view = view;
    const pieces = view.pieces, last = view.last ? [view.last.slice(0, 2), view.last.slice(2, 4)] : [];
    const sqs = [], hl = [], coords = [], pcs = [], dots = [];
    for (let r = 1; r <= 8; r++) for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + r, [x, y] = b.xy(sq), dark = (f + r) % 2 === 1;
      sqs.push(el("rect", { x, y, width: 100, height: 100, class: dark ? "sq-d" : "sq-l", "data-sq": sq }));
      if (last.includes(sq)) hl.push(el("rect", { x, y, width: 100, height: 100, class: view.lastBy === "you" ? "hl-human" : "hl-machine" }));
      if (sq === view.selected) hl.push(el("rect", { x, y, width: 100, height: 100, class: "hl-select" }));
      const tone = dark ? "var(--sq-light)" : "var(--sq-dark)";
      if (x === 0) coords.push(el("text", { x: 7, y: y + 18, class: "coord", fill: tone }, String(r)));
      if (y === 700) coords.push(el("text", { x: x + 84, y: 792, class: "coord", fill: tone }, FILES[f]));
    }
    if (view.check) {
      const ksq = Object.keys(pieces).find(s => pieces[s] === (view.check === "white" ? "K" : "k"));
      if (ksq) { const [x, y] = b.xy(ksq); hl.push(el("circle", { cx: x + 50, cy: y + 50, r: 50, fill: "url(#check-glow)" })); }
    }
    for (const [sq, p] of Object.entries(pieces)) {
      const [x, y] = b.xy(sq);
      const use = el("use", { href: pieceId(p), x, y, width: 100, height: 100, class: "pc", "data-sq": sq });
      if (view.ghost === sq) use.classList.add("ghost");
      if (view.anim && sq === view.anim.slice(2, 4) && !reducedMotion) {
        const [fx, fy] = b.xy(view.anim.slice(0, 2));
        use.style.transition = "none";
        use.style.transform = `translate(${fx - x}px, ${fy - y}px)`;
        requestAnimationFrame(() => requestAnimationFrame(() => { use.style.transition = ""; use.style.transform = ""; }));
      }
      pcs.push(use);
    }
    for (const t of view.targets || []) {
      const [x, y] = b.xy(t);
      dots.push(pieces[t] ? el("circle", { cx: x + 50, cy: y + 50, r: 46, class: "ring" })
                          : el("circle", { cx: x + 50, cy: y + 50, r: 14, class: "dot" }));
    }
    layers.squares.replaceChildren(...sqs);
    layers.hl.replaceChildren(...hl);
    layers.coords.replaceChildren(...coords);
    layers.pieces.replaceChildren(...pcs);
    layers.dots.replaceChildren(...dots);
    layers.arrows.replaceChildren(...(view.arrows || []).map(a => arrow(b, a.uci, a.who)));
    svg.classList.toggle("over", !!view.over);
  };
  return b;
}
export function arrow(b, uci, who) {
  const [ax, ay] = b.xy(uci.slice(0, 2)), [bx, by] = b.xy(uci.slice(2, 4));
  const x1 = ax + 50, y1 = ay + 50, x2 = bx + 50, y2 = by + 50;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const head = 34, w = 7, hw = 19, ex = x2 - ux * head, ey = y2 - uy * head, px = -uy, py = ux;
  const pts = [[x1 + px * w, y1 + py * w], [ex + px * w, ey + py * w], [ex + px * hw, ey + py * hw], [x2, y2],
               [ex - px * hw, ey - py * hw], [ex - px * w, ey - py * w], [x1 - px * w, y1 - py * w]];
  return el("polygon", { points: pts.map(p => p.join(",")).join(" "), class: "arrow " + who });
}
