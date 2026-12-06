// Loopback dev server for the phase 2 spike. Nothing here is meant for a public host.
// Usage: node serve.mjs TRACE_DIR MODEL.onnx [port]
// Serves this folder, /model.onnx and /trace/*; POST /result saves a run to results/.
// Counts bytes sent per run (the engine worker's downloads are invisible to the page).
import { createServer } from "node:http";
import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const [traceDir, modelPath, port = "5173"] = process.argv.slice(2);
const root = resolve(".");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".wasm": "application/wasm", ".onnx": "application/octet-stream",
};
let sent = {};

function fileFor(url) {
  if (url === "/") return join(root, "index.html");
  if (url === "/model.onnx") return resolve(modelPath);
  if (url.startsWith("/trace/")) return join(resolve(traceDir), normalize(url.slice(7)));
  const p = join(root, normalize(url));
  return p.startsWith(root) ? p : null;
}

createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (req.method === "POST" && url === "/result") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const run = JSON.parse(body);
      run.server_bytes = sent;
      sent = {};
      mkdirSync("results", { recursive: true });
      const name = `results/${run.label}-${run.engine}-${Date.now()}.json`;
      writeFileSync(name, JSON.stringify(run, null, 1));
      console.log("saved", name);
      res.end("ok");
    });
    return;
  }
  if (url === "/reset") {
    sent = {};
    return res.end("ok");
  }
  const path = fileFor(url);
  let size;
  try {
    size = statSync(path).size;
  } catch {
    res.statusCode = 404;
    return res.end();
  }
  sent[url] = (sent[url] || 0) + size;
  res.writeHead(200, {
    "Content-Type": TYPES[extname(path)] || "application/octet-stream",
    "Content-Length": size,
    "Cache-Control": "no-store", // every load is a cold start
  });
  createReadStream(path).pipe(res);
}).listen(Number(port), "127.0.0.1", () => console.log(`http://localhost:${port}`));
