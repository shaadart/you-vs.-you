// The page a shared bot's link opens (https://you-vs-you-chess.web.app/b/ID) for someone
// who may not have the app. It reads the bot's public facts (no account: firestore.rules lets
// anyone with the id read it) and shows its taste: its usual first move, drawn on a board.
const PROJECT = "you-vs-you-chess";
const PACKAGE = "io.github.shaadart.youvsyou";
const RELEASES = "https://github.com/shaadart/you-vs.-you/releases/latest";
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const SVG = "http://www.w3.org/2000/svg";
const $ = id => document.getElementById(id);

const id = (location.pathname.match(/^\/b\/([A-Za-z0-9_-]{6,128})\/?$/) || [])[1];
const num = v => (v && v.integerValue !== undefined ? Number(v.integerValue) : 0);

// A first move as White, "1.e4" or "1.Nf3", to its squares (only first moves are ever shown).
export function firstMove(san) {
  const m = String(san || "").replace(/^1\.\s*/, "").match(/^(N)?([a-h])([34])$/);
  if (!m) return null;
  const [, knight, file, rank] = m;
  if (!knight) return { from: file + "2", to: file + rank };
  if (rank !== "3") return null;
  return { from: "ac".includes(file) ? "b1" : "fh".includes(file) ? "g1" : null, to: file + rank };
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
const sq = s => ({ x: "abcdefgh".indexOf(s[0]) * 100, y: (8 - Number(s[1])) * 100 });
function el(tag, attrs) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
function drawBoard(move) {
  const b = $("board");
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++)
    b.append(el("rect", { x: f * 100, y: r * 100, width: 100, height: 100, class: (r + f) % 2 ? "dk" : "lt" }));
  START.split("/").forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += Number(ch); continue; }
      const id = `p-${ch === ch.toUpperCase() ? "w" : "b"}${ch.toUpperCase()}`;
      b.append(el("use", { href: `/pieces.svg#${id}`, x: f * 100 + 5, y: r * 100 + 5, width: 90, height: 90 }));
      f += 1;
    }
  });
  if (!move || !move.from) return;
  const a = sq(move.from), z = sq(move.to);
  const x1 = a.x + 50, y1 = a.y + 50, x2 = z.x + 50, y2 = z.y + 50;
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const tipX = x2 - ux * 8, tipY = y2 - uy * 8, baseX = tipX - ux * 42, baseY = tipY - uy * 42;
  b.append(el("line", { x1: x1 + ux * 24, y1: y1 + uy * 24, x2: baseX, y2: baseY, class: "arrow-shaft" }));
  b.append(el("polygon", { class: "arrow-head",
    points: `${tipX},${tipY} ${baseX - uy * 26},${baseY + ux * 26} ${baseX + uy * 26},${baseY - ux * 26}` }));
}

// Their face, as they made it: 32 x 32 pixels in three colours (the app's face.js encoding).
// Untrusted: colours must be #rrggbb, and pixels are drawn as rects, never parsed as markup.
const HEX = /^#[0-9a-fA-F]{6}$/;
function drawFace(face) {
  const v = k => (face && face[k] && face[k].stringValue) || "";
  const colours = [v("ground"), v("ink"), v("accent")];
  let bin = "";
  try { bin = atob(v("px")); } catch { return; }
  if (bin.length !== 256 || !colours.every(c => HEX.test(c))) return;
  const svg = $("face");
  svg.append(el("rect", { width: 32, height: 32, fill: colours[0] }));
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32;) {
    const at = i => Math.min(2, (bin.charCodeAt(i >> 2) >> ((i & 3) * 2)) & 3);
    const c = at(y * 32 + x);
    let e = x + 1;
    while (e < 32 && at(y * 32 + e) === c) e++;
    if (c) svg.append(el("rect", { x, y, width: e - x, height: 1, fill: colours[c] }));
    x = e;
  }
  const root = document.documentElement.style;
  root.setProperty("--f-ground", colours[0]);
  root.setProperty("--f-accent", colours[2]);
  $("plate").hidden = false;
}

function gone(text, lede) {
  $("who").textContent = "This bot";
  $("who").classList.add("plain");
  $("line").textContent = text;
  $("lede").textContent = lede;
  $("fine").hidden = true;
  $("get").className = "cta";
  $("main").setAttribute("aria-busy", "false");
}

