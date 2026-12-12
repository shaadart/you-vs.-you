// Voice notes: up to a minute and a half of a person's own voice, its waveform and its words.
// The words come from the device's own speech recognizer where it has one that runs on the
// device (Android's, or Chrome's local one on a computer); everywhere else, and always after,
// the person types or corrects them while the note plays.

export const MAX_MS = 90_000;
export const RATE = 20;  // waveform bars per second
export const PCM_RATE = 16_000;

/* ------------------------------------------------------------ the waveform */
// One character per bar, 64 levels: a minute and a half is 1,800 characters.
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const PEAKS = /^[A-Za-z0-9_-]{0,1800}$/;
export const encodePeaks = list => list.map(v => ALPHA[Math.max(0, Math.min(63, Math.round(v * 63)))]).join("");
export const decodePeaks = s => [...String(s || "")].map(c => Math.max(0, ALPHA.indexOf(c)) / 63);
// Loudness to bar height: speech sits low in RMS, so the curve lifts quiet words into view.
export const level = rms => Math.min(1, Math.pow(Math.min(1, rms * 5), 0.6));
// Spread over the loudest bar, so a quiet room and a loud one draw the same shape.
export function normalize(levels) {
  const top = Math.max(0.05, ...levels);
  return levels.map(v => Math.min(1, v / top));
}
// `n` bars from any number of levels: each bar the loudest of the levels it covers.
export function resample(levels, n) {
  if (!levels.length || n <= 0) return [];
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor(i * levels.length / n), b = Math.max(a + 1, Math.floor((i + 1) * levels.length / n));
    return Math.max(...levels.slice(a, b));
  });
}
export const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

// The waveform across the whole width. Recording (`live`): bars grow from the left edge and
// scroll once they fill it, the newest at the red line. Recorded: the whole note fitted to the
// width, heard bars in ink up to `progress` (0..1), the rest faint, the line where it plays.
// Colours: { ink, faint, line }. Returns the bar step, for hit-testing a seek.
export function drawWave(ctx, w, h, levels, { progress = 1, live = false, colours: { ink, faint, rest = faint, line }, dpr = 1 }) {
  ctx.clearRect(0, 0, w, h);
  const bar = 3 * dpr, step = 5 * dpr, mid = h / 2, max = h * 0.44, n = Math.max(1, Math.floor((w + step - bar) / step));
  ctx.fillStyle = faint;
  ctx.fillRect(0, Math.round(mid), w, Math.max(1, dpr));  // the silent line under it all
  // a short note is stretched to the width, a long one gathered into it: every peak kept
  const bars = live ? levels.slice(-n) : resample(levels, n);
  const heard = live ? bars.length : progress * bars.length;
  bars.forEach((v, i) => {
    const hh = Math.max(dpr, v * max);
    ctx.fillStyle = i < heard ? ink : rest;
    ctx.fillRect(Math.round(i * step), Math.round(mid - hh), bar, Math.round(hh * 2));
  });
  // the line: after the newest bar while recording, where it plays once recorded
  const x = live ? Math.min(w - 2 * dpr, bars.length * step) : Math.min(w - 2 * dpr, progress * (bars.length * step - (step - bar)));
  if (line) { ctx.fillStyle = line; ctx.fillRect(Math.round(x), 0, 2 * dpr, h); }
}

/* ------------------------------------------------------------ recording */
export function canRecord() {
  return !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder && globalThis.AudioContext);
}
const TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];
// Starts at once. onLevel(levels, ms) runs every bar; the note stops by itself at 1:30.
// stop() resolves to { blob, mime, ms, levels, pcm }; cancel() throws it all away.
export async function record({ onLevel, onEnd, track: wantTrack } = {}) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  } catch (e) {
    const name = e && e.name;
    throw new Error(name === "NotAllowedError" || name === "SecurityError"
      ? "The microphone is off for this app. Allow it in your settings, then try again."
      : name === "NotFoundError" ? "No microphone was found." : "The microphone couldn't start here.");
  }
  const ac = new AudioContext();
  const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  // a 16 kHz copy for the speech recognizer, beside the compressed recording
  const pcm = [];
  let pcmNode = null;
  try {
    await ac.audioWorklet.addModule("pcm-worklet.js");
    pcmNode = new AudioWorkletNode(ac, "pcm", { processorOptions: { rate: PCM_RATE } });
    pcmNode.port.onmessage = e => { if (e.data instanceof Int16Array) pcm.push(e.data); };
    const mute = ac.createGain(); mute.gain.value = 0;
    src.connect(pcmNode); pcmNode.connect(mute); mute.connect(ac.destination);
  } catch { pcmNode = null; }
  const mime = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || "";
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32_000 } : {});
  const parts = [];
  mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  mr.start(250);
  const t0 = performance.now(), levels = [], buf = new Float32Array(an.fftSize);
  let done = null, ended = false;
  const tick = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    levels.push(level(Math.sqrt(sum / buf.length)));
    const ms = performance.now() - t0;
    onLevel?.(levels, ms);
    if (ms >= MAX_MS) { ended = true; onEnd?.(); }
  }, 1000 / RATE);
  const close = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); ac.close().catch(() => {}); };
  return {
    track: stream.getAudioTracks()[0],
    get ended() { return ended; },
    stop() {
      if (done) return done;
      done = (async () => {
        const ms = Math.min(MAX_MS, performance.now() - t0);
        const stopped = new Promise(r => { mr.onstop = r; });
        mr.stop();
        if (pcmNode) await new Promise(r => {
          const t = setTimeout(r, 400);
          pcmNode.port.onmessage = e => { if (e.data instanceof Int16Array) pcm.push(e.data); else if (e.data === "done") { clearTimeout(t); r(); } };
          pcmNode.port.postMessage("flush");
        });
        await stopped;
        close();
        const all = new Int16Array(pcm.reduce((a, c) => a + c.length, 0));
        let o = 0;
        for (const c of pcm) { all.set(c, o); o += c.length; }
        return { blob: new Blob(parts, { type: mr.mimeType || mime || "audio/webm" }), mime: (mr.mimeType || mime || "audio/webm").slice(0, 40),
          ms: Math.round(ms), levels: normalize(levels), pcm: all };
      })();
      return done;
    },
    cancel() { try { mr.stop(); } catch { /* already stopped */ } close(); },
  };
}

