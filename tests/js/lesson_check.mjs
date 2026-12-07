// The guess-the-move rules (src/pco/play/static/app/lesson.js). Run by tests/test_ui_js.py.
import assert from "node:assert/strict";
import * as L from "../../src/pco/play/static/app/lesson.js";

const e = { move: "e2e4", bot: [{ uci: "d2d4", san: "d4", p: 0.5 }, { uci: "e2e4", san: "e4", p: 0.3 }, { uci: "g1f3", san: "Nf3", p: 0.1 }] };
assert.equal(L.judge(e, "e2e4").kind, "hit");
assert.deepEqual(L.judge(e, "d2d4"), { kind: "near", credit: 0.5, p: 0.5, san: "d4" });
assert.equal(L.judge(e, "g1f3").kind, "miss");   // his bot gives it only 10%
assert.equal(L.judge(e, "a2a3").credit, 0);

assert.deepEqual(L.streak(["2026-12-05", "2026-12-06", "2026-12-07"], "2026-12-07"), { days: 3, today: true });
assert.deepEqual(L.streak(["2026-12-05", "2026-12-06"], "2026-12-07"), { days: 2, today: false });  // today still open
assert.deepEqual(L.streak(["2026-12-04"], "2026-12-07"), { days: 0, today: false });
assert.equal(L.streak(["2026-02-28", "2026-03-01"], "2026-03-01").days, 2);  // across a month

let p = L.emptyProgress();
assert.equal(L.match(p, "tal"), null);
p = L.record(p, "tal", [1, 0.5, 0, 1, 1], 12, "2026-12-07");
assert.equal(L.match(p, "tal"), 0.7);
assert.equal(p.legends.tal.next, 5);
assert.deepEqual(p.days, ["2026-12-07"]);
p = L.record(p, "tal", [0, 0, 0, 0, 0, 0, 0, 0], 12, "2026-12-07");
assert.equal(p.legends.tal.next, 1);              // wraps around the bank
assert.deepEqual(p.days, ["2026-12-07"]);         // one day, counted once

assert.equal(L.homeKind({}), "welcome");                                   // a first open
assert.equal(L.homeKind({ welcomed: true }), "today");
assert.equal(L.homeKind({ days: 3 }), "today");                            // played lessons before landings existed
assert.equal(L.homeKind({ building: true }), "home");                      // onboarding: the Twin is on its way
assert.equal(L.homeKind({ twin: true, days: 0 }), "home");
assert.equal(L.homeKind({ twin: true, lesson: true }), "today");           // the lesson row on Home

const bank = Array.from({ length: 7 }, (_, i) => ({ i }));
assert.deepEqual(L.nextLesson(bank, { legends: { m: { next: 5 } } }, "m").map(x => x.i), [5, 6, 0, 1, 2]);

// whatever comes back from storage is cleaned, never trusted
const dirty = L.normalize({ days: ["2026-12-07", "x", 5], legends: { "../x": {}, tal: { answers: [1, 7, "0.5"], next: -2 } } });
assert.deepEqual(dirty.days, ["2026-12-07"]);
assert.deepEqual(Object.keys(dirty.legends), ["tal"]);
assert.deepEqual(dirty.legends.tal, { answers: [1, 0.5], next: 0, lessons: 0 });
assert.equal(L.legendOfDay(["a", "b", "c"], "2026-12-07") !== L.legendOfDay(["a", "b", "c"], "2026-12-08"), true);
console.log("lesson ok");
