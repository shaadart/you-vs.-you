// Accounts and published bots (docs/ACCOUNTS_AND_MARKET.md, iteration 2).
// Sign-in is native (Capacitor Firebase Authentication, Google on Android): Google refuses
// sign-in inside web views. The page talks to Firestore over REST with the user's ID token,
// so no Firebase SDK ships in the page. The token stays in memory; it is never stored or logged.
// Android only for now; the desktop never signs in (it builds; the paired phone publishes).
export const PART_BYTES = 900_000;
const SPEEDS = ["bullet", "blitz", "rapid", "classical"];  // raw gzip bytes per part document (Firestore's limit is 1 MiB)

let config = null;  // { projectId, base? } from cloud.json, written by mobile/build.mjs
const plugin = () => globalThis.Capacitor?.Plugins?.FirebaseAuthentication || null;

// The project, from cloud.json. Reading a shared bot needs only this, no account.
export async function configured() {
  if (!config) {
    try { config = await (await fetch("cloud.json")).json(); } catch { config = null; }
  }
  return !!(config && config.projectId);
}
// Signing in and publishing also need the native plugin (Android today).
export async function available() { return !!plugin() && configured(); }
export function configure(c) { config = c; }  // tests: the emulator

const docs = () => `${config.base || "https://firestore.googleapis.com"}/v1/projects/${config.projectId}/databases/(default)/documents`;

export async function currentUser() {
  const { user } = await plugin().getCurrentUser();
  return user ? { uid: user.uid, name: user.displayName || "", email: user.email || "" } : null;
}
export async function signIn() {
  const { user } = await plugin().signInWithGoogle();
  if (!user) throw new Error("Sign-in was cancelled.");
  const me = { uid: user.uid, name: user.displayName || "", email: user.email || "" };
  await saveUser(me, await token());
  return me;
}
export async function signOut() { await plugin().signOut(); }
async function token() {
  const { token } = await plugin().getIdToken({ forceRefresh: false });
  if (!token) throw new Error("Sign in first.");
  return token;
}

/* ------------------------------------------------------------------ Firestore REST */
const str = v => ({ stringValue: String(v) });
const int = v => ({ integerValue: String(Math.round(v)) });
const bool = v => ({ booleanValue: !!v });
const time = d => ({ timestampValue: d.toISOString() });

// idToken null: an anonymous request (reading a bot someone shared).
async function call(method, url, idToken, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new Error("No connection. Check it and try again."); }
  if (res.status === 404 && method === "GET") return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 403 ? "The cloud refused this." : (data.error && data.error.message) || `The cloud answered ${res.status}.`);
  return data;
}

// users/{uid}: who you are, nothing more (no email: the account already knows it).
export async function saveUser(me, idToken) {
  const now = new Date(), url = `${docs()}/users/${me.uid}`;
  const old = await call("GET", url, idToken);
  const fields = { name: str(me.name.slice(0, 100)), updated: time(now),
    created: old && old.fields && old.fields.created ? old.fields.created : time(now) };
  return call("PATCH", url, idToken, { fields });
}

async function gzip(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function base64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function split(bytes, size = PART_BYTES) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += size) parts.push(bytes.subarray(i, i + size));
  return parts.length ? parts : [bytes];
}

