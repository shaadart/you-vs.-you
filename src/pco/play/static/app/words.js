// The two voices. Human: short, serif, never explains. Machine: uppercase, exact, cobalt.
export const n = v => Number(v || 0).toLocaleString("en-US");
export const plural = (k, word) => `${n(k)} ${word}${k === 1 ? "" : "s"}`;
export const dmy = iso => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(2, 4)}` : "");
export const fmt2 = v => (v > 0 && v < 0.005 ? "<0.01" : Number(v).toFixed(2));
export const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
export const SPEEDS = { lite: "Quick", standard: "Balanced", deep: "Thorough" };

export function homeSummary(h) {
  if (!h || !h.games) return "";
  const parts = [plural(h.games, "game"), plural((h.years || []).length, "year")];
  if (h.built) parts.push(`built ${dmy(h.built)}`);
  return parts.join(" · ");
}
export function whisperCopy(w) {
  if (!w) return null;
  if (w.kind === "new") return { text: "New territory.", machine: `POSITION ${w.position} · SEEN 0×` };
  if (w.kind === "unusual") return { text: "That was unusual.", machine: `POSITION ${w.position} · FAMILIARITY ${fmt2(w.likeness)}` };
  if (w.kind === "familiar") return { text: "That position looks familiar.", machine: `POSITION ${w.position} · SEEN ${n(w.seen)}×` };
  return null;
}
export function reflectionCopy(r, them = "Your Twin") {
  const title = { won: "YOU WON.", lost: "YOU LOST.", resigned: "YOU RESIGNED.", draw: "A DRAW.", unfinished: "UNFINISHED." }[r.outcome] || "";
  let match = null, matchMachine = null, unlike = false;
  if (r.decisions >= 5 && r.match != null) {
    const usual = r.usual_match != null ? r.usual_match : 0.8;
    unlike = r.match < usual - 0.1;
    match = r.match >= usual ? "That was very you." : !unlike ? "That was mostly you." : "That wasn't quite you.";
    matchMachine = `MATCH ${r.match.toFixed(2)} · YOU USUALLY ${usual.toFixed(2)} · ${n(r.decisions)} DECISIONS`;
  }
  let sub = "";
  if (r.outcome === "won") sub = r.lowest_eval != null && r.lowest_eval <= -100 ? "Barely." : "Cleanly.";
  else if (r.outcome === "lost" || r.outcome === "resigned")
    sub = r.highest_eval != null && r.highest_eval >= 150 ? "You were better, once."
      : unlike ? "You weren't quite yourself." : "It knew you well.";
  else if (r.outcome === "draw") sub = "Neither of you gave way.";
  let parted = null, partedMachine = null;
  if (r.decisions > 0) {
    parted = r.differed === 0 ? `${them} would have made every one of your moves.`
      : r.differed === 1 ? `You and ${lower(them)} parted ways once.` : `You and ${lower(them)} parted ways ${n(r.differed)} times.`;
    partedMachine = `${n(r.decisions - r.differed)} OF ${n(r.decisions)} DECISIONS IDENTICAL`;
  }
  return { title, sub, match, matchMachine, parted, partedMachine };
}
export const bare = san => san.replace(/^\d+\.(\.\.)?/, "");
export const times = k => (k === 0 ? "never" : k === 1 ? "once" : k === 2 ? "twice" : `${n(k)} times`);
export function differenceCopy(d, them = "Your Twin", whose = "you") {
  const kind = d.kind_twin.join(" · ").toUpperCase();
  const known = d.here_twin + d.here_human > 0;  // you have stood exactly here before
  return {
    you: `You chose ${d.human_san}.`,
    twin: `${them} would have chosen ${d.twin_san}.`,
    verdict: { both: "Both were plausible.", yours: "Yours was stronger.", its: `${possessive(them)} was stronger.` }[d.verdict] || "",
    history: known
      ? `In this position, ${whose} ${whose === "you" ? "have" : "has"} played ${bare(d.twin_san)} ${times(d.here_twin)}, and ${bare(d.human_san)} ${times(d.here_human)}.`
      : whose !== "you" || d.kind_twin_count == null ? ""  // kinds are counted over your own games only
      : d.kind_twin_count > 0 ? `You have made this kind of move ${plural(d.kind_twin_count, "time")} before.`
      : "You have never made this kind of move.",
    machine: known
      ? `POSITION ${d.position} · SEEN ${n(d.here_total)}× · P ${fmt2(d.p_human)} / ${fmt2(d.p_twin)}`
      : d.kind_twin_count == null ? `POSITION ${d.position} · P ${fmt2(d.p_human)} / ${fmt2(d.p_twin)}`
      : `${kind} · N ${n(d.kind_twin_count)} · POSITION ${d.position} · P ${fmt2(d.p_human)} / ${fmt2(d.p_twin)}`,
  };
}
export const signature = s => (s ? ` · <span class="san">${esc(s.move)}</span> ${Math.round(s.share * 100)}%` : "");
// Time left, in words. Coarse on purpose: an estimate must not look more exact than it is.
export function timeLeft(sec) {
  if (sec == null) return "";
  if (sec < 45) return "Less than a minute left.";
  if (sec < 90) return "About a minute left.";
  const min = sec < 600 ? Math.round(sec / 60) : Math.round(sec / 300) * 5;
  if (min < 60) return `About ${min} minutes left.`;
  const h = Math.floor(min / 60), m = min % 60;
  return `About ${h} hour${h > 1 ? "s" : ""}${m ? ` ${m} minutes` : ""} left.`;
}
export function about(sec, word = "ABOUT") {  // machine voice: ABOUT 3 MIN · ABOUT 1 H 05 MIN
  if (sec < 45) return "UNDER A MINUTE";
  const min = sec < 600 ? Math.max(1, Math.round(sec / 60)) : Math.round(sec / 300) * 5;
  return min < 60 ? `${word} ${min} MIN` : `${word} ${Math.floor(min / 60)} H ${String(min % 60).padStart(2, "0")} MIN`;
}
export const clock = sec => {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, ss = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};
// Before a build: how long, and why it is that long.
export function estimateLine(e) {
  if (!e) return "";
  const why = e.first ? "THE FIRST TIME"
    : e.rereads ? "EVERY GAME IS READ AGAIN AT THE NEW DEPTH"
    : e.new_decisions ? `${n(e.new_decisions)} NEW DECISIONS TO READ` : "NOTHING NEW TO READ";
  return `${about(e.seconds, e.basis === "measured" ? "ROUGHLY" : "ABOUT")} · ${why}`;
}
export const pct = p => (p < 0.01 ? "<1%" : `${Math.round(p * 100)}%`);
export const sanSpan = san => `<span class="san">${esc(san)}</span>`;
export function glimpseCopy(g, a) {
  if (a.mode === "people") {
    return {
      you: a.you.p < 0.01 ? `Almost no one near ${a.rating} plays ${a.you.san} here.`
        : `About ${pct(a.you.p)} of players near ${a.rating} would play ${a.you.san} too.`,
      twin: "Yours will learn which one you would play.",
      machine: `HUMAN MODEL AT ${a.rating} · ` + a.people.map(t => `${sanSpan(t.san)} ${pct(t.p)}`).join(" · "),
    };
  }
  const usual = a.usual, mine = a.you;
  const you = !usual ? `You played ${mine.san} here.`
    : mine.uci === usual.uci ? `That's your move here: ${n(mine.count)} of ${n(a.seen)} times.`
    : mine.count > 0 ? `You've played ${mine.san} here ${times(mine.count)}. Usually ${usual.san}: ${n(usual.count)} of ${n(a.seen)}.`
    : `You've never played ${mine.san} here. Usually ${usual.san}: ${n(usual.count)} of ${n(a.seen)} times.`;
  const top = a.twin[0];
  return {
    you,
    twin: top.uci === mine.uci ? "Your Twin would play it too." : `Your Twin would play ${top.san}.`,
    machine: a.twin.map(t => `${sanSpan(t.san)} ${fmt2(t.p)}`).join(" · ") + ` · POSITION ${esc(g.position)}`,
  };
}

const lower = s => (s.startsWith("Your ") ? "your " + s.slice(5) : s);
const possessive = s => (s.endsWith("s") ? `${s}'` : `${s}'s`);
