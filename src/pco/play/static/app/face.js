// Faces: a 32 × 32 pixel portrait in two inks and an accent, after the 1-bit Mac portraits.
// Every bot has one: the legends' are drawn here (era characters, not likenesses), yours
// you build from parts, from a photo or by hand, and anyone else's starts from their name.
// Pure: no DOM. A face is { v, ink, ground, accent, parts } or, once drawn on, { ..., px }.

export const N = 32;
const GROUND = 0, INK = 1, ACCENT = 2;

/* ------------------------------------------------------------ colours */
// Inks are deep and grounds are light, so every ink reads on every ground (>= 4.5:1).
export const INKS = [
  ["Ink", "#191816"], ["Navy", "#1B2B52"], ["Cobalt", "#1F3FBF"], ["Teal", "#0E4D52"],
  ["Forest", "#1E4A2E"], ["Oxblood", "#6E1A1A"], ["Umber", "#4E3116"], ["Slate", "#36404A"],
];
export const GROUNDS = [
  ["Paper", "#F3F0E9"], ["Butter", "#F5E7B8"], ["Peach", "#F7D9C4"], ["Blush", "#F4D3D8"],
  ["Sky", "#D3E3F3"], ["Mint", "#D2EBDA"], ["Stone", "#E2DED6"], ["White", "#FFFFFF"],
];
export const ACCENTS = [
  ["Tomato", "#E2412B"], ["Coral", "#F07C62"], ["Amber", "#E9A21F"], ["Leaf", "#3FA45B"],
  ["Sky", "#3B8FE0"], ["Rose", "#E46C9B"], ["Ochre", "#B07A1E"], ["Ink", "#191816"],
];

function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/* ------------------------------------------------------------ parts */
// Each part is a list of [id, label]. The first is the default.
export const PARTS = {
  head: [["oval", "Oval"], ["round", "Round"], ["long", "Long"], ["jaw", "Square"]],
  hair: [["crop", "Crop"], ["part", "Side part"], ["slick", "Slicked"], ["center", "Centre part"],
    ["wavy", "Wavy"], ["curly", "Curly"], ["afro", "Afro"], ["long", "Long"], ["bob", "Bob"],
    ["bun", "Bun"], ["spiky", "Spiky"], ["mohawk", "Mohawk"], ["sides", "Receding"], ["none", "None"],
    ["pixie", "Pixie"], ["braids", "Braids"], ["long-waves", "Long waves"],
    ["locs", "Locs"], ["coils", "Coils"], ["buzz", "Buzz"]],
  brows: [["line", "Straight"], ["arch", "Arched"], ["thick", "Thick"], ["cross", "Cross"],
    ["raised", "Raised"], ["none", "None"]],
  eyes: [["dot", "Dots"], ["bead", "Beads"], ["ring", "Wide"], ["happy", "Smiling"],
    ["sleepy", "Sleepy"], ["stare", "Stare"], ["lashes", "Lashes"], ["wink", "Wink"]],
  nose: [["line", "Line"], ["button", "Button"], ["dots", "Nostrils"], ["long", "Long"], ["none", "None"]],
  mouth: [["smile", "Smile"], ["line", "Flat"], ["grin", "Grin"], ["smirk", "Smirk"], ["open", "Oh"],
    ["frown", "Frown"]],
  beard: [["none", "None"], ["stubble", "Stubble"], ["full", "Full"], ["mustache", "Mustache"],
    ["handlebar", "Handlebar"], ["goatee", "Goatee"], ["long", "Long"]],
  glasses: [["none", "None"], ["round", "Round"], ["square", "Square"], ["shades", "Shades"],
    ["monocle", "Monocle"]],
  hat: [["none", "None"], ["tophat", "Top hat"], ["cap", "Flat cap"], ["beanie", "Beanie"],
    ["scarf", "Hijab"], ["phones", "Headphones"], ["clip", "Hair clip"],
    ["turban", "Turban"], ["wrap", "Headwrap"], ["kufi", "Kufi"]],
  wear: [["tee", "Tee"], ["collar", "Collar"], ["tie", "Tie"], ["bowtie", "Bow tie"],
    ["turtleneck", "Turtleneck"], ["hoodie", "Hoodie"], ["necklace", "Necklace"]],
  cheeks: [["none", "None"], ["blush", "Blush"], ["freckles", "Freckles"], ["bindi", "Bindi"], ["nosering", "Nose ring"]],
  ears: [["plain", "Plain"], ["stud", "Studs"], ["hoop", "Hoops"], ["drop", "Drop earrings"], ["aid", "Hearing aid"]],
};
export const PART_ORDER = ["hair", "eyes", "brows", "nose", "mouth", "beard", "glasses", "hat", "wear",
  "cheeks", "ears", "head"];
// The maker's tabs: every part in as few places as a person looks for it.
export const GROUPS = [
  ["face", "Face", ["head", "cheeks"]],
  ["hair", "Hair", ["hair"]],
  ["eyes", "Eyes", ["eyes", "brows", "glasses"]],
  ["mouth", "Mouth", ["mouth", "nose", "beard"]],
  ["hat", "Headwear", ["hat"]],
  ["wear", "Wear", ["wear", "ears"]],
];
// Parts that take the accent, so the accent row says where it goes.
export const ACCENT_PARTS = { tie: 1, bowtie: 1, blush: 1, stud: 1, hoop: 1, drop: 1, beanie: 1, scarf: 1, phones: 1, tophat: 1,
  hoodie: 1, monocle: 1, clip: 1, necklace: 1, turban: 1, wrap: 1, bindi: 1, nosering: 1, aid: 1 };

export const LOOKS = [
  ["Soft bob", { hair: "bob", brows: "arch", eyes: "lashes", nose: "button", ears: "hoop", wear: "necklace" }],
  ["Braids", { hair: "braids", head: "round", eyes: "bead", cheeks: "freckles", ears: "stud" }],
  ["Short layers", { hair: "pixie", brows: "arch", eyes: "happy", glasses: "round", ears: "drop", hat: "clip" }],
  ["Long waves", { hair: "long-waves", head: "long", eyes: "ring", nose: "dots", wear: "turtleneck" }],
  ["Locs", { hair: "locs", eyes: "happy", brows: "thick", mouth: "grin", wear: "hoodie" }],
  ["Hijab", { hat: "scarf", eyes: "lashes", brows: "arch", nose: "button", cheeks: "blush" }],
  ["Turban", { hat: "turban", eyes: "bead", brows: "thick", glasses: "square", wear: "collar" }],
  ["Coils", { hair: "coils", head: "round", eyes: "ring", ears: "hoop", cheeks: "bindi" }],
];

/* ------------------------------------------------------------ drawing */
const CX = 16;  // pixel centres run 0.5 … 31.5, so the mirror line is 16
const HEADS = { oval: [8.5, 10.5, 2], round: [9.5, 10, 2], long: [7.5, 11, 2], jaw: [8.5, 10.5, 3.2] };
const CY = 14.5;

function canvas() { return new Uint8Array(N * N); }
const at = (g, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? GROUND : g[y * N + x]);
function set(g, x, y, v) { if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = v; }
// Draw on the left half; the right is its mirror (x -> 31 - x).
function both(g, x, y, v) { set(g, x, y, v); set(g, N - 1 - x, y, v); }
function mask(test) {
  const m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[y * N + x] = test(x + 0.5, y + 0.5, x, y) ? 1 : 0;
  return m;
}
const inM = (m, x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x] === 1;
// Fill a mask with `fill`, then trace its edge (inside pixels with a 4-neighbour outside) in ink.
function stamp(g, m, fill = GROUND, edge = INK, texture = null) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inM(m, x, y)) continue;
    const out = (a, b) => a >= 0 && b >= 0 && a < N && b < N && !inM(m, a, b);  // the frame's edge is no edge
    const rim = out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1);
    g[y * N + x] = rim && edge !== null ? edge : texture ? texture(x, y) : fill;
  }
}
const ellipse = (cx, cy, rx, ry, p = 2) => (x, y) => Math.abs((x - cx) / rx) ** p + Math.abs((y - cy) / ry) ** p <= 1;
function headTest(kind) {
  const [rx, ry, p] = HEADS[kind] || HEADS.oval;
  return (x, y) => (y < CY ? ellipse(CX, CY, rx, ry)(x, y) : ellipse(CX, CY, rx, ry, p)(x, y));
}
const checker = (x, y) => ((x + y) % 2 ? GROUND : INK);
const sparse = (x, y) => ((x % 2 === 0 && y % 2 === 0) || ((x + 1) % 4 === 0 && (y + 1) % 4 === 0) ? INK : GROUND);

