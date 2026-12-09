// The cloud's rules and the page's client (src/pco/play/static/app/cloud.js) together, against
// the Firestore emulator. Run: cd mobile && npm run rules (needs Java; no Firebase login).
import assert from "node:assert/strict";
import * as C from "../../src/pco/play/static/app/cloud.js";

const BASE = `http://${process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"}`;
const PROJECT = "demo-youvsyou";
C.configure({ projectId: PROJECT, base: BASE });
const docs = `${BASE}/v1/projects/${PROJECT}/databases/(default)/documents`;
// The emulator accepts unsigned tokens; request.auth.uid is their `sub`.
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const tok = uid => `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: uid, user_id: uid, iat: 1, exp: 9e9, aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, auth_time: 1, firebase: { sign_in_provider: "google.com" } })}.`;
const A = { uid: "alice", name: "Alice" }, B = { uid: "bob", name: "Bob" };
const req = async (method, path, uid, body) => {
  const headers = { "Content-Type": "application/json", ...(uid ? { Authorization: `Bearer ${tok(uid)}` } : {}) };
  const r = await fetch(`${docs}${path}`, { method, headers, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const refuses = async p => assert.equal((await p).status, 403);

await fetch(`${BASE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });

// users: only you
await C.saveUser(A, tok("alice"));
assert.equal((await req("GET", "/users/alice", "alice")).status, 200);
await refuses(req("GET", "/users/alice", "bob"));
await refuses(req("GET", "/users", "alice"));
await refuses(req("PATCH", "/users/alice", "alice", { fields: { name: { stringValue: "A" }, email: { stringValue: "x" } } }));

// publishing: a big Twin in parts, then a smaller one (stale parts go)
const big = { player: "alice", elo: 1500, games: { lichess: 9 }, noise: Array.from({ length: 2_200_000 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.random() * 36 | 0]).join("") };
const r1 = await C.publishTwin(A, big, tok("alice"));
assert.equal(r1.version, 1);
assert.ok(r1.parts >= 2, `parts ${r1.parts}`);
const small = { player: "alice", elo: 1510, games: { lichess: 10 }, book: {} };
const r2 = await C.publishTwin(A, small, tok("alice"));
assert.deepEqual([r2.version, r2.parts], [2, 1]);
assert.equal((await req("GET", "/bots/twin-alice/parts/1", "alice")).status, 404);

// anyone with the id can open it and put it back together; nobody can list unlisted bots
const bot = await req("GET", "/bots/twin-alice");
assert.equal(bot.status, 200);
assert.equal(bot.data.fields.owner.stringValue, "alice");
const part = await req("GET", "/bots/twin-alice/parts/0", "bob");
const gz = Buffer.from(part.data.fields.data.bytesValue, "base64");
const back = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
assert.deepEqual(JSON.parse(back), small);
await refuses(req("GET", "/bots"));
await refuses(req("GET", "/bots", "alice"));
await refuses(req("GET", "/bots/twin-alice/parts", "alice"));

// only the owner writes; the owner never changes; nobody lists themselves yet
const f = { owner: { stringValue: "alice" }, name: { stringValue: "x" }, source: { stringValue: "twin" }, listed: { booleanValue: false },
  version: { integerValue: "9" }, updated: { timestampValue: new Date().toISOString() }, games: { integerValue: "1" }, rating: { integerValue: "1" }, parts: { integerValue: "1" } };
await refuses(req("PATCH", "/bots/twin-alice", "bob", { fields: f }));
await refuses(req("PATCH", "/bots/twin-alice/parts/0", "bob", { fields: { data: { bytesValue: "AA==" } } }));
await refuses(req("DELETE", "/bots/twin-alice", "bob"));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, owner: { stringValue: "bob" } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, listed: { booleanValue: true } } }));
await refuses(req("PATCH", "/bots/stolen", "bob", { fields: f }));  // a bot claiming someone else
await refuses(req("PATCH", "/bots/twin-x", undefined, { fields: f }));  // signed out

// taking it down takes its parts too
await C.unpublishTwin(A, tok("alice"));
assert.equal((await req("GET", "/bots/twin-alice")).status, 404);
assert.equal((await req("GET", "/bots/twin-alice/parts/0")).status, 404);
assert.deepEqual(C.split(new Uint8Array(5), 2).map(p => p.length), [2, 2, 1]);
console.log("cloud ok");