async function main() {
  const NEW_LINK = "Ask whoever sent it for a new link. Or build your own Twin: it plays the moves you would play.";
  if (!id) return gone("isn’t here. The link looks cut short.", NEW_LINK);
  let doc;
  try {
    const res = await fetch(`${DOCS}/bots/${id}`);
    if (res.status === 404) return gone("isn’t shared any more.", NEW_LINK);
    if (!res.ok) throw new Error(String(res.status));
    doc = await res.json();
  } catch {
    return gone("didn’t load.", "Check your connection, then reload this page.");
  }
  const f = doc.fields || {};
  const name = (f.name && f.name.stringValue) || "Someone";
  const first = name.trim().split(/\s+/)[0] || "Someone";
  document.title = `${first}'s bot · You vs. You`;
  document.querySelector('meta[property="og:title"]').content = `${first} sent you a chess bot that plays like them`;
  $("who").textContent = first;
  $("who").classList.add("px-name");
  drawFace(f.face && f.face.mapValue && f.face.mapValue.fields);
  $("lede").hidden = true;  // the numbers and the board say it
  const games = num(f.games), rating = num(f.rating);
  const opens = f.opens && f.opens.stringValue, share = num(f.opens_share);
  // the profile: a line they wrote, three numbers, then their style
  const bio = f.bio && f.bio.stringValue;
  if (bio) { $("bio").textContent = `“${bio}”`; $("bio").hidden = false; }
  const styles = ((f.styles && f.styles.arrayValue && f.styles.arrayValue.values) || []).map(v => v.stringValue).filter(Boolean);
  // their links, in their order: web addresses only, opened away from this page
  const links = ((f.links && f.links.arrayValue && f.links.arrayValue.values) || []).slice(0, 5)
    .map(v => (v.mapValue && v.mapValue.fields) || {})
    .map(m => ({ t: (m.t && m.t.stringValue) || "", u: (m.u && m.u.stringValue) || "" }))
    .filter(l => { try { return /^https?:$/.test(new URL(l.u).protocol); } catch { return false; } });
  $("links").replaceChildren(...links.map(l => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.href = l.u; a.rel = "noopener noreferrer nofollow ugc"; a.target = "_blank";
    const host = new URL(l.u).hostname.replace(/^www\./, "");
    a.append(Object.assign(document.createElement("span"), { className: "t", textContent: l.t.slice(0, 30) || host }),
      Object.assign(document.createElement("span"), { className: "u", textContent: host.toUpperCase() }));
    li.append(a);
    return li;
  }));
  $("links").hidden = !links.length;
  $("styles").replaceChildren(...styles.slice(0, 4).map(t => Object.assign(document.createElement("li"), { textContent: t })));
  $("styles").hidden = !styles.length;
  $("c-games").textContent = games ? games.toLocaleString("en-US") : "–";
  $("c-rating").textContent = rating ? String(rating) : "–";
  $("counts").hidden = false;
  fetch(`${DOCS}/counts/${id}`).then(r => (r.ok ? r.json() : null))
    .then(c => {
      const raw = c && c.fields && c.fields.downloads && (c.fields.downloads.integerValue ?? c.fields.downloads.doubleValue);
      const count = Number(raw);
      $("c-played").textContent = Number.isFinite(count) ? Math.floor(count).toLocaleString("en-US") : "0";
    })
    .catch(() => {});
  $("facts").replaceChildren();
  const sp = (f.speeds && f.speeds.mapValue && f.speeds.mapValue.fields) || {};
  const speeds = ["bullet", "blitz", "rapid", "classical"].filter(k => sp[k]).map(k => `${k.toUpperCase()} ${num(sp[k])}`);
  if (opens && share) {  // a move keeps its case: 1.d4, not 1.D4
    const san = document.createElement("span"); san.className = "san"; san.textContent = opens;
    $("facts").append("OPENS ", san, ` IN ${share}% AS WHITE`);
  }
  if (speeds.length) $("facts").append(`${opens && share ? " · " : ""}${speeds.join(" · ")}`);
  if (opens) {
    $("taste").hidden = false;
    drawBoard(firstMove(opens));
    $("board").setAttribute("aria-label", `The starting position, with ${first}'s usual first move, ${opens}, drawn as an arrow.`);
  }
  // Android: open the app on this bot (its app link), or fall back to the download page.
  if (/Android/i.test(navigator.userAgent)) {
    const fallback = encodeURIComponent(RELEASES);
    $("open").href = `intent://${location.host}/b/${id}#Intent;scheme=https;package=${PACKAGE};S.browser_fallback_url=${fallback};end`;
    $("open").hidden = false;
    $("get").textContent = "Get it for your computer";
    $("fine").textContent = "The Android app isn’t in the Play Store yet. If you don’t have it, build your own Twin on a computer.";
  } else {
    // shared bots play in the Android app for now; a computer can build its own Twin
    $("get").className = "cta";
    $("fine").textContent = "Shared bots play in the Android app, which isn’t in the Play Store yet. On a computer, build your own Twin.";
  }
  $("main").setAttribute("aria-busy", "false");
}
main();
