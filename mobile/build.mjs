// Assemble www/ for Capacitor: the app page, the Twin port, and every runtime asset, so the
// app works with no network. Usage: node build.mjs [--model PATH_TO_maia3-5m.onnx]
// The model must be the exact file whose SHA-256 is pinned in src/pco/assets.py: Twins
// exported by the desktop app name it, and app.js refuses Twins built on another model.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");
const www = join(here, "www");
const MODEL_SHA256 = "d8cca3fba6205f723ffed6bca6300f56a566049cfde384fb0e936286f03fd4bc";

const arg = process.argv.indexOf("--model");
const candidates = [
  arg > 0 ? process.argv[arg + 1] : null,
  process.env.PCO_MODEL,
  join(repo, "maia3-5m.onnx"),
  join(homedir(), ".local/share/pco/assets/models/maia3-5m/maia3-5m.onnx"),
].filter(Boolean);
const model = candidates.find((p) => existsSync(p));
if (!model) {
  console.error(`no maia3-5m.onnx found (tried ${candidates.join(", ")}); run \`uv run pco setup\``);
  process.exit(1);
}
const digest = createHash("sha256").update(readFileSync(model)).digest("hex");
if (digest !== MODEL_SHA256) {
  console.error(`${model} has SHA-256 ${digest}, expected ${MODEL_SHA256}`);
  process.exit(1);
}

rmSync(www, { recursive: true, force: true });
mkdirSync(join(www, "vendor"), { recursive: true });
mkdirSync(join(www, "fonts"), { recursive: true });
const copy = (from, to) => copyFileSync(from, join(www, to));
const nm = (p) => join(here, "node_modules", p);

// The page is the shared app (src/pco/play/static/app), the same one `pco play` serves;
// api.js sees Capacitor and answers requests on the device (local.js).
const app = join(repo, "src/pco/play/static/app");
mkdirSync(join(www, "legends"), { recursive: true });
for (const f of readdirSync(app)) if (/\.(html|js|css)$/.test(f)) copy(join(app, f), f);
for (const f of readdirSync(join(app, "legends"))) copy(join(app, "legends", f), `legends/${f}`);
for (const f of readdirSync(join(here, "legends"))) copy(join(here, "legends", f), `legends/${f}`);
copy(join(here, "src/twinfile.js"), "twinfile.js");
// The page needs only the Firebase project id (sign-in itself is native): read it from the
// Android config file so it is never copied by hand. No file, no cloud.json: cloud stays off.
const services = join(here, "android/app/google-services.json");
if (existsSync(services)) {
  const projectId = JSON.parse(readFileSync(services, "utf8")).project_info.project_id;
  writeFileSync(join(www, "cloud.json"), JSON.stringify({ projectId }));
}
copy(join(repo, "web/spike/twin.js"), "twin.js");
copy(model, "maia3-5m.onnx");
copy(nm("chess.js/dist/esm/chess.js"), "vendor/chess.js");
for (const f of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"])
  copy(nm(`onnxruntime-web/dist/${f}`), `vendor/${f}`);
for (const f of ["stockfish-19-single.js", "stockfish-19-single.wasm"])
  copy(nm(`stockfish/bin/${f}`), `vendor/${f}`);
for (const f of ["geist-pixel-square.woff2", "newsreader.woff2", "newsreader-italic.woff2", "plexmono-400.woff2", "plexmono-500.woff2"])
  copy(join(repo, "src/pco/play/static/fonts", f), `fonts/${f}`);
console.log(`www/ ready (model ${model})`);
