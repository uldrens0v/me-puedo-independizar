import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { type Data, estimate, calculate, initial, validData } from "./finance";
import {
  territorialSearch,
  groupedByProvince,
  withCoverage,
  origin,
  territory,
} from "./territory";
import { csv } from "./export";
const raw: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
const all = [...raw.provinces, ...raw.towns];
const find = territorialSearch(all);
it("cada municipio tiene un grupo y todos los códigos se pueden seleccionar", () => {
  expect(validData(raw)).toBe(true);
  const groups = groupedByProvince(raw);
  expect(groups.size).toBe(52);
  expect([...groups.values()].flat()).toHaveLength(8132);
  expect(
    raw.provinces.every(
      (p) =>
        groups.get(p.id)!.length > 0 &&
        groups.get(p.id)!.reduce((n, t) => n + t.pop, 0) === p.pop,
    ),
  ).toBe(true);
  expect(
    all.every(
      (p) =>
        find(p.id)[0] === p && p.bounds?.every(Number.isFinite) && p.pop > 0,
    ),
  ).toBe(true);
  expect(find("48916")[0].name).toBe("Usansolo");
  expect(territory(find("51")[0])).toBe("Ciudad autónoma");
  expect(territory(find("52001")[0])).toBe("Municipio");
});
it("diferencia provincias y homónimos, admite alias e identificadores con ceros", () => {
  expect(
    find("madrid")
      .slice(0, 2)
      .map((p) => p.id),
  ).toEqual(["28079", "28"]);
  expect(find("01")[0].name).toContain("Álava");
  expect(find("Vizcaya")[0].id).toBe("48");
  expect(find("Baleares").some((t) => t.id === "07")).toBe(true);
  expect(find("Alboraia").some((t) => t.id === "46013")).toBe(true);
  expect(find("")).toEqual([]);
  expect(find("00")).toEqual([]);
});
it("cada área funciona con cualquier tamaño, sin confundir procedencias", () => {
  for (const size of [0, ...Array.from({ length: 25 }, (_, i) => 30 + 5 * i)]) {
    const local = estimate(raw, size);
    const { towns, provinces } = withCoverage(local, true);
    const medians = new Map(provinces.map((p) => [p.id, p.rent]));
    expect(towns.filter((t) => t.proxy)).toHaveLength(size ? 5577 : 5496);
    const budget = calculate(initial);
    expect(
      towns.every(
        (t, i) =>
          t.rent !== null &&
          t.rent > 0 &&
          budget.level(t.rent) !== 4 &&
          (t.proxy
            ? t.rent === medians.get(t.id.slice(0, 2)) && !t.m2
            : t === local.towns[i]),
      ),
    ).toBe(true);
    expect(
      withCoverage(local, false).towns.filter((t) => t.rent === null),
    ).toHaveLength(size ? 5577 : 5496);
  }
});
it("mantiene el origen en CSV y no inventa precios si tampoco hay mediana", () => {
  const t = raw.towns.find((t) => t.rent === null)!;
  const missing = estimate({ ...raw, towns: [t] }, 0);
  expect(withCoverage(missing, true).towns[0].rent).toBe(null);
  const v = withCoverage(raw, true).towns.find((v) => v.id === t.id)!;
  expect(origin(v)).toBe("Referencia provincial");
  expect(csv([v], 0)).toContain("Referencia provincial");
  expect(t.rent).toBeNull();
});
