// The legends' faces, made by the app's own photo path (static/app/face.js: cut out,
// relight, shrink, Portrait) from free photographs, so they are what a person gets from
// "From a photo" with the same crop. Reproducible: the sources are pinned by sha256.
//
//   node scripts/legend_faces.mjs            # print each legend's `px` for legends.js
//
// Needs ImageMagick (`magick`) to decode the JPEGs; dev-only, nothing ships but the pixels.
// Sources (Wikimedia Commons, 800 px renditions via Special:FilePath, as of 2026-12-07):
//   Morphy      "Paul Morphy 1859 photo portrait.jpg"         public domain
//   Capablanca  "M. (José Raúl) Capablanca, champion d'échecs - btv1b53045803j.jpg"
//               (Agence Rol, Gallica)                         public domain
//   Tal         "Mikhail Tal 1973.jpg" (Nationaal Archief, Anefo)  CC0
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as F from "../src/pco/play/static/app/face.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, ".pco", "legend-faces");
export const SOURCES = [
  { slug: "morphy", file: "Paul Morphy 1859 photo portrait.jpg",
    sha256: "bbea2c0bada9a669adf0ef43abc973833ca85925f6a3c752fc4b5f0a6155cb16", crop: [145, 37, 193] },
  { slug: "capablanca", file: "M. (José Raúl) Capablanca, champion d'échecs - btv1b53045803j.jpg",
    sha256: "a55fbf303c0b398a01b6cc9dd0a1c94fbe7bbaefdc74e8fca46582adacd7c839", crop: [101, 52, 853] },
  { slug: "tal", file: "Mikhail Tal 1973.jpg",
    sha256: "059e51c84ff2a2b72f618151c158bb9d4184d2717ba17a8cfeb68b8ac5ee5e90", crop: [161, 379, 556] },
];

export async function source({ slug, file, sha256 }) {
  const path = join(CACHE, `${slug}.jpg`);
  if (!existsSync(path)) {
    mkdirSync(CACHE, { recursive: true });
    const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=800`;
    const res = await fetch(url, { headers: { "User-Agent": "you-vs-you legend faces (dev script)" } });
    if (!res.ok) throw new Error(`${slug}: HTTP ${res.status} for ${url}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  const got = createHash("sha256").update(readFileSync(path)).digest("hex");
  if (got !== sha256) throw new Error(`${slug}: sha256 ${got}, expected ${sha256} (delete ${path} to fetch again)`);
  return path;
}

// The maker's develop(), with ImageMagick in the canvas's place. `extra`: more magick
// options applied after the crop (the bench uses them to change the light).
export function develop(path, [sx, sy, side], extra = []) {
  const S = 96;
  const rgba = new Uint8ClampedArray(execFileSync("magick", [path, "-auto-orient",
    "-crop", `${side}x${side}+${sx}+${sy}`, "+repage", "-resize", `${S}x${S}!`, ...extra, "-depth", "8", "RGBA:-"]));
  const alpha = F.cutout(rgba, S, { preserveHair: true });
  for (let i = 0; i < S * S; i++) rgba[i * 4 + 3] = Math.min(rgba[i * 4 + 3], alpha[i]);
  F.relight(rgba, S);
  return { g: F.dither(F.shrink(rgba, S), { contrast: 110, style: "portrait", hi: rgba, S }), features: F.findFeatures(rgba, S) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const s of SOURCES) console.log(`${s.slug}: "${F.encode(develop(await source(s), s.crop).g)}"`);
}