function shoulders(g, wear) {
  const body = mask(ellipse(CX, 37, 16.5, 10.5));
  if (wear === "turtleneck") stamp(g, body, INK);
  else if (wear === "hoodie") stamp(g, body, ACCENT);
  else stamp(g, body, GROUND);
  // neck
  const neck = mask((x, y) => Math.abs(x - CX) < 3.4 && y > 21 && y < 28.5);
  stamp(g, neck, GROUND);
  if (wear === "turtleneck") {
    for (let y = 25; y < 29; y++) for (let x = 12; x < 20; x++) set(g, x, y, INK);
    for (let x = 13; x < 19; x++) set(g, x, 26, GROUND);
  } else if (wear === "hoodie") {
    const hood = mask((x, y) => ellipse(CX, 27.5, 7.5, 3.2)(x, y));
    stamp(g, hood, GROUND);
    for (let y = 28; y < 32; y++) both(g, 14, y, INK);
  } else if (wear === "tee") {
    for (let x = 12; x < 20; x++) set(g, x, 28 - (x > 13 && x < 18 ? 0 : 1), INK);
    set(g, 13, 28, INK); set(g, 18, 28, INK);
  } else if (wear === "necklace") {
    for (let x = 10; x < 16; x++) both(g, x, 29 + Math.min(1, Math.floor((x - 10) / 3)), ACCENT);
  } else {  // a collar opening in a V
    for (let i = 0; i < 4; i++) { both(g, 11 + i, 27 + i, INK); both(g, 10 + i, 27 + i, INK); }
    for (let i = 0; i < 3; i++) both(g, 12 + i, 26 + i, GROUND);
    both(g, 12, 27, INK);
    if (wear === "tie") {
      for (let y = 28; y < 32; y++) for (let x = 15; x < 17; x++) set(g, x, y, ACCENT);
      set(g, 14, 30, ACCENT); set(g, 17, 30, ACCENT); set(g, 14, 31, ACCENT); set(g, 17, 31, ACCENT);
      for (let x = 14; x < 18; x++) set(g, x, 27, INK);
    } else if (wear === "bowtie") {
      for (let y = 27; y < 31; y++) for (let x = 11; x < 15; x++) both(g, x, y, GROUND);  // the bow sits over the V
      for (const [x, y] of [[11, 27], [12, 27], [11, 28], [12, 28], [13, 28], [14, 28], [11, 29], [12, 29]]) both(g, x, y, ACCENT);
      set(g, 15, 28, INK); set(g, 16, 28, INK);
    }
  }
}

function ears(g, head) {
  const [rx] = HEADS[head] || HEADS.oval;
  const ex = Math.round(CX - rx) - 1;  // left ear column
  const ear = mask((x, y) => ellipse(ex + 1.5, 15.5, 2, 3)(x, y) || ellipse(N - ex - 1.5, 15.5, 2, 3)(x, y));
  stamp(g, ear, GROUND);
  both(g, ex + 1, 15, INK); both(g, ex + 1, 16, INK);
}
function earrings(g, head, kind) {
  const [rx] = HEADS[head] || HEADS.oval;
  const ex = Math.round(CX - rx) - 1;
  if (kind === "stud") both(g, ex + 1, 18, ACCENT);
  if (kind === "hoop") { both(g, ex, 19, ACCENT); both(g, ex + 1, 20, ACCENT); both(g, ex + 2, 19, ACCENT); }
  if (kind === "drop") {
    both(g, ex + 1, 18, ACCENT); both(g, ex + 1, 20, ACCENT);
    both(g, ex, 21, ACCENT); both(g, ex + 1, 22, ACCENT); both(g, ex + 2, 21, ACCENT);
  }
  if (kind === "aid") {  // behind the ear, a curve of accent from its top to the lobe
    for (let y = 13; y < 18; y++) set(g, ex - 1, y, ACCENT);
    set(g, ex, 12, ACCENT); set(g, ex, 18, ACCENT);
  }
}

const EY = 14;  // the eyes' row
function eyes(g, kind) {
  const L = 11;  // left eye's left column; the right eye mirrors it
  const eye = (k, side) => {
    const put = (dx, dy, v = INK) => (side === "l" ? set(g, L + dx, EY + dy, v) : set(g, N - 1 - (L + dx), EY + dy, v));
    if (k === "dot") { put(1, 0); put(1, 1); }
    else if (k === "bead") { put(0, 0); put(1, 0); put(0, 1); put(1, 1); }
    else if (k === "ring") { for (const [dx, dy] of [[0, 0], [1, -1], [2, -1], [3, 0], [0, 1], [3, 1], [1, 2], [2, 2]]) put(dx, dy); put(2, 0); put(2, 1); }
    else if (k === "happy") { put(0, 1); put(1, 0); put(2, 0); put(3, 1); }
    else if (k === "sleepy") { put(0, 0); put(1, 0); put(2, 0); put(3, 0); put(1, 1); put(2, 1); }
    else if (k === "stare") { put(0, 0); put(1, 0); put(2, 0); put(3, 0); put(1, 1); put(2, 1); put(0, -1); put(3, -1, INK); }
    else if (k === "lashes") { put(0, 0); put(1, 0); put(0, 1); put(1, 1); put(-1, -1); }
  };
  if (kind === "wink") { eye("bead", "l"); eye("happy", "r"); }
  else { eye(kind, "l"); eye(kind, "r"); }
}
function brows(g, kind) {
  const y = EY - 3;
  if (kind === "line") for (let x = 10; x < 14; x++) both(g, x, y, INK);
  else if (kind === "arch") { both(g, 10, y, INK); both(g, 11, y - 1, INK); both(g, 12, y - 1, INK); both(g, 13, y, INK); }
  else if (kind === "thick") for (let x = 10; x < 14; x++) { both(g, x, y, INK); both(g, x, y - 1, INK); }
  else if (kind === "cross") { both(g, 10, y - 1, INK); both(g, 11, y - 1, INK); both(g, 12, y, INK); both(g, 13, y, INK); both(g, 14, y + 1, INK); }
  else if (kind === "raised") { both(g, 10, y - 1, INK); both(g, 11, y - 2, INK); both(g, 12, y - 2, INK); both(g, 13, y - 1, INK); }
}
function nose(g, kind) {
  if (kind === "line") { for (let y = EY; y < 18; y++) set(g, 16, y, INK); set(g, 15, 18, INK); set(g, 16, 18, INK); }
  else if (kind === "button") { set(g, 14, 17, INK); set(g, 15, 18, INK); set(g, 16, 18, INK); set(g, 17, 17, INK); }
  else if (kind === "dots") { set(g, 14, 18, INK); set(g, 17, 18, INK); }
  else if (kind === "long") { for (let y = EY - 1; y < 19; y++) set(g, 16, y, INK); set(g, 17, 18, INK); set(g, 14, 18, INK); set(g, 15, 19, INK); }
}
const MY = 21;  // the mouth's row
function mouth(g, kind) {
  if (kind === "smile") { both(g, 12, MY - 1, INK); for (let x = 13; x < 16; x++) both(g, x, MY, INK); }
  else if (kind === "line") for (let x = 13; x < 16; x++) both(g, x, MY, INK);
  else if (kind === "frown") { both(g, 12, MY + 1, INK); for (let x = 13; x < 16; x++) both(g, x, MY, INK); }
  else if (kind === "grin") {
    for (let x = 12; x < 16; x++) { both(g, x, MY - 1, INK); both(g, x, MY, GROUND); }
    for (let x = 13; x < 16; x++) both(g, x, MY + 1, INK);
    both(g, 11, MY - 2, INK); both(g, 12, MY, INK);
  } else if (kind === "smirk") { for (let x = 13; x < 19; x++) set(g, x, MY, INK); set(g, 19, MY - 1, INK); }
  else if (kind === "open") { set(g, 15, MY - 1, INK); set(g, 16, MY - 1, INK); both(g, 14, MY, INK); set(g, 15, MY + 1, INK); set(g, 16, MY + 1, INK); }
}
function cheeks(g, kind) {
  if (kind === "blush") for (let x = 9; x < 11; x++) { both(g, x, 18, ACCENT); }
  else if (kind === "freckles") { both(g, 10, 17, INK); both(g, 12, 18, INK); both(g, 9, 19, INK); }
  else if (kind === "bindi") { set(g, 15, EY - 5, ACCENT); set(g, 16, EY - 5, ACCENT); }
  else if (kind === "nosering") { set(g, 13, 18, ACCENT); set(g, 13, 19, ACCENT); set(g, 14, 19, ACCENT); }
}
function beard(g, kind, headM) {
  if (kind === "none") return;
  if (kind === "mustache" || kind === "handlebar") {
    for (let x = 12; x < 16; x++) { both(g, x, MY - 2, INK); if (x > 12) both(g, x, MY - 1, INK); }
    if (kind === "handlebar") { both(g, 11, MY - 1, INK); both(g, 10, MY - 2, INK); both(g, 10, MY - 3, INK); }
    return;
  }
  if (kind === "goatee") {
    for (const [x, y] of [[14, MY + 2], [15, MY + 2], [15, MY + 3]]) both(g, x, y, INK);
    return;
  }
  // full or stubble (or the start of a long one): the jaw, below the cheekbones, around the mouth
  const tex = kind === "stubble" ? sparse : checker;
  for (let y = 17; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inM(headM, x, y) || at(g, x, y) !== GROUND) continue;
    const jaw = y >= 19 || Math.abs(x + 0.5 - CX) > 6.2;
    if (jaw && !(y === MY && Math.abs(x + 0.5 - CX) < 4)) set(g, x, y, tex(x, y));
  }
  if (kind === "full") for (let x = 12; x < 16; x++) both(g, x, MY - 1, INK);
  if (kind === "long") {  // the full beard, carried on below the chin
    const fall = mask((x, y) => y > 21 && ellipse(CX, 22.5, 6.6, 7.5, 2.4)(x, y));
    stamp(g, fall, INK, INK, checker);
    for (let x = 12; x < 16; x++) both(g, x, MY - 1, INK);
    for (let x = 13; x < 16; x++) both(g, x, MY, GROUND);
  }
}