// Your Twin, published unlisted at bots/twin-{uid}: the bot document and its gzip parts in
// one atomic commit (stale parts from a bigger earlier version are deleted in the same commit).
// opens: your Twin's usual first move as White ({ move: "1.e4", share: 0.62 }), so a link
// shows the bot's taste before anyone downloads it.
// profile: what your page shows besides the Twin: { name, bio: "a line", speeds: { blitz: 1060, ... },
// links: [{ t: "My site", u: a web address }] (up to five, in order) }
export async function publishTwin(me, twin, idToken = null, opens = null, profile = {}) {
  idToken = idToken || await token();
  const id = `twin-${me.uid}`, name = `${docs()}/bots/${id}`.replace(/^.*?\/v1\//, "");
  const old = await call("GET", `${docs()}/bots/${id}`, idToken);
  const parts = split(await gzip(JSON.stringify(twin)));
  if (parts.length > 8) throw new Error("This Twin is too large to publish.");
  const was = old ? Number(old.fields.parts.integerValue) : 0;
  const version = old ? Number(old.fields.version.integerValue) + 1 : 1;
  const games = Object.values(twin.games || {}).reduce((a, b) => a + b, 0);
  const writes = [
    { update: { name, fields: {
      owner: str(me.uid), name: str((profile.name || me.name || twin.player || "").slice(0, 100)), source: str("twin"),
      listed: bool(false), version: int(version), updated: time(new Date()),
      games: int(games), rating: int(twin.elo || 0), parts: int(parts.length),
      ...(opens ? { opens: str(String(opens.move).slice(0, 12)), opens_share: int(Math.max(0, Math.min(100, opens.share * 100))) } : {}),
      ...(profile.bio ? { bio: str(String(profile.bio).slice(0, 160)) } : {}),
      ...(profile.links && profile.links.length ? { links: { arrayValue: { values: profile.links.map(l => ({ t: l.t, u: webLink(l.u) })).filter(l => l.u).slice(0, 5)
        .map(l => ({ mapValue: { fields: { t: str(String(l.t || "").slice(0, 30)), u: str(l.u) } } })) } } } : {}),
      ...(profile.styles && profile.styles.length ? { styles: { arrayValue: { values: profile.styles.slice(0, 4).map(x => str(String(x).slice(0, 40))) } } } : {}),
      // your face: three colours and its 32 x 32 pixels (face.js encode), drawn on your page
      ...(profile.face ? { face: { mapValue: { fields: { ink: str(profile.face.ink), ground: str(profile.face.ground),
        accent: str(profile.face.accent), px: str(profile.face.px) } } } } : {}),
      ...(profile.speeds && Object.keys(profile.speeds).length ? { speeds: { mapValue: { fields: Object.fromEntries(
        Object.entries(profile.speeds).filter(([k]) => SPEEDS.includes(k)).map(([k, v]) => [k, int(v)])) } } } : {}) } } },
    ...parts.map((p, n) => ({ update: { name: `${name}/parts/${n}`, fields: { data: { bytesValue: base64(p) } } } })),
  ];
  for (let n = parts.length; n < was; n++) writes.push({ delete: `${name}/parts/${n}` });
  await call("POST", `${docs()}:commit`, idToken, { writes });
  return { id, version, parts: parts.length, bytes: parts.reduce((a, p) => a + p.length, 0) };
}

export async function unpublishTwin(me, idToken = null) {
  idToken = idToken || await token();
  const id = `twin-${me.uid}`, name = `${docs()}/bots/${id}`.replace(/^.*?\/v1\//, "");
  const old = await call("GET", `${docs()}/bots/${id}`, idToken);
  if (!old) return;
  const was = Number(old.fields.parts.integerValue);
  const writes = [{ delete: name }, ...Array.from({ length: was }, (_, n) => ({ delete: `${name}/parts/${n}` }))];
  await call("POST", `${docs()}:commit`, idToken, { writes });
}

/* ------------------------------------------------------------------ profile links */
// A link a person typed, as it may be published: only http(s), a scheme added when they leave
// it out ("lichess.org/@/me"), no credentials, at most 200 characters. Anything else is "".
export function webLink(raw) {
  let t = String(raw || "").trim();
  if (!t || t.length > 200 || /\s/.test(t)) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = "https://" + t.replace(/^\/+/, "");
  let u;
  try { u = new URL(t); } catch { return ""; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.password) return "";
  return u.href.length <= 200 ? u.href : "";
}

/* ------------------------------------------------------------------ shared bots */
// A link carries a bot's id: https://PROJECT.web.app/b/ID (the hosting/ page), or the bare id.
export const shareUrl = id => `https://${config.projectId}.web.app/b/${id}`;
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty"]);
export function botIdOf(text) {
  const m = String(text || "").trim().match(/(?:^|\/b\/)([A-Za-z0-9_-]{6,128})\/?(?:[?#].*)?$/);
  return m && !BAD_KEYS.has(m[1]) ? m[1] : null;
}
export function parseAppLink(url) {
  let u;
  try { u = new URL(String(url || "")); } catch { return null; }
  const host = `${(config && config.projectId) || "you-vs-you-chess"}.web.app`;
  if (u.protocol !== "https:" || u.hostname !== host || u.port) return null;
  if (u.pathname === "/pair" && u.hash.length > 1) {
    const p = new URLSearchParams(u.hash.slice(1));
    return { kind: "pair", address: p.get("a") || "", code: p.get("c") || "" };
  }
  if (u.pathname.startsWith("/b/")) {
    const id = botIdOf(url);
    return id ? { kind: "bot", id } : null;
  }
  return null;
}
const field = (f, k) => (f[k] ? f[k].stringValue ?? (f[k].integerValue !== undefined ? Number(f[k].integerValue) : f[k].timestampValue) : undefined);
const linksOf = f => ((f.links && f.links.arrayValue && f.links.arrayValue.values) || []).slice(0, 5)
  .map(v => (v.mapValue && v.mapValue.fields) || {}).map(m => ({ t: (m.t && m.t.stringValue) || "", u: (m.u && m.u.stringValue) || "" }))
  .filter(l => /^https?:\/\/\S+$/.test(l.u));
function infoOf(id, doc) {
  const f = doc.fields || {};
  const sp = (f.speeds && f.speeds.mapValue && f.speeds.mapValue.fields) || {};
  return { id, name: field(f, "name") || "", version: field(f, "version") || 0, updated: field(f, "updated") || null,
    games: field(f, "games") || 0, rating: field(f, "rating") || 0, parts: field(f, "parts") || 1,
    opens: f.opens ? { move: f.opens.stringValue, share: Number((f.opens_share || {}).integerValue || 0) / 100 } : null,
    bio: field(f, "bio") || "", links: linksOf(f), styles: ((f.styles && f.styles.arrayValue && f.styles.arrayValue.values) || []).map(v => v.stringValue).filter(Boolean),
    speeds: Object.fromEntries(Object.entries(sp).filter(([k, v]) => SPEEDS.includes(k) && v && v.integerValue !== undefined).map(([k, v]) => [k, Number(v.integerValue)])) };
}
// What a link points at, without downloading the bot.
export async function botInfo(id) {
  const doc = await call("GET", `${docs()}/bots/${id}`, null);
  if (!doc) throw new Error("This bot isn't shared any more.");
  return infoOf(id, doc);
}
function unbase64(s) {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
// The bot itself: its parts, joined and gunzipped. The caller validates the Twin file.
export async function fetchBot(id) {
  const info = await botInfo(id);
  const parts = await Promise.all(Array.from({ length: info.parts }, (_, n) => call("GET", `${docs()}/bots/${id}/parts/${n}`, null)));
  if (parts.some(p => !p)) throw new Error("This bot changed while it downloaded. Try again.");
  const blob = new Blob(parts.map(p => unbase64(p.fields.data.bytesValue)));
  // untrusted bytes from a link: stop past 64 MB unpacked (a Twin file's limit), so a gzip bomb can't
  const reader = blob.stream().pipeThrough(new DecompressionStream("gzip")).getReader(), chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 64 * 1024 * 1024) { await reader.cancel(); throw new Error("This bot is too large to open."); }
    chunks.push(value);
  }
  return { info, twin: JSON.parse(await new Blob(chunks).text()) };
}
// Every followed bot's current version in one request (the daily check). Gone bots: absent.
export async function versions(ids) {
  if (!ids.length) return {};
  const root = docs().replace(/^.*?\/v1\//, "");
  const res = await call("POST", `${docs()}:batchGet`, null,
    { documents: ids.map(id => `${root}/bots/${id}`), mask: { fieldPaths: ["version", "name", "updated", "games", "rating", "opens", "opens_share"] } });
  const out = Object.create(null);
  for (const r of Array.isArray(res) ? res : []) if (r.found) {
    const id = r.found.name.split("/").pop();
    if (!BAD_KEYS.has(id)) out[id] = infoOf(id, r.found);
  }
  return out;
}

/* ------------------------------------------------------------------ played by */
// counts/{id}.downloads: one more each time a phone downloads a bot for the first time.
// Anyone may add exactly one (firestore.rules); nobody can set it or take it away.
export async function countDownload(id) {
  const root = docs().replace(/^.*?\/v1\//, "");
  await call("POST", `${docs()}:commit`, null, { writes: [{ transform: { document: `${root}/counts/${id}`,
    fieldTransforms: [{ fieldPath: "downloads", increment: { integerValue: "1" } }] } }] });
}
export async function downloads(id) {
  const doc = await call("GET", `${docs()}/counts/${id}`, null);
  const raw = doc && doc.fields && doc.fields.downloads && (doc.fields.downloads.integerValue ?? doc.fields.downloads.doubleValue);
  const n = Number(raw);
  return Number.isFinite(n) ? Math.floor(n) : 0;
}
