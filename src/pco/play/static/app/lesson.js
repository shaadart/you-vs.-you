// Guess the move: the scoring, the daily streak and the "you think like X" number.
// Pure functions over plain data, so the desktop (server-kept) and the phone (device-kept)
// share them, and Node tests them (tests/js/lesson_check.mjs).
export const LESSON_SIZE = 5;
export const NEAR_P = 0.15;  // his bot gives your move at least this much: he might well have played it
export const MATCH_WINDOW = 40;  // the match number is over your last 40 answers to this legend
export const MATCH_MIN = 3;

// One answer: hit (his move), near (a move his bot rates likely for him), miss.
export function judge(entry, uci) {
  if (uci === entry.move) return { kind: "hit", credit: 1 };
  const b = (entry.bot || []).find(m => m.uci === uci);
  if (b && b.p >= NEAR_P) return { kind: "near", credit: 0.5, p: b.p, san: b.san };
  return { kind: "miss", credit: 0, p: b ? b.p : 0, san: b ? b.san : null };
}

export const emptyProgress = () => ({ version: 1, days: [], legends: {} });

export function normalize(p) {
  const out = emptyProgress();
  if (!p || typeof p !== "object") return out;
  if (Array.isArray(p.days)) out.days = p.days.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400);
  for (const [slug, l] of Object.entries(p.legends || {})) {
    if (!/^[a-z0-9_-]{1,40}$/.test(slug) || slug === "__proto__" || slug === "constructor" || slug === "prototype" || !l) continue;
    out.legends[slug] = {
      answers: (Array.isArray(l.answers) ? l.answers : []).map(Number).filter(x => x === 0 || x === 0.5 || x === 1).slice(-MATCH_WINDOW),
      next: Number.isInteger(l.next) && l.next >= 0 ? l.next : 0,
      lessons: Number.isInteger(l.lessons) && l.lessons >= 0 ? l.lessons : 0,
    };
  }
  return out;
}

export const dayOf = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const prevDay = d => { const t = new Date(d + "T12:00:00"); t.setDate(t.getDate() - 1); return dayOf(t); };

// Days in a row with a finished lesson, ending today, or yesterday if today is still open.
export function streak(days, today = dayOf()) {
  const set = new Set(days);
  let d = set.has(today) ? today : prevDay(today), k = 0;
  while (set.has(d)) { k += 1; d = prevDay(d); }
  return { days: k, today: set.has(today) };
}

export function match(p, slug) {
  const a = (p.legends[slug] || {}).answers || [];
  return a.length < MATCH_MIN ? null : a.reduce((s, x) => s + x, 0) / a.length;
}

// The next lesson for a legend: the following positions of his bank, wrapping around.
export function nextLesson(bank, p, slug, size = LESSON_SIZE) {
  const start = ((p.legends[slug] || {}).next || 0) % Math.max(1, bank.length);
  return Array.from({ length: Math.min(size, bank.length) }, (_, i) => bank[(start + i) % bank.length]);
}

// Today's legend rotates by the day, so a returning player meets all three.
export function legendOfDay(slugs, today = dayOf()) {
  const k = Math.floor(Date.parse(today + "T12:00:00Z") / 86400000);
  return slugs[((k % slugs.length) + slugs.length) % slugs.length];
}

export function record(p, slug, credits, bankSize, today = dayOf()) {
  const out = normalize(p), l = out.legends[slug] || { answers: [], next: 0, lessons: 0 };
  l.answers = [...l.answers, ...credits].slice(-MATCH_WINDOW);
  l.next = (l.next + credits.length) % Math.max(1, bankSize);
  l.lessons += 1;
  out.legends[slug] = l;
  if (!out.days.includes(today)) out.days = [...out.days, today].slice(-400);
  return out;
}

// What "Today" opens: your Twin once you have one (or one is on its way), the landing on a
// first open, the lesson otherwise. `lesson` is an explicit ask for the lesson.
export function homeKind({ twin = false, building = false, days = 0, welcomed = false, lesson = false } = {}) {
  if (lesson) return "today";
  if (twin || building) return "home";
  return !welcomed && !days ? "welcome" : "today";
}