// Hair: an outer shape, minus the face below the hairline. `texture` fills it.
function hair(g, kind, head, headM) {
  if (kind === "none") return;
  const [rx, ry] = HEADS[head] || HEADS.oval;
  const top = CY - ry;  // the head's top edge
  let hairline = top + 5.2, outer, texture = null, after = null, edge = INK;
  const cap = ellipse(CX, CY, rx + 1, ry + 1);
  switch (kind) {
    case "crop": outer = (x, y) => cap(x, y) && y < top + 6; hairline = top + 5; break;
    case "part": outer = (x, y) => cap(x, y) && (y < top + 6.5 || (Math.abs(x - CX) > rx - 1.2 && y < CY + 0.5));
      hairline = top + 6;
      after = () => { for (let y = Math.round(top); y < top + 4; y++) set(g, 12, y, GROUND); set(g, 11, Math.round(top + 4), GROUND); }; break;
    case "slick": outer = (x, y) => cap(x, y) && y < top + 5.5; hairline = top + 5;
      after = () => { for (let i = 0; i < 6; i++) set(g, 12 + i, Math.round(top + 1 + i * 0.4), GROUND); for (let i = 0; i < 4; i++) set(g, 19 + i, Math.round(top + 2.5 + i * 0.6), GROUND); }; break;
    case "center": outer = (x, y) => ellipse(CX, CY - 1, rx + 1.6, ry + 0.6)(x, y) && (y < top + 6 || (Math.abs(x - CX) > rx - 0.2 && y < CY));
      hairline = top + 5.5;
      after = () => { for (let y = 0; y < top + 3; y++) { set(g, 15, y, GROUND); set(g, 16, y, GROUND); } set(g, 14, Math.round(top + 3), GROUND); set(g, 17, Math.round(top + 3), GROUND); }; break;
    case "wavy": outer = (x, y) => ellipse(CX, CY - 2, rx + 2.4, ry + 1)(x, y) && y < top + 7;
      hairline = top + 5.5;
      texture = (x, y) => ((y - Math.round(top)) % 3 === 1 && (x + y) % 4 < 2 ? GROUND : INK); break;
    case "curly": outer = (x, y) => ellipse(CX, CY - 1.5, rx + 2.5, ry + 1.6)(x, y) && y < top + 7.5;
      hairline = top + 5.5; texture = (x, y) => ((x % 3 === 1 && y % 3 === 1) ? GROUND : INK); break;
    case "afro": outer = (x, y) => ellipse(CX, CY - 3, rx + 5.5, ry + 2.5)(x, y) && y < CY + 3;
      hairline = top + 5; texture = (x, y) => ((x + 2 * y) % 4 === 0 ? GROUND : INK); break;
    case "long": outer = (x, y) => (ellipse(CX, CY, rx + 2.5, ry + 1.5)(x, y) && y < top + 6) || (Math.abs(x - CX) > rx - 1 && Math.abs(x - CX) < rx + 2.6 && y >= top + 3 && y < 27);
      hairline = top + 5.5; break;
    case "bob": outer = (x, y) => (ellipse(CX, CY, rx + 2.5, ry + 1.5)(x, y) && y < top + 6.5) || (Math.abs(x - CX) > rx - 1.5 && Math.abs(x - CX) < rx + 2.6 && y >= top + 3 && y < CY + 6);
      hairline = top + 6; break;
    case "bun": outer = (x, y) => (cap(x, y) && y < top + 5.5) || ellipse(CX, top - 1.2, 3, 2.6)(x, y); hairline = top + 5; break;
    case "spiky": outer = (x, y) => (cap(x, y) && y < top + 5.5) || (y < top + 2 && y > top - 3.5 + 1.6 * Math.abs(((Math.abs(x - CX) + 1) % 4) - 2) && Math.abs(x - CX) < rx);
      hairline = top + 5; break;
    case "mohawk": outer = (x, y) => Math.abs(x - CX) < 2.2 && y > top - 3 && y < top + 4.5; hairline = top + 4; break;
    case "sides": outer = (x, y) => cap(x, y) && Math.abs(x - CX) > rx - 1.8 && y > top + 3.5 && y < CY + 1; hairline = top; break;
    case "pixie":
      outer = (x, y) => cap(x, y) && y < top + 5 + Math.max(0, (CX - x) * .55);
      hairline = top + 8; break;
    case "braids":
      outer = (x, y) => (cap(x, y) && y < top + 5.5) ||
        (y >= top + 6 && y < 29 && Math.abs(Math.abs(x - CX) - rx - 1) < 1.8 + (Math.floor(y) % 4 < 2 ? .4 : 0));
      after = () => { both(g, Math.round(CX - rx) - 1, 27, ACCENT); both(g, Math.round(CX - rx), 27, ACCENT); };
      texture = (x, y) => y > top + 6 && (x + y) % 4 === 0 ? GROUND : INK; break;
    case "long-waves":
      outer = (x, y) => (ellipse(CX, CY, rx + 2.5, ry + 1.5)(x, y) && y < top + 6) ||
        (y >= top + 4 && y < 28 && Math.abs(Math.abs(x - CX) - rx - .8 - Math.sin(y * .8)) < 2.2);
      hairline = top + 6;
      texture = (x, y) => (x + Math.round(Math.sin(y * .8))) % 4 === 0 ? GROUND : INK; break;
    case "locs":  // thick ropes from the crown to the shoulders
      outer = (x, y) => (ellipse(CX, CY - 1, rx + 2.6, ry + 1.4)(x, y) && y < top + 6) ||
        (y >= top + 4 && y < 29 && Math.abs(x - CX) > rx - 1.4 && Math.abs(x - CX) < rx + 3.4);
      hairline = top + 5.5;
      texture = (x, y) => { const u = Math.floor(Math.abs(x + 0.5 - CX));  // mirrored: parted at the centre
        return y > top + 5 ? (u % 3 === 2 ? GROUND : INK) : ((u + y) % 4 === 0 ? GROUND : INK); }; break;
    case "coils":  // a tight, rounded crown of curls
      outer = (x, y) => ellipse(CX, CY - 2.2, rx + 2.2, ry + 1.6)(x, y) && y < top + 6.5;
      hairline = top + 5.2;
      texture = (x, y) => { const u = Math.floor(Math.abs(x + 0.5 - CX)); return y % 2 === 1 && (u + (y % 4 === 1 ? 0 : 2)) % 3 === 0 ? GROUND : INK; }; break;
    case "buzz":  // close to the head: a stipple, no outline
      outer = (x, y) => cap(x, y) && y < top + 5; hairline = top + 4.6;
      edge = null; texture = (x, y) => ((x + y) % 2 === 0 ? INK : GROUND); break;
    default: return;
  }
  const m = mask((x, y) => outer(x, y) && !(inM(headM, Math.floor(x), Math.floor(y)) && y > hairline));
  stamp(g, m, INK, edge, texture);
  if (after) after();
}