/* ------------------------------------------------------------ playing */
// A player for a recorded note that can seek: a browser's own recording often carries no
// length, so the length is found once (by asking for the end) before anyone seeks.
export async function player(blob) {
  const a = new Audio(URL.createObjectURL(blob));
  a.preload = "auto";
  const wait = (ev, ms) => new Promise(r => { const t = setTimeout(r, ms); a.addEventListener(ev, () => { clearTimeout(t); r(); }, { once: true }); });
  await wait("loadedmetadata", 2000);
  if (!Number.isFinite(a.duration)) {
    const found = wait("durationchange", 2000);
    a.currentTime = 1e101;
    await found;
    a.currentTime = 0;
  }
  return a;
}
// Where on the waveform a finger is, from 0 to 1.
export const at = (e, el) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };

/* ------------------------------------------------------------ the words */
// Android: the phone's own recognizer reads the finished note (TranscribePlugin.java), on the
// device when the phone can. Resolves to the words, or null when there is no recognizer.
export async function transcribe(pcm, lang) {
  const T = globalThis.Capacitor?.Plugins?.Transcribe;
  if (!T || !pcm || pcm.length < PCM_RATE / 4) return null;
  const a = await T.isAvailable().catch(() => ({ available: false }));
  if (!a.available) return null;
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const r = await T.transcribe({ pcm: btoa(bin), rate: PCM_RATE, lang });
  return { text: String(r.text || "").trim(), onDevice: !!r.onDevice };
}
export async function nativeWords() {
  const T = globalThis.Capacitor?.Plugins?.Transcribe;
  if (!T) return null;
  return T.isAvailable().catch(() => null);
}
// A computer: Chrome's recognizer, live while recording, and only when it runs on this
// computer (its local model). Never one that sends the voice away. Resolves to null otherwise.
// Only in a real browser: an embedded Chromium (Android's WebView, the desktop window's Qt)
// has no on-device recognizer behind this call, and asking it kills the page and the app.
export function embedded(nav = globalThis.navigator, g = globalThis) {
  if (g.Capacitor?.isNativePlatform?.()) return true;
  const ua = (nav && nav.userAgent) || "";
  return /; wv\)|QtWebEngine/.test(ua);
}
export async function liveWords(lang) {
  if (embedded()) return null;
  const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!SR || typeof SR.available !== "function") return null;
  try { if ((await SR.available({ langs: [lang], processLocally: true })) !== "available") return null; } catch { return null; }
  const r = new SR();
  r.lang = lang; r.continuous = true; r.interimResults = true; r.processLocally = true;
  return r;
}

/* ------------------------------------------------------------ keeping */
// The sound itself lives in this device's database, beside the post that names it.
let dbp = null;
function db() {
  return (dbp ||= new Promise((res, rej) => {
    const q = indexedDB.open("pco-voice", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("notes");
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction("notes", mode), r = fn(t.objectStore("notes"));
    t.oncomplete = () => res(r && r.result);
    t.onerror = () => rej(t.error);
  });
}
export const putAudio = (id, blob) => tx("readwrite", s => s.put(blob, id));
export const getAudio = id => tx("readonly", s => s.get(id));
export const deleteAudio = id => tx("readwrite", s => s.delete(id));
// Sounds no post names any more go (a note recorded and never posted).
export async function prune(keep) {
  const ids = await tx("readonly", s => s.getAllKeys()).catch(() => []);
  for (const id of ids || []) if (!keep.has(id)) await deleteAudio(id).catch(() => {});
}
export const newVoiceId = (now = Date.now()) => "v" + now.toString(36);
