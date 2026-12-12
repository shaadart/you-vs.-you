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
const r2 = await C.publishTwin(A, small, tok("alice"), { move: "1.e4", share: 0.62 }, { bio: "Fast and stubborn.", speeds: { blitz: 1060, rapid: 1351 }, face: { ink: "#111111", ground: "#eeddcc", accent: "#cc3344", px: "A".repeat(344) }, styles: ["Late castler", "Slow burner"],
  name: "Alice B.", links: [{ t: "My site", u: "alice.dev" }, { t: "", u: "https://lichess.org/@/alice" }, { t: "bad", u: "javascript:alert(1)" }] });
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
// what a link does, signed out: the bot's facts, the bot itself, and the daily version check
const info = await C.botInfo("twin-alice");
assert.deepEqual([info.name, info.version, info.games, info.rating, info.opens], ["Alice B.", 2, 10, 1510, { move: "1.e4", share: 0.62 }]);
assert.deepEqual((await C.fetchBot("twin-alice")).twin, small);
assert.equal(info.bio, "Fast and stubborn.");
assert.deepEqual(info.styles, ["Late castler", "Slow burner"]);
assert.deepEqual(info.speeds, { blitz: 1060, rapid: 1351 });
// links: in order, a scheme added, anything that is not a web address never sent
assert.deepEqual(info.links, [{ t: "My site", u: "https://alice.dev/" }, { t: "", u: "https://lichess.org/@/alice" }]);
// played by: anyone adds one, nobody sets or lowers it
assert.equal(await C.downloads("twin-alice"), 0);
await C.countDownload("twin-alice");
await C.countDownload("twin-alice");
assert.equal(await C.downloads("twin-alice"), 2);
await refuses(req("PATCH", "/counts/twin-alice", undefined, { fields: { downloads: { integerValue: "999" } } }));
await refuses(req("PATCH", "/counts/twin-alice", undefined, { fields: { downloads: { doubleValue: 3.0 } } }));  // float poisoning
await refuses(req("PATCH", "/counts/twin-alice", "bob", { fields: { downloads: { integerValue: "1" } } }));
await refuses(req("PATCH", "/counts/twin-new", undefined, { fields: { downloads: { integerValue: "50" } } }));
await refuses(req("PATCH", "/counts/twin-nonexistent", undefined, { fields: { downloads: { integerValue: "1" } } }));  // orphan count spam
await refuses(req("DELETE", "/counts/twin-alice", "alice"));
await refuses(req("GET", "/counts"));
const vs = await C.versions(["twin-alice", "twin-nobody"]);
assert.deepEqual(Object.keys(vs), ["twin-alice"]);
assert.equal(vs["twin-alice"].version, 2);
await assert.rejects(C.botInfo("twin-nobody"), /isn't shared/);
assert.equal(C.botIdOf("https://x.web.app/b/twin-alice"), "twin-alice");
assert.equal(C.botIdOf(" twin-alice "), "twin-alice");
assert.equal(C.botIdOf("https://x.web.app/b/twin-alice?ref=1"), "twin-alice");
assert.equal(C.botIdOf("https://x.web.app/b/constructor"), null);
assert.equal(C.botIdOf("hello world"), null);
assert.deepEqual(C.parseAppLink(`https://${PROJECT}.web.app/pair#a=192.168.1.5&c=ABCDEF`), { kind: "pair", address: "192.168.1.5", code: "ABCDEF" });
assert.equal(C.parseAppLink("https://evil.example/pair#a=1.2.3.4&c=ABCDEF"), null);
assert.equal(C.parseAppLink(`http://${PROJECT}.web.app/pair#a=192.168.1.5&c=ABCDEF`), null);
assert.deepEqual(C.parseAppLink(`https://${PROJECT}.web.app/b/twin-alice`), { kind: "bot", id: "twin-alice" });
assert.equal(C.parseAppLink(`https://${PROJECT}.web.app/b/constructor`), null);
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
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, opens: { stringValue: "x".repeat(13) } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, opens_share: { integerValue: "101" } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, email: { stringValue: "a@b" } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, bio: { stringValue: "x".repeat(161) } } }));
const v = x => ({ stringValue: x });
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, styles: { arrayValue: { values: [v("a"), v("b"), v("c"), v("d"), v("e")] } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, styles: { arrayValue: { values: [v("x".repeat(41))] } } } }));
const link = (t, u) => ({ mapValue: { fields: { t: v(t), u: v(u) } } });
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: Array(6).fill(link("a", "https://a.dev")) } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: [link("a", "javascript:alert(1)")] } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: [link("x".repeat(31), "https://a.dev")] } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: [link("a", "https://a.dev/" + "x".repeat(200))] } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: [link("a", "https://a.dev/\"><script>")] } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, links: { arrayValue: { values: [{ mapValue: { fields: { t: v("a"), u: v("https://a.dev"), x: v("1") } } }] } } } }));
const badFace = { ink: { stringValue: "red;}" }, ground: { stringValue: "#eeddcc" }, accent: { stringValue: "#cc3344" }, px: { stringValue: "A".repeat(344) } };
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, face: { mapValue: { fields: badFace } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, speeds: { mapValue: { fields: { daily: { integerValue: "1" } } } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, speeds: { mapValue: { fields: { blitz: { stringValue: "x".repeat(500) } } } } } }));
await refuses(req("PATCH", "/bots/twin-alice", "alice", { fields: { ...f, rating: { integerValue: "-10" } } }));
await refuses(req("PATCH", "/bots/twin-alice/parts/1", "alice", { fields: { data: { bytesValue: "AA==" } } }));  // index >= parts
await refuses(req("PATCH", "/bots/twin-alice/parts/99", "alice", { fields: { data: { bytesValue: "AA==" } } }));  // unconstrained part id
await refuses(req("PATCH", "/bots/twin-bob", "alice", { fields: f }));  // squatting another user's twin-{uid}
await refuses(req("PATCH", "/bots/constructor", "alice", { fields: f }));  // arbitrary bot id
await refuses(req("PATCH", "/bots/stolen", "bob", { fields: f }));  // a bot claiming someone else
await refuses(req("PATCH", "/bots/twin-x", undefined, { fields: f }));  // signed out
await refuses(req("PATCH", "/users/alice", "alice", { fields: { name: { stringValue: "A" }, created: { stringValue: "bad" }, updated: { stringValue: "bad" } } }));

// taking it down takes its parts too
await C.unpublishTwin(A, tok("alice"));
assert.equal((await req("GET", "/bots/twin-alice")).status, 404);
assert.equal((await req("GET", "/bots/twin-alice/parts/0")).status, 404);
assert.deepEqual(C.split(new Uint8Array(5), 2).map(p => p.length), [2, 2, 1]);
console.log("cloud ok");