function hat(g, kind, head) {
  const [rx, ry] = HEADS[head] || HEADS.oval;
  const top = Math.round(CY - ry);
  if (kind === "tophat") {
    const crown = mask((x, y) => Math.abs(x - CX) < 5.6 && y < top + 2.5);
    stamp(g, crown, INK);
    for (let x = 10; x < 22; x++) set(g, x, top + 1, ACCENT);
    for (let x = Math.round(CX - rx - 2); x < Math.round(CX + rx + 2); x++) { set(g, x, top + 3, INK); set(g, x, top + 2, INK); }
  } else if (kind === "cap") {
    const crown = mask((x, y) => ellipse(CX + 0.6, CY - 1, rx + 1.6, ry)(x, y) && y < top + 4.5);
    stamp(g, crown, GROUND, INK, (x, y) => (x % 3 === 0 && y < top + 3 ? INK : GROUND));
    for (let x = Math.round(CX - rx + 1); x < Math.round(CX + rx + 3); x++) set(g, x, top + 4, INK);
    for (let x = Math.round(CX - rx + 3); x < Math.round(CX + rx + 1); x++) set(g, x, top + 5, INK);
  } else if (kind === "beanie") {
    const crown = mask((x, y) => ellipse(CX, CY - 0.5, rx + 1.2, ry + 0.5)(x, y) && y < top + 5.5);
    stamp(g, crown, ACCENT, INK, (x, y) => (y === top + 4 || y === top + 3 ? (x % 2 ? INK : ACCENT) : ACCENT));
    const pom = mask(ellipse(CX, top - 1, 1.8, 1.6)); stamp(g, pom, ACCENT, INK);
  } else if (kind === "scarf") {
    const outer = mask((x, y) => (ellipse(CX, CY + 0.5, rx + 2.6, ry + 2.2)(x, y) || (y > CY + 4 && Math.abs(x - CX) < rx + 4.5 && y < 29.5)));
    const face = (x, y) => ellipse(CX, CY + 2.2, rx - 0.8, ry - 2.4)(x, y);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!inM(outer, x, y) || face(x + 0.5, y + 0.5)) continue;
      const rim = !inM(outer, x - 1, y) || !inM(outer, x + 1, y) || !inM(outer, x, y - 1) || !inM(outer, x, y + 1)
        || face(x - 0.5, y + 0.5) || face(x + 1.5, y + 0.5) || face(x + 0.5, y - 0.5) || face(x + 0.5, y + 1.5);
      set(g, x, y, rim ? INK : ACCENT);
    }
  } else if (kind === "phones") {
    const band = mask((x, y) => ellipse(CX, CY, rx + 2, ry + 1.6)(x, y) && !ellipse(CX, CY, rx + 0.8, ry + 0.4)(x, y) && y < CY - 1);
    stamp(g, band, INK, INK);
    const cup = mask((x, y) => Math.abs(Math.abs(x - CX) - (rx + 1)) < 1.6 && Math.abs(y - (CY + 0.5)) < 2.8);
    stamp(g, cup, ACCENT, INK);
  } else if (kind === "clip") {
    for (let x = 10; x < 14; x++) set(g, x, top + (x < 12 ? 5 : 4), ACCENT);
  } else if (kind === "turban") {  // wrapped folds rising to a peak over the brow
    const crown = mask((x, y) => ellipse(CX, top + 1, rx + 2.4, 6.2)(x, y) && y < top + 5.6);
    stamp(g, crown, ACCENT, INK, (x, y) => ((x - y + 64) % 5 === 0 && x < CX + 1) || ((x + y) % 5 === 0 && x >= CX) ? INK : ACCENT);
    for (let y = top - 4; y < top + 3; y++) set(g, 15 + (y < top ? 1 : 0), y, INK);
  } else if (kind === "wrap") {  // a tall headwrap with a knot to one side
    const crown = mask((x, y) => (ellipse(CX, top - 0.5, rx + 2.2, 7)(x, y) && y < top + 5.6));
    stamp(g, crown, ACCENT, INK, (x, y) => (y % 3 === 0 && y < top + 4 ? INK : ACCENT));
    stamp(g, mask(ellipse(CX + 5.5, top - 1.8, 2.6, 2)), ACCENT, INK);  // the knot, to one side
  } else if (kind === "kufi") {  // a small round cap
    const crown = mask((x, y) => ellipse(CX, top + 2, rx + 0.8, 4.2)(x, y) && y < top + 3.6);
    stamp(g, crown, GROUND, INK, (x, y) => ((x + 2 * y) % 4 === 0 ? INK : GROUND));
  }
}

function glasses(g, kind) {
  const ring = (x0, fill) => {
    for (let x = x0; x < x0 + 5; x++) { set(g, x, EY - 2, INK); set(g, x, EY + 2, INK); }
    for (let y = EY - 1; y < EY + 2; y++) { set(g, x0 - 1, y, INK); set(g, x0 + 5, y, INK); }
    if (fill) for (let y = EY - 1; y < EY + 2; y++) for (let x = x0; x < x0 + 5; x++) set(g, x, y, INK);
  };
  if (kind === "round") {
    for (const x0 of [10, 17]) {
      for (const [dx, dy] of [[1, -2], [2, -2], [3, -2], [0, -1], [4, -1], [0, 0], [4, 0], [0, 1], [4, 1], [1, 2], [2, 2], [3, 2]]) set(g, x0 + dx, EY + dy, INK);
    }
    set(g, 15, EY - 1, INK); set(g, 16, EY - 1, INK);
  } else if (kind === "square" || kind === "shades") {
    ring(10, kind === "shades"); ring(17, kind === "shades");
    set(g, 15, EY - 1, INK); set(g, 16, EY - 1, INK);
    if (kind === "shades") { set(g, 11, EY - 1, GROUND); set(g, 18, EY - 1, GROUND); }
  } else if (kind === "monocle") {
    for (const [dx, dy] of [[1, -2], [2, -2], [3, -2], [0, -1], [4, -1], [0, 0], [4, 0], [0, 1], [4, 1], [1, 2], [2, 2], [3, 2]]) set(g, 17 + dx, EY + dy, INK);
    for (let i = 0; i < 6; i++) set(g, 21 + (i > 2 ? 1 : 0), EY + 3 + i, ACCENT);
  }
}

// The parts drawn back to front into a grid of GROUND / INK / ACCENT.
const HIDES_HAIR = { scarf: 1, turban: 1, wrap: 1 };
const LONG_HAIR = ["long", "bob", "braids", "long-waves", "locs"];
export function compose(parts) {
  const p = { ...defaults(), ...(parts || {}) };
  const g = canvas();
  shoulders(g, p.wear);
  const headM = mask(headTest(p.head));
  if (p.hat !== "scarf") ears(g, p.head);
  stamp(g, headM, GROUND);
  cheeks(g, p.cheeks);
  brows(g, p.brows);
  eyes(g, p.eyes);
  nose(g, p.nose);
  mouth(g, p.mouth);
  beard(g, p.beard, headM);
  if (p.beard === "mustache" || p.beard === "handlebar") beard(g, p.beard, headM);  // over the mouth
  if (!HIDES_HAIR[p.hat] && p.hat !== "tophat" && p.hat !== "beanie" && p.hat !== "cap") hair(g, p.hair, p.head, headM);
  else if (p.hat === "tophat" || p.hat === "cap") hair(g, p.hair === "none" ? "none" : ["afro", "curly", "coils", ...LONG_HAIR].includes(p.hair) ? p.hair : "sides", p.head, headM);
  else if (p.hat === "beanie" && LONG_HAIR.includes(p.hair)) hair(g, p.hair, p.head, headM);
  hat(g, p.hat, p.head);
  if (p.hat !== "scarf") earrings(g, p.head, p.ears);
  glasses(g, p.glasses);
  return g;
}

/* ------------------------------------------------------------ faces */
export function defaults() {
  return Object.fromEntries(Object.entries(PARTS).map(([k, opts]) => [k, opts[0][0]]));
}
const hex = /^#[\da-f]{6}$/i;
export function portraitPhoto(value) {
  return typeof value === "string" && value.length <= 24_000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : undefined;
}
const isHex = x => typeof x === "string" && hex.test(x);
// A face read from storage or a file: keep only what is known, fall back to the defaults.
export function normalize(f, seed = "") {
  const base = seeded(seed);
  if (!f || typeof f !== "object") return base;
  const out = { v: 1, ink: isHex(f.ink) ? f.ink : base.ink, ground: isHex(f.ground) ? f.ground : base.ground,
    accent: isHex(f.accent) ? f.accent : base.accent, parts: { ...base.parts } };
  if (f.parts && typeof f.parts === "object") {
    for (const [k, opts] of Object.entries(PARTS)) if (opts.some(o => o[0] === f.parts[k])) out.parts[k] = f.parts[k];
  }
  if (typeof f.px === "string" && decode(f.px)) out.px = f.px;
  if (typeof f.touch === "string" && decode(f.touch, 3)) out.touch = f.touch;
  const photo = portraitPhoto(f.photo);
  if (photo) out.photo = photo;
  return out;
}
// A face is a base (its parts, or the pixels a photo gave) and, on top, the touches a person
// painted: 0 untouched, 1 ink, 2 accent, 3 ground. Touches outlive a new photo, a new screen
// or new parts, so a face can be corrected a little at a time and keep every correction.
export function grid(face) {
  const g = (face.px && decode(face.px)) || compose(face.parts);
  const t = face.touch && decode(face.touch, 3);
  if (t) for (let i = 0; i < N * N; i++) if (t[i]) g[i] = t[i] === 3 ? GROUND : t[i];
  return g;
}
export const touches = face => (face.touch && decode(face.touch, 3)) || canvas();

