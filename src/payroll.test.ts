import { expect, it } from "vitest";
import { defaultsPay, payroll, type PayProfile } from "./payroll";
import {
  calculate,
  initial,
  localSample,
  estimate,
  type Data,
} from "./finance";
import { withCoverage } from "./territory";
import { readFileSync } from "node:fs";
import catalog from "./salaries.json";
const calc = (gross: number, params: Partial<PayProfile> = {}) =>
  payroll({ ...defaultsPay, gross: String(gross), ...params })!;
it("descuenta cotizaciones y aplica la tarifa y mínimo personal en territorio común", () => {
  expect(calc(30000)).toMatchObject({
    contribution: 1950,
    taxable: 26050,
    minimum: 5550,
    rate: 16.42,
    withheld: 4926,
    annual: 23124,
    monthly: 1927,
  });
  expect(calc(0)).toBeNull();
  expect(calc(1200000)).toBeNull();
  expect(calc(30000, { cityTax: true }).rate).toBe(6.56);
  expect(calc(30000, { age: 1 }).minimum).toBe(6700);
  expect(calc(30000, { age: 2 }).minimum).toBe(8100);
});
it("calcula importes de nómina con extras iguales sin cambiar la capacidad anual", () => {
  const extra = calc(30000, { payCount: 14 });
  expect(extra.monthly).toBe(calc(30000).monthly);
  expect(extra.ordinary * 12 + extra.bonus * 2).toBeCloseTo(extra.annual, 0);
  expect(extra.ordinary).toBeLessThan(extra.monthly);
});
it("aplica el mínimo compartido o íntegro y el incremento por menores de tres años", () => {
  expect(calc(30000, { children: 1 }).minimum).toBe(6750);
  expect(calc(30000, { children: 1, toddlers: 1 }).minimum).toBe(8150);
  expect(
    calc(30000, { children: 1, toddlers: 1, family: "single" }).minimum,
  ).toBe(10750);
  expect(calc(30000, { children: 4, full: true })).toMatchObject({
    minimum: 19150,
    taxable: 25450,
  });
  expect(calc(18000, { children: 1, family: "spouse" }).rate).toBe(0);
  expect(calc(18000, { children: 2, family: "single" }).rate).toBe(0);
  expect(calc(18000, { family: "single" })).toEqual(calc(18000));
});
it("distingue grados de discapacidad, asistencia y gastos adicionales", () => {
  expect(
    calc(30000, { disability: "medium", children: 1, toddlers: 1 }),
  ).toMatchObject({ monthly: 2103.25, rate: 9.37, minimum: 11150 });
  expect(calc(30000, { disability: "assisted" })).toMatchObject({
    taxable: 18300,
    minimum: 11550,
  });
  expect(calc(30000, { disability: "high" })).toMatchObject({
    minimum: 17550,
    taxable: 18300,
  });
  const b = calculate({ ...initial, salary: 2103.25, familyCosts: 215 });
  expect(b.max).toBe(630.97);
  expect(b.balance(550)).toBe(738.25);
  expect(calculate({ ...initial, familyCosts: 800 }).max).toBe(0);
});
it("aplica topes, contratos cortos, tramos de solidaridad y reducciones de rentas bajas", () => {
  expect(calc(15000, { minimum: 0 }).rate).toBe(0);
  expect(calc(15000, { minimum: 0, contract: "short" }).rate).toBe(2);
  expect(
    calc(15000, { minimum: 0, contract: "short", cityTax: true }).rate,
  ).toBe(0.8);
  expect(calc(30000, { contract: "temporary" }).contribution).toBe(1965);
  expect(
    calc(30000, { contract: "temporary", disability: "medium" }).contribution,
  ).toBe(1950);
  expect(calc(18000).taxable).toBe(10989.5);
  expect(calc(20000).taxable).toBe(15505.85);
  expect(calc(100000).contribution).toBeCloseTo(
    61214.4 * 0.065 + 6121.44 * 0.0019 + 24485.76 * 0.0021 + 8178.4 * 0.0024,
    2,
  );
  expect(calc(350000).rate).toBeGreaterThan(40);
});
it("todas las referencias profesionales tienen procedencia y un sueldo calculable", () => {
  expect(new Set(catalog.jobs.map((j) => j.id)).size).toBe(195);
  expect(catalog.jobs.filter((j) => j.annual)).toHaveLength(150);
  for (const j of catalog.jobs) {
    const g = catalog.groups[j.group as keyof typeof catalog.groups];
    expect(g.pay).toBeGreaterThan(0);
    if (j.annual) {
      expect(j.n).toBeGreaterThanOrEqual(10);
      expect(j.date).toMatch(/^2026-/);
    }
    expect(calc(j.annual ?? g.pay).monthly).toBeGreaterThan(0);
  }
});
const data: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
it("amplía la cobertura sin mezclar fianzas con precios por metro ni con medianas provinciales", () => {
  const all = estimate(data, 0);
  expect(all.towns.filter((t) => t.incasol)).toHaveLength(81);
  expect(all.towns.filter((t) => t.deposit && !t.rent)).toHaveLength(276);
  const town = all.towns.find((t) => t.id === "08063")!;
  expect(town).toMatchObject({ rent: 763.33, incasol: true, m2: null });
  expect(
    estimate(data, 70).towns.find((t) => t.id === town.id)?.rent,
  ).toBeNull();
  expect(all.provinces.map((p) => p.rent)).toEqual(
    estimate(
      { ...data, towns: data.towns.filter((t) => !t.incasol) },
      0,
    ).provinces.map((p) => p.rent),
  );
});
it("calcula referencias próximas sin incluir el propio municipio, estimaciones, otras provincias ni muestras de menos de tres", () => {
  const { towns } = withCoverage(data, true);
  const town = towns.find((t) => t.id === "48916")!;
  const sample = localSample(town, towns);
  expect(sample.value).toBe(627.66);
  expect(sample.rows).toHaveLength(5);
  expect(
    sample.rows.every(
      ({ t, km }) =>
        km <= 30 && t.id.startsWith("48") && !t.proxy && !t.incasol,
    ),
  ).toBe(true);
  expect(
    localSample(town, [town, ...sample.rows.slice(0, 2).map((o) => o.t)]).value,
  ).toBeNull();
});
