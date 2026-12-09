// Accounts and published bots (docs/ACCOUNTS_AND_MARKET.md, iteration 2).
// Sign-in is native (Capacitor Firebase Authentication, Google on Android): Google refuses
// sign-in inside web views. The page talks to Firestore over REST with the user's ID token,
// so no Firebase SDK ships in the page. The token stays in memory; it is never stored or logged.
// Android only for now; the desktop never signs in (it builds; the paired phone publishes).
export const PART_BYTES = 900_000;  // raw gzip bytes per part document (Firestore's limit is 1 MiB)

let config = null;  // { projectId, base? } from cloud.json, written by mobile/build.mjs
const plugin = () => globalThis.Capacitor?.Plugins?.FirebaseAuthentication || null;

// Cloud features exist only where the native plugin and a project are both present.
export async function available() {
  if (!plugin()) return false;
  if (!config) {
    try { config = await (await fetch("cloud.json")).json(); } catch { config = null; }
  }
  return !!(config && config.projectId);
}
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

async function call(method, url, idToken, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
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
export async function publishTwin(me, twin, idToken = null) {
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
      owner: str(me.uid), name: str((me.name || twin.player || "").slice(0, 100)), source: str("twin"),
      listed: bool(false), version: int(version), updated: time(new Date()),
      games: int(games), rating: int(twin.elo || 0), parts: int(parts.length) } } },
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