// The same name always gives the same face (FNV-1a into a small LCG).
function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 2 ** 32; };
}
// Weighted: plain faces are common, props are rare, so a crowd of bots still reads as people.
const ODDS = { beard: [18, 1, 1, 1, 0.3, 0.6, 0.5], glasses: [6, 1.2, 1.2, 0.5, 0.15],
  hat: [10, 0.2, 0.6, 0.8, 0.6, 0.6, 0.7, 0.6, 0.5, 0.4],
  cheeks: [3, 1, 1, 0.5, 0.4], ears: [5, 1, 0.6, 0.8, 0.3],
  hair: [3, 2, 1, 0.6, 1.5, 1.5, 1, 1.5, 1.5, 0.8, 1, 0.3, 0.8, 0.8, 1.6, 1.5, 1.8, 1.2, 1.4, 1.2] };
function pick(r, opts, odds) {
  const w = odds || opts.map(() => 1), total = w.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < opts.length; i++) { x -= w[i]; if (x < 0) return opts[i]; }
  return opts[opts.length - 1];
}
export function seeded(seed) {
  const r = rng(seed || "you");
  const parts = {};
  for (const [k, opts] of Object.entries(PARTS)) parts[k] = pick(r, opts, ODDS[k])[0];
  return { v: 1, ink: pick(r, INKS)[1], ground: pick(r, GROUNDS)[1], accent: pick(r, ACCENTS.slice(0, 7))[1], parts };
}
export function shuffle(face, r = Math.random) {
  const parts = {};
  for (const [k, opts] of Object.entries(PARTS)) parts[k] = pick(r, opts, ODDS[k])[0];
  return { ...face, parts, px: undefined };  // touches stay
}

/* ------------------------------------------------------------ storage */
// Two bits a pixel, base64: 1,024 pixels in 344 characters.
export function encode(g) {
  const bytes = new Uint8Array(N * N / 4);
  for (let i = 0; i < N * N; i++) bytes[i >> 2] |= (g[i] & 3) << ((i & 3) * 2);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
export function decode(s, max = 2) {
  let bin;
  try { bin = atob(s); } catch { return null; }
  if (bin.length !== N * N / 4) return null;
  const g = canvas();
  for (let i = 0; i < N * N; i++) g[i] = Math.min(max, (bin.charCodeAt(i >> 2) >> ((i & 3) * 2)) & 3);
  return g;
}

/* ------------------------------------------------------------ drawing it */
// One path per colour, built from horizontal runs: crisp at any size, a few hundred bytes.
export function svg(face, { title = "" } = {}) {
  const g = grid(face), d = ["", "", ""];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N;) {
      const v = g[y * N + x];
      let e = x + 1;
      while (e < N && g[y * N + e] === v) e++;
      if (v) d[v] += `M${x} ${y}h${e - x}v1h${x - e}z`;
      x = e;
    }
  }
  const ground = isHex(face.ground) ? face.ground : GROUNDS[0][1];
  const ink = isHex(face.ink) ? face.ink : INKS[0][1];
  const accent = isHex(face.accent) ? face.accent : ACCENTS[0][1];
  const t = title ? `<title>${title.replace(/[<&>"]/g, "")}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges"${title ? ' role="img"' : ' aria-hidden="true"'}>${t}`
    + `<rect width="${N}" height="${N}" fill="${ground}"/><path fill="${ink}" d="${d[1]}"/><path fill="${accent}" d="${d[2]}"/></svg>`;
}

/* ------------------------------------------------------------ from a picture */
// Any picture to 1-bit: a square crop (zoom, pan), grey, stretched between its 2nd and 98th
// percentile so a dark, washed-out or low-contrast avatar still has a full range, then the
// light and contrast of the ASCII studio's engine, then one of three screens. Transparent
// pixels count as ground, so a logo on nothing comes out on paper.
// `rgba` is N*N*4 bytes already scaled to the grid; returns a grid of GROUND / INK.
// Selected on the worldwide portrait benchmark in scripts/portrait_bench.mjs.
const portraitTuning = { sharpness: 0.65, markRatio: 0.12, shadow: 0.045, clear: 0.76 };
export function dither(rgba, { light = 0, contrast: k = 100, style = "portrait", hi = null, S: hs = 0, tuning = portraitTuning, assembleFace = true } = {}) {
  const lum = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const a = rgba[i * 4 + 3] / 255;
    lum[i] = (rgba[i * 4] * 0.2126 + rgba[i * 4 + 1] * 0.7152 + rgba[i * 4 + 2] * 0.0722) * a + 255 * (1 - a);
  }
  // one unsharp pass: at 32 pixels a face's eyes and mouth are a pixel or two of local contrast
  const blur = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let t = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < N && yy < N) { t += lum[yy * N + xx]; c++; }
    }
    blur[y * N + x] = t / c;
  }
  const sharpness = style === "portrait" ? tuning.sharpness : 0.9;
  for (let i = 0; i < N * N; i++) lum[i] += sharpness * (lum[i] - blur[i]);
  // the range is taken from the person, not the paper a cut-out left around them
  const seen = Array.from(lum).filter((_, i) => rgba[i * 4 + 3] > 127).sort((a, b) => a - b);
  const sorted = seen.length > 16 ? seen : Array.from(lum).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.02)], top = sorted[Math.floor(sorted.length * 0.98)];
  const span = top - lo;
  for (let i = 0; i < N * N; i++) {
    if (rgba[i * 4 + 3] < 64) { lum[i] = 255; continue; }  // cut away: paper
    let v = span > 24 ? ((lum[i] - lo) / span) * 255 : lum[i];  // a flat picture is left as it is
    v = (v - 127.5) * k / 100 + 127.5 + light * 2.55;
    lum[i] = Math.max(0, Math.min(255, v));
  }
  const g = canvas();
  // tones from the subject itself, so a backlit face is not swallowed by its own hair
  const tones = Array.from(lum).filter((_, i) => rgba[i * 4 + 3] >= 64).sort((a, b) => a - b);
  const q = f => (tones.length ? tones[Math.floor(tones.length * f)] : 255 * f);
  if (style === "portrait") {
    // the old portraits' way: features as marks, darks solid, shadows in checker, an outline.
    // A feature is darker than its own neighbourhood, not than the picture, so it survives
    // a dim room, a flash or a backlit window alike.
    const kept = i => rgba[i * 4 + 3] >= 64;
    const local = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let t = 0, c = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < N && yy < N && kept(yy * N + xx)) { t += lum[yy * N + xx]; c++; }
      }
      local[y * N + x] = c ? t / c : 255;
    }
    const dark = q(0.28 + tuning.shadow), mid = q(0.34 + tuning.shadow);
    // marks found at the picture's own resolution (`hi`, hs × hs), where an eye is still
    // several pixels, then pooled: a grid pixel is a mark when 2 of its block are
    const marks = new Uint8Array(N * N);
    if (hi && hs % N === 0) {
      const f = hs / N, L = new Float32Array(hs * hs), A = i => hi[i * 4 + 3] >= 64;
      for (let i = 0; i < hs * hs; i++) L[i] = hi[i * 4] * 0.2126 + hi[i * 4 + 1] * 0.7152 + hi[i * 4 + 2] * 0.0722;
      const r = 2 * f;  // the neighbourhood: about two grid pixels each way
      // a summed-area table keeps the local mean O(1) a pixel
      const sum = new Float64Array((hs + 1) * (hs + 1)), cnt = new Float64Array((hs + 1) * (hs + 1));
      for (let y = 0; y < hs; y++) for (let x = 0; x < hs; x++) {
        const o = (y + 1) * (hs + 1) + x + 1, a = A(y * hs + x) ? 1 : 0;
        sum[o] = L[y * hs + x] * a + sum[o - 1] + sum[o - hs - 1] - sum[o - hs - 2];
        cnt[o] = a + cnt[o - 1] + cnt[o - hs - 1] - cnt[o - hs - 2];
      }
      const box = (t, x0, y0, x1, y1) => t[y1 * (hs + 1) + x1] - t[y0 * (hs + 1) + x1] - t[y1 * (hs + 1) + x0] + t[y0 * (hs + 1) + x0];
      for (let y = 0; y < hs; y++) for (let x = 0; x < hs; x++) {
        if (!A(y * hs + x)) continue;
        const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(hs, x + r + 1), y1 = Math.min(hs, y + r + 1);
        const c = box(cnt, x0, y0, x1, y1), m = c ? box(sum, x0, y0, x1, y1) / c : 255, v = L[y * hs + x];
        if (v < m - Math.max(12, m * tuning.markRatio)) marks[((y / f) | 0) * N + ((x / f) | 0)]++;
      }
      for (let i = 0; i < N * N; i++) marks[i] = marks[i] >= 3 ? 1 : 0;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, v = lum[i];
      if (!kept(i)) continue;
      const rim = [[x - 1, y], [x + 1, y], [x, y - 1]].some(([a, b]) => a >= 0 && b >= 0 && a < N && !kept(b * N + a));
      const mark = hi ? marks[i] === 1 : v < local[i] - Math.max(12, local[i] * 0.14);
      // regions by their smoothed tone, so hair and a suit stay one solid mass
      const region = (local[i] + v) / 2;
      g[i] = rim || region <= dark || mark || (region <= mid && (x + y) % 2 === 0) ? INK : GROUND;
    }
    if (assembleFace && hi && hs % N === 0) assemble(g, hi, hs, tuning.clear);
    // a lone pixel is noise, not a feature: eyes and nostrils are two or more
    const lone = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (g[y * N + x] !== INK) continue;
      let n8 = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(g, x + dx, y + dy) === INK) n8++;
      if (n8 === 0) lone.push(y * N + x);
    }
    for (const i of lone) g[i] = GROUND;
  } else if (style === "shade") {  // three tones, as the old portraits were shaded: solid, checker, paper
    const dark = q(0.34), mid = q(0.6);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = lum[y * N + x];
      g[y * N + x] = v <= dark || (v <= mid && (x + y) % 2 === 0) ? INK : GROUND;
    }
  } else if (style === "dots") {  // Floyd–Steinberg, serpentine
    const e = Float32Array.from(lum);
    for (let y = 0; y < N; y++) {
      const ltr = y % 2 === 0;
      for (let i = 0; i < N; i++) {
        const x = ltr ? i : N - 1 - i, o = y * N + x, v = e[o], q = v < 128 ? 0 : 255, err = v - q, s = ltr ? 1 : -1;
        g[o] = q ? GROUND : INK;
        if (x + s >= 0 && x + s < N) e[o + s] += err * 7 / 16;
        if (y + 1 < N) {
          if (x - s >= 0 && x - s < N) e[o + N - s] += err * 3 / 16;
          e[o + N] += err * 5 / 16;
          if (x + s >= 0 && x + s < N) e[o + N + s] += err / 16;
        }
      }
    }
  } else {  // ink: the darkest tones solid, edges drawn as lines, the middle left to the paper
    const solid = Math.min(90, q(0.3)), half = Math.min(150, q(0.45));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = (xx, yy) => lum[Math.max(0, Math.min(N - 1, yy)) * N + Math.max(0, Math.min(N - 1, xx))];
      const gx = L(x + 1, y - 1) + 2 * L(x + 1, y) + L(x + 1, y + 1) - L(x - 1, y - 1) - 2 * L(x - 1, y) - L(x - 1, y + 1);
      const gy = L(x - 1, y + 1) + 2 * L(x, y + 1) + L(x + 1, y + 1) - L(x - 1, y - 1) - 2 * L(x, y - 1) - L(x + 1, y - 1);
      const v = lum[y * N + x];
      g[y * N + x] = v <= solid || (Math.hypot(gx, gy) > 300 && v < 200) || (v <= half && (x + y) % 2 === 0) ? INK : GROUND;
    }
  }
  return g;
}

