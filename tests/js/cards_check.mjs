// Cards (cards.js): the player's own voice, layouts that stay on the square, readable colours
// on every face, and an embed that carries no markup from the words.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as C from "../../src/pco/play/static/app/cards.js";
import * as F from "../../src/pco/play/static/app/face.js";

// every human line the server can send, in the first person, with no "you" left over
const twin = readFileSync(new URL("../../src/pco/play/twin.py", import.meta.url), "utf8");
const lines = [...twin.matchAll(/"((?:You|Your|Give you|Knights|Nobody|As White|Against|In |Under )[^"]*?\.)"/g)].map(m => m[1]);
assert.ok(lines.length >= 30, `found ${lines.length} lines`);
for (const l of lines) assert.doesNotMatch(C.firstPerson(l.replace(/\{[^}]*\}/g, "X")), /\byou\b|\byour\b/i, l);
assert.equal(C.firstPerson("Give you time and you are a different player."), "Give me time and I am a different player.");
assert.equal(C.firstPerson("Knights are where your hands go first."), "Knights are where my hands go first.");
assert.equal(C.firstPerson("You rarely give check just because you can."), "I rarely give check just because I can.");

// the cards: your name first, then each trait; junk is skipped
const home = { player: "sam", games: 2000, rating: 1500, traits: [
  { id: "castle:1", title: "Late castler", line: "You often delay castling.", fact: "MEASURED HABIT · Z 9.5" },
  { id: 3, title: "bad" }, null] };
const cs = C.cards(home);
assert.deepEqual(cs.map(c => c.id), ["me", "castle:1"]);
assert.equal(cs[0].fact, "2,000 GAMES · RATING 1500");
assert.equal(cs[1].line, "I often delay castling.");
assert.equal(C.cards(home, "Fast and stubborn.")[0].line, "Fast and stubborn.");
assert.deepEqual(C.style({ layout: "nope", scheme: "night" }, 1), { layout: "quote", scheme: "night" });

// every layout, every scheme, a long title and long words: nothing leaves the square, no line
// is wider than the card's measure (a fake font: each character is .6 of the size)
const measure = (t, font) => t.length * 0.6 * Number(/(\d+)px/.exec(font)[1]);
const face = F.seeded("sam");
const long = { id: "x", title: "Patient with captures and more", line: "Under time pressure, I become more careful than nearly anyone I have played this year.", fact: "MEASURED HABIT · Z 12.3" };
for (const card of [...cs, long]) for (const [layout] of C.LAYOUTS) for (const [scheme] of C.SCHEMES) {
  const ops = C.build(card, { layout, scheme, face, handle: "sam" }, measure);
  for (const o of ops) {
    if (o.k === "text") {
      assert.ok(o.y > 0 && o.y + (o.lines.length - 1) * o.size * o.lh <= C.SIZE, `${layout} ${card.id} y`);
      for (const l of o.lines) {
        const w = measure(l, o.font) + (o.track || 0) * l.length;
        const x0 = o.align === "right" ? o.x - w : o.align === "center" ? o.x - w / 2 : o.x;
        assert.ok(x0 >= 40 && x0 + w <= C.SIZE - 40, `${layout} ${card.id} "${l}" x ${x0}..${x0 + w}`);
      }
    } else assert.ok(o.x >= 0 && o.y >= 0 && o.x + (o.w || o.s) <= C.SIZE && o.y + (o.h || o.s) <= C.SIZE, `${layout} ${o.k}`);
  }
}

// text on every scheme reads on every face the maker can make (>= 4.5:1)
for (const [, ink] of F.INKS) for (const [, ground] of F.GROUNDS) for (const [, accent] of F.ACCENTS)
  for (const [id] of C.SCHEMES) {
    const c = C.colours(id, { ink, ground, accent });
    assert.ok(F.contrast(c.fg, c.bg) >= 4.5, `${id} ${ink} ${ground} ${accent}: ${F.contrast(c.fg, c.bg).toFixed(2)}`);
  }

// the embed: an image tag, its alt escaped
const code = C.embed("data:image/png;base64,AAAA", { title: 'a"<b>', line: "x & y", fact: "" }, "sam");
assert.match(code, /^<img src="data:image\/png;base64,AAAA" alt="[^"<>]*"/);
assert.ok(code.includes("&quot;&lt;b&gt;") && code.includes("x &amp; y"));
console.log("cards_check ok");
