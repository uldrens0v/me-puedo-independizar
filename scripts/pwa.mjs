// Build an immutable snapshot. The next worker takes over once all older tabs close.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "index.html",
  "map.json",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "NOTICE.txt",
  ...readdirSync("dist/assets")
    .sort()
    .map((f) => "assets/" + f),
];
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("dist/" + f));
hash.update(readFileSync("dist/ejemplo-zaragoza.mp4"));
const template = readFileSync("scripts/worker.js", "utf8");
const revision = hash.update(template).digest("hex").slice(0, 20);
writeFileSync(
  "dist/sw.js",
  "const files=" +
    JSON.stringify(files) +
    ', version="' +
    revision +
    '";\n' +
    template,
);