// Lift the person off the background, on the device and without a model. Two colour
// palettes, one from the picture's top and side edges (background) and one from its centre
// (the person), say which each pixel looks like; where the colours can't tell (dark hair
// against a dark curtain), the shape of a head and shoulders decides. Then the blob that
// holds the centre stays, its holes filled, its edge smoothed once.
// `rgba` is S*S*4 bytes; returns the alpha (0 or 255) per pixel. shortcut: colours and a
// shape prior, centred subjects only; when it isn't enough, a small segmentation model.
export function cutout(rgba, S, { preserveHair = false } = {}) {
  const px = i => [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]];
  const palette = idx => {
    const pal = [];
    for (const i of idx) { if (rgba[i * 4 + 3] < 128) continue; const c = px(i); if (!pal.some(p => dist(p, c) < 14)) pal.push(c); }
    return pal;
  };
  const nearest = (pal, c) => pal.reduce((m, p) => Math.min(m, dist(p, c)), 1e9);
  const edge = [], core = [];
  for (let k = 0; k < S; k++) { edge.push(k); if (k < S * 0.7) edge.push(k * S, k * S + S - 1); }
  const head = (u, v, grow) => ((u - 0.5) / (0.27 + grow)) ** 2 + ((v - 0.42) / (0.33 + grow)) ** 2 <= 1;
  const body = (u, v, grow) => v > 0.74 - grow && Math.abs(u - 0.5) < 0.24 + grow + (v - 0.74) * 1.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S;
    if (((u - 0.5) / 0.15) ** 2 + ((v - 0.44) / 0.24) ** 2 <= 1) core.push(y * S + x);
  }
  const bgPal = palette(edge), fgPal = palette(core);
  if (!bgPal.length) return new Uint8Array(S * S).fill(255);  // all transparent edges: nothing to lift
  const fg = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    if (rgba[i * 4 + 3] < 128) continue;
    const u = (x + 0.5) / S, v = (y + 0.5) / S, c = px(i);
    const db = nearest(bgPal, c), df = nearest(fgPal, c);
    const colour = (db - df) / Math.max(db, df, 1);  // +1 like the person, -1 like the edge
    // +1 inside the head-and-shoulders, falling to -1 a little outside it
    const prior = head(u, v, 0) || body(u, v, 0) ? 1 : head(u, v, 0.07) || body(u, v, 0.05) ? -0.3 : -1;
    // A top or side strand can sit outside the oval but still stand apart from the wall.
    const hair = preserveHair && v < 0.82 && Math.abs(u - 0.5) < 0.47 && db > 18 && colour > -0.08;
    if (0.75 * colour + 0.6 * prior > 0 || hair) fg[i] = 1;
  }
  // the blob that holds the centre
  const keep = new Uint8Array(S * S), q = [];
  for (const i of core) if (fg[i] && !keep[i]) { keep[i] = 1; q.push(i); }
  flood(q, keep, j => fg[j], S);
  let n = 0;
  for (let i = 0; i < S * S; i++) n += keep[i];
  if (n < S * S * 0.06 || n > S * S * 0.94) return new Uint8Array(S * S).fill(255);  // unsure: keep it all
  // a cut that is only the head-and-shoulders guess means the colours said nothing: keep it all
  let same = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S;
    same += (head(u, v, 0) || body(u, v, 0) ? 1 : 0) === keep[y * S + x] ? 1 : 0;
  }
  if (same > S * S * 0.96) return new Uint8Array(S * S).fill(255);
  // holes that never reach the frame are the person (a white shirt, glasses glare)
  const out = new Uint8Array(S * S);
  for (let k = 0; k < S; k++) for (const i of [k, k * S, k * S + S - 1, (S - 1) * S + k]) if (!keep[i] && !out[i]) { out[i] = 1; q.push(i); }
  flood(q, out, j => !keep[j], S);
  const alpha = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {  // one 3 × 3 majority pass smooths the edge
    let votes = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = Math.max(0, Math.min(S - 1, x + dx)), yy = Math.max(0, Math.min(S - 1, y + dy));
      votes += out[yy * S + xx] ? 0 : 1;
    }
    alpha[y * S + x] = votes >= 5 ? 255 : 0;
  }
  return alpha;
}
function flood(q, seen, ok, w, h = w) {
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j >= 0 && !seen[j] && ok(j)) { seen[j] = 1; q.push(j); }
    }
  }
}
function dist(a, b) {  // a cheap perceptual distance ("redmean")
  const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db) / 3;
}
// S*S*4 down to the N*N grid by averaging blocks (S a multiple of N), alpha-weighted.
export function shrink(rgba, S) {
  const f = S / N, out = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let dy = 0; dy < f; dy++) for (let dx = 0; dx < f; dx++) {
      const i = ((y * f + dy) * S + x * f + dx) * 4, w = rgba[i + 3];
      r += rgba[i] * w; g += rgba[i + 1] * w; b += rgba[i + 2] * w; a += w;
    }
    const o = (y * N + x) * 4;
    if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; }
    out[o + 3] = a / (f * f);
  }
  return out;
}

