// One protocol, two transports. On the desktop the page talks HTTP to `pco play`. On the
// phone (Capacitor) the same requests are answered on the device by local.js, which plays
// bots with the measured browser Twin (web/spike/twin.js) and keeps everything in IndexedDB.
export const platform = globalThis.Capacitor || /[?&]phone\b/.test(location.search) ? "phone" : "desktop";

let local = null;
async function phone() { return (local ||= (await import("./local.js")).open()); }

export async function request(path, body) {
  if (platform === "phone") return (await phone()).request(path, body);
  const opts = body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  try {
    const res = await fetch(path, opts);
    return { ok: res.ok, data: await res.json() };
  } catch (e) {
    return { ok: false, data: { error: "Lost the connection. Is `pco play` still running?" } };
  }
}

// A legend's guess-the-move positions ship with the app (legends/<slug>.bank.json).
export async function readBank(slug) {
  const res = await fetch(`legends/${slug}.bank.json`);
  if (!res.ok) throw new Error(`no positions for ${slug}`);
  return res.json();
}

// Lesson progress: kept by the server on the desktop (the page's port can change between
// launches, and with it the browser's storage), on the device on the phone.
export async function readProgress() {
  const r = await request("/api/progress");
  return r.ok ? r.data.progress : null;
}
export async function writeProgress(p) {
  return (await request("/api/progress", { progress: p })).ok;
}

// The phone only: a bot file exported by the desktop app (Settings → Your Twin, for the phone).
export async function openBotFile(file) { return (await phone()).openTwinFile(file); }
