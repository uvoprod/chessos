// Post-build: writes out/sw.js with a precache list of every exported file.
// Re-run on every build; the version hash changes whenever any file changes,
// which makes installed copies update themselves on next launch.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
})(OUT);

const hash = createHash("sha256");
const urls = [];
for (const f of files.sort()) {
  const rel = "/" + relative(OUT, f).split(sep).join("/");
  if (rel === "/sw.js" || rel.endsWith(".map")) continue;
  hash.update(rel).update(readFileSync(f));
  // Pages are served at their directory URL (trailingSlash).
  urls.push(BASE + (rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel));
}
const version = hash.digest("hex").slice(0, 12);
const template = readFileSync("scripts/sw-template.js", "utf8");
writeFileSync(
  join(OUT, "sw.js"),
  template
    .replace("__VERSION__", version)
    .replace("__BASE__", JSON.stringify(BASE))
    .replace("__PRECACHE__", JSON.stringify(urls)),
);
console.log(`sw.js: ${urls.length} files precached, version ${version}`);