/* ------------------------------------------------------------ finding the face */
// Where the face is in any picture, so a far-off, off-centre or tilted-light face is framed
// the same way every time. Colour pictures: skin after a grey-world white balance (a
// tinted room stops looking orange). Black-and-white ones: the head of the subject's
// silhouette. `rgba` is w*h*4 (small, ~128 px a side); returns { x, y, w, h } or null.
// shortcut: skin and silhouette only; when it misses too often, BlazeFace (~400 KB ONNX).
export function findFace(rgba, w, h) {
  const n = w * h, mean = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) mean[c] += rgba[i * 4 + c] / n;
  // white balance (grey world), then exposure: the picture's own bright end becomes white,
  // so skin in a dim room still has the chroma of skin
  const grey = (mean[0] + mean[1] + mean[2]) / 3;
  const ys = new Float32Array(n);
  for (let i = 0; i < n; i++) ys[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  const bright = Math.max(16, Array.from(ys).sort((a, b) => a - b)[Math.floor(n * 0.98)]);
  const exposure = Math.min(8, 235 / bright);
  // grey world first; when one colour fills the picture (a brown wall) it cancels the skin's
  // warmth too, so exposure alone is tried second
  for (const gain of [mean.map(m => (grey / Math.max(m, 1)) * exposure), [exposure, exposure, exposure]]) {
    const box = skinFace(rgba, w, h, gain);
    if (box) return box;
  }
  // black and white, or no skin: the head of the silhouette
  const S = Math.min(w, h), ox = Math.floor((w - S) / 2), sq = new Uint8ClampedArray(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 4; c++) sq[(y * S + x) * 4 + c] = rgba[(y * w + x + ox) * 4 + c];
  const a = cutout(sq, S);
  // in a black-and-white portrait the face is the subject's brightest compact patch (dark
  // hair, a dark coat, a dark ground): found like skin, on light instead of colour
  const ly = i => 0.299 * sq[i * 4] + 0.587 * sq[i * 4 + 1] + 0.114 * sq[i * 4 + 2];
  const keptL = [];
  for (let i = 0; i < S * S; i++) if (a[i]) keptL.push(ly(i));
  if (keptL.length > S * S * 0.05) {
    keptL.sort((p, q) => p - q);
    const t = keptL[Math.floor(keptL.length * 0.6)], bright = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) bright[i] = a[i] && ly(i) > t ? 1 : 0;
    const best = bestPatch(bright, S, S);
    if (best) return faceBox(best, ox, 0);
  }
  const rows = [];
  for (let y = 0; y < S; y++) { let l = -1, r = -1; for (let x = 0; x < S; x++) if (a[y * S + x]) { if (l < 0) l = x; r = x; } rows.push(l < 0 ? null : [l, r]); }
  const top = rows.findIndex(r => r && r[1] - r[0] > S * 0.08);
  if (top < 0 || rows.every(r => !r || r[1] - r[0] > S * 0.9)) return null;  // nothing to find
  let neck = top + Math.round(S * 0.25), widest = 0;
  for (let y = top; y < Math.min(S, top + S * 0.55); y++) {  // the narrowest row below the widest part of the head
    const r = rows[y]; if (!r) continue;
    const wd = r[1] - r[0];
    if (y < top + S * 0.25) widest = Math.max(widest, wd);
    else if (wd < widest * 0.85) { neck = y; break; }
  }
  const span = rows.slice(top, neck).filter(Boolean);
  const l = Math.min(...span.map(r => r[0])), r = Math.max(...span.map(r => r[1]));
  const hh = neck - top;  // hair to chin
  return { x: ox + l + (r - l) * 0.1, y: top + hh * 0.25, w: (r - l) * 0.8, h: hh * 0.75 };
}
function skinFace(rgba, w, h, gain) {
  const n = w * h;
  let chroma = 0;
  const lum = new Float32Array(n), cb = new Float32Array(n), cr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4] * gain[0], g = rgba[i * 4 + 1] * gain[1], b = rgba[i * 4 + 2] * gain[2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    cb[i] = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    cr[i] = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    chroma += (Math.abs(cb[i] - 128) + Math.abs(cr[i] - 128)) / n;
  }
  if (chroma <= 4) return null;  // black and white
  const sorted = Array.from(lum).sort((a, b) => a - b), lo = sorted[Math.floor(n * 0.02)];
  const skin = new Uint8Array(n);
  for (let i = 0; i < n; i++) skin[i] = cr[i] > 136 && cr[i] < 178 && cb[i] > 80 && cb[i] < 130 && lum[i] > lo + 8 ? 1 : 0;
  const best = bestPatch(skin, w, h);
  return best && faceBox(best, 0, 0);
}
// The patch most like a face: not a speck, not the whole frame, about as tall as wide, solid,
// nearer the top and the middle.
function bestPatch(m, w, h) {
  const n = w * h;
  let best = null;
  for (const c of components(m, w, h)) {
    const aspect = c.w / c.h, cx = (c.x + c.w / 2) / w, cy = (c.y + c.h / 2) / h;
    const sides = (c.x === 0) + (c.y === 0) + (c.x + c.w === w) + (c.y + c.h === h);
    // a wall, a wooden room or a tan backdrop is skin-coloured too: faces don't fill the frame
    if (c.size < n * 0.004 || c.size > n * 0.3 || sides >= 2 || aspect < 0.45 || aspect > 1.6 || c.size < c.w * c.h * 0.35) continue;
    const score = c.size * (1.2 - Math.abs(cx - 0.5)) * (1.3 - cy);
    if (!best || score > best.score) best = { ...c, score };
  }
  return best;
}
function faceBox(c, ox, oy) {
  const fh = Math.max(c.h, c.w * 1.25);  // skin stops at the hairline: a face is taller
  return { x: ox + c.x + c.w / 2 - fh / 2.5, y: oy + c.y + c.h / 2 - fh / 2, w: fh / 1.25, h: fh };
}
function components(m, w, h) {
  const seen = new Uint8Array(w * h), out = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || seen[s]) continue;
    const q = [s]; seen[s] = 1;
    let size = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (q.length) {
      const i = q.pop(), x = i % w, y = (i / w) | 0; size++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && m[j] && !seen[j]) { seen[j] = 1; q.push(j); }
      }
    }
    out.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, size });
  }
  return out;
}
// The square to cut so the face sits where the parts put one: face ~45% of the height, its
// centre a little below the middle. In picture pixels: { sx, sy, side }.
export function frame(box, w, h, { preserveHair = false } = {}) {
  const limit = preserveHair ? Math.max(w, h) : Math.min(w, h);
  const side = Math.min(limit, Math.max(box.h / (preserveHair ? 0.42 : 0.45), box.w / (preserveHair ? 0.40 : 0.42)));
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const origin = (size, ideal) => Math.max(Math.min(0, size - side), Math.min(Math.max(0, size - side), ideal));
  return { side, sx: origin(w, cx - side / 2), sy: origin(h, cy - side * (preserveHair ? FACE.cy : 0.52)) };
}

export const MAX_TILT = 45;
// Keep the full source inside the square even when it is rotated about the face oval.
export function fullPhotoSide(w, h, tilt) {
  const angle = Math.abs(tilt) * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const shift = FACE.cy - 0.5;
  return Math.max((w * c + h * s) / (1 - 2 * shift * s), (w * s + h * c) / (1 - 2 * shift * (1 - c)));
}

// Start with a generous head window. On a plain backdrop, also fit any connected hair
// outside that window. shortcut: similar hair and background colours need a better mask.
export function autoFrame(rgba, w, h, box, tilt, trusted = true) {
  const full = fullPhotoSide(w, h, tilt);
  const whole = { sx: (w - full) / 2, sy: (h - full) / 2, side: full };
  if (!box || w < 8 || h < 8) return whole;
  const head = frame(box, w, h, { preserveHair: true });
  let left = Math.max(0, box.x - box.w * 0.72), right = Math.min(w, box.x + box.w * 1.72);
  let top = Math.max(0, box.y - box.h * 0.94);
  const bottom = Math.min(h, box.y + box.h * 1.16);
  const rgb = i => rgba.subarray(i * 4, i * 4 + 3);
  const stride = Math.max(1, Math.floor(Math.min(w, h) / 16));
  const backdrop = [];
  for (const x of [0, stride, w - 1 - stride, w - 1]) for (const y of [0, stride]) {
    const i = y * w + x;
    if (rgba[i * 4 + 3] >= 128) backdrop.push(rgb(i));
  }
  const plain = backdrop.every(p => dist(p, backdrop[0]) <= 14);
  if (!trusted && !plain) return whole;
  const foreground = i => rgba[i * 4 + 3] >= 128 && (!backdrop.length || dist(rgb(i), backdrop[0]) > 14);
  if (plain) {
    const keep = new Uint8Array(w * h), q = [];
    // Follow the head from the face. Stop at the chin so the torso cannot take over the crop.
    const chin = Math.min(h, Math.ceil(box.y + box.h));
    for (let y = Math.max(0, Math.floor(box.y)); y < chin; y++) {
      for (let x = Math.max(0, Math.floor(box.x)); x < Math.min(w, Math.ceil(box.x + box.w)); x++) {
        const i = y * w + x;
        if (foreground(i)) { keep[i] = 1; q.push(i); }
      }
    }
    flood(q, keep, foreground, w, chin);
    for (let i = 0; i < keep.length; i++) if (keep[i]) {
      const x = i % w, y = Math.floor(i / w);
      left = Math.min(left, Math.max(0, x - 2));
      right = Math.max(right, Math.min(w, x + 3));
      top = Math.min(top, Math.max(0, y - 2));
    }
  }
  const inside = crop => {
    const [a, b, c, d, e, f] = photoTransform(crop, tilt, 1);
    return (x, y) => {
      const u = a * x + c * y + e, v = b * x + d * y + f;
      return u >= -1e-8 && u <= 1 + 1e-8 && v >= -1e-8 && v <= 1 + 1e-8;
    };
  };
  let crop = head;
  const fits = inside(head);
  if (![left, right].every(x => [top, bottom].every(y => fits(x, y)))) {
    const side = Math.max(head.side, fullPhotoSide(right - left, bottom - top, tilt));
    if (side >= full) return whole;
    crop = { sx: (left + right - side) / 2, sy: (top + bottom - side) / 2, side };
  }
  if (!trusted) {
    // A colour guess alone cannot tell a face from a similar patch elsewhere in the photo.
    const check = inside(crop);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!check(x + 0.5, y + 0.5) && foreground(y * w + x)) return whole;
    }
  }
  return crop;
}
// Eye coordinates in the photo plane. A single visible eye gives no roll estimate.
export function levelEyes(eyes) {
  if (eyes?.length !== 2 || !eyes.flat().every(Number.isFinite)) return 0;
  const [left, right] = [...eyes].sort((a, b) => a[0] - b[0]);
  const tilt = -Math.atan2(right[1] - left[1], right[0] - left[0]) * 180 / Math.PI;
  return Math.abs(tilt) <= MAX_TILT ? Math.round(tilt) || 0 : 0;
}

