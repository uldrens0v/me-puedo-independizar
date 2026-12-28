import { readFileSync } from "node:fs";
import { localSample, median, money } from "../src/finance.ts";
const { towns, provinces } = JSON.parse(
  readFileSync("public/map.json", "utf8"),
);
const errors = [];
let added = 0;
for (const p of provinces) {
  const list = towns.filter((t) => t.id.startsWith(p.id));
  for (const t of list) {
    const sample = localSample(t, list);
    if (sample.value === null || t.incasol) continue;
    if (!t.rent) {
      added++;
      continue;
    }
    const group = list.filter((o) => o.id !== t.id && !o.incasol && o.rent);
    const provincial = median(group.map((o) => o.rent));
    errors.push({
      local: Math.abs(t.rent - sample.value),
      provincial: Math.abs(t.rent - provincial),
      small: t.pop < 5000,
    });
  }
}
for (const subset of [errors, errors.filter((t) => t.small)]) {
  console.log("N", subset.length);
  for (const key of ["local", "provincial"]) {
    const values = subset.map((o) => o[key]).sort((a, b) => a - b);
    console.log(
      key,
      "MAE",
      money(values.reduce((a, b) => a + b) / values.length),
      "median",
      median(values),
      "p90",
      money(values[Math.ceil(values.length * 0.9) - 1]),
    );
  }
}
console.log("Missing with a local sample", added);
console.log(
  "Affordable at 405",
  towns.filter((t) => t.rent && t.rent <= 405).length,
);