// Map the source photo to the portrait crop, rotating around the centre of the face oval.
export function photoTransform({ sx, sy, side }, tilt, size) {
  const scale = size / side, angle = tilt * Math.PI / 180;
  const a = scale * Math.cos(angle), b = scale * Math.sin(angle);
  const x = sx + side / 2, y = sy + side * FACE.cy;
  return [a, b, -b, a, size / 2 - a * x + b * y, size * FACE.cy - b * x - a * y];
}
// Light the face, not the picture: one gamma that brings the face's median tone to the
// middle, so a dim room, a backlit window and a flash all reach the screens alike.
export function relight(rgba, S) {
  const core = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S, i = y * S + x;
    if (rgba[i * 4 + 3] > 127 && ((u - 0.5) / 0.16) ** 2 + ((v - 0.52) / 0.2) ** 2 <= 1)
      core.push(0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2]);
  }
  if (core.length < 16) return rgba;
  core.sort((a, b) => a - b);
  const m = Math.max(4, Math.min(250, core[core.length >> 1])) / 255;
  const gamma = Math.max(0.35, Math.min(2.8, Math.log(0.58) / Math.log(m)));
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = 255 * (v / 255) ** gamma;
  for (let i = 0; i < S * S; i++) for (let c = 0; c < 3; c++) rgba[i * 4 + c] = lut[rgba[i * 4 + c]];
  return rgba;
}

// The face, assembled: the picture is framed so the face sits where the parts put one
// (frame(), or the oval the person lines it up in), so each feature is looked for where it
// must be: the darkest spot of each eye's window, the darkest row of the brow and mouth
// bands. Darkness is ranked against the face itself, so any light works. The face's inside
// is then cleared and the features stamped as clean marks; hair, clothes and the outline
// keep the tones around them.
export const FACE = { cx: 0.5, cy: 0.53, rx: 0.2, ry: 0.235 };  // where frame() puts the face
// Where each feature is, in grid cells: { eyes: [[x, y], [x, y]], brows: [[x, y] | null, ...],
// nose: [x, y, side], mouth: [y, halfWidth] }, or null for a face too dark to read.
export function findFeatures(hi, hs) {
  const L = (x, y) => {
    x = Math.max(0, Math.min(hs - 1, Math.round(x))); y = Math.max(0, Math.min(hs - 1, Math.round(y)));
    const i = (y * hs + x) * 4;
    return hi[i + 3] < 64 ? 255 : hi[i] * 0.2126 + hi[i + 1] * 0.7152 + hi[i + 2] * 0.0722;
  };
  const mean = (u, v, r) => {  // the mean of a (2r+1)² square around (u, v), r in 96ths
    let t = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) t += L(u * hs + dx * hs / 96, v * hs + dy * hs / 96);
    return t / (2 * r + 1) ** 2;
  };
  const blur = (u, v) => mean(u, v, 1);
  const pit = (u, v) => mean(u, v, 1) - mean(u, v, 4);  // below zero: darker than around it
  // the face's own tone, from its middle
  const skin = [];
  for (let v = 0.45; v <= 0.62; v += 0.01) for (let u = 0.4; u <= 0.6; u += 0.01) skin.push(blur(u, v));
  skin.sort((a, b) => a - b);
  const face = skin[skin.length >> 1];
  if (face < 40) return null;  // a face in shadow has nothing to mark: keep the tones
  // the deepest pit in a window: an eye is darker than its own surroundings, which hair
  // and the face's edge are not
  const deepest = (u0, u1, v0, v1) => {
    let best = { p: 1e9 };
    for (let v = v0; v <= v1; v += 1 / hs) for (let u = u0; u <= u1; u += 1 / hs) {
      const p = pit(u, v);
      if (p < best.p) best = { p, d: blur(u, v), u, v };
    }
    return best;
  };
  const strong = d => d < face - Math.max(10, face * 0.12);
  const cell = (u, v) => [Math.floor(u * N), Math.floor(v * N)];
  // eyes: one per side, level with each other; one lost in shadow takes its pair's height
  const le = deepest(0.36, 0.47, 0.41, 0.5), re = deepest(0.53, 0.64, 0.41, 0.5);
  const ey = strong(le.d) && strong(re.d) ? (le.v + re.v) / 2 : strong(le.d) ? le.v : strong(re.d) ? re.v : 0.455;
  const eyeUV = [[strong(le.d) ? le.u : 0.4, ey], [strong(re.d) ? re.u : 0.6, ey]];
  // brows: the darkest row a little above each eye, when there is one
  const brows = eyeUV.map(([u, v]) => {
    let best = { d: 1e9 };
    for (let bv = v - 0.1; bv <= v - 0.045; bv += 1 / hs) { const d = blur(u, bv); if (d < best.d) best = { d, v: bv }; }
    return strong(best.d) ? cell(u, best.v) : null;
  });
  // nose: down from between the eyes, its foot to the darker side
  const side = blur(0.46, ey + 0.16) < blur(0.54, ey + 0.16) ? -1 : 1;
  // mouth: the darkest row of the mouth band, as wide as it is dark
  let mouth = { d: 1e9 };
  for (let v = ey + 0.17; v <= ey + 0.27; v += 1 / hs) { const d = blur(0.5, v); if (d < mouth.d) mouth = { d, v }; }
  let w = 2;
  while (w < 5 && strong(blur(0.5 - w / N, mouth.v)) && strong(blur(0.5 + w / N, mouth.v))) w++;
  return { eyes: eyeUV.map(([u, v]) => cell(u, v)), brows, nose: [...cell(0.5, ey + 0.08), side], mouth: [cell(0.5, mouth.v)[1], w] };
}
function assemble(g, hi, hs, clear) {
  const f = findFeatures(hi, hs);
  if (!f) return;
  const put = (x, y, val = INK) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = val; };
  const inFace = (u, v) => ((u - FACE.cx) / FACE.rx) ** 2 + ((v - FACE.cy) / FACE.ry) ** 2 <= 1;
  // clear the inside of the face (inside its outline, below the hairline)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N;
    if (inFace(u, v) && ((u - FACE.cx) / (FACE.rx * clear)) ** 2 + ((v - FACE.cy - 0.02) / (FACE.ry * clear)) ** 2 <= 1 && v > FACE.cy - FACE.ry * 0.55) g[y * N + x] = GROUND;
  }
  for (const [x, y] of f.eyes) { const o = x < N / 2 ? -1 : 0; put(x + o, y); put(x + o + 1, y); put(x + o, y + 1); put(x + o + 1, y + 1); }
  for (const b of f.brows) if (b) for (let k = -2; k <= 1; k++) put(b[0] + k, b[1]);
  const [nx, ny, side] = f.nose;
  for (let k = 0; k < 3; k++) put(nx + (side > 0 ? 0 : -1), ny + k);
  put(nx + (side > 0 ? 1 : -2), ny + 3);
  const [my, w] = f.mouth;
  for (let x = N / 2 - w; x < N / 2 + w; x++) put(x, my);
}


