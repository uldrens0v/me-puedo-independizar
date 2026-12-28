import { it, expect } from "vitest";
import { initial } from "./finance";
import { defaultFund, emptyHome, blankSpending } from "./moving";
import { encodePlan, decodePlan } from "./planFile";
const snapshot = {
  plan: { ...initial, familyCosts: 30 },
  size: 70,
  allAreas: false,
  spending: { ...blankSpending(), annual: 5400 },
  move: {
    home: { ...emptyHome, code: "01059" },
    list: [{ ...emptyHome, price: 540.12 }],
    fund: defaultFund,
  },
};
const places = { "01059": true };
it("recupera un plan en otro dispositivo sin la nómina ni el segundo sueldo inactivo", () => {
  const data = {
    ...snapshot,
    plan: { ...snapshot.plan, other: 1300, children: 2, disability: "medium" },
    profile: { job: "test" },
  };
  const text = encodePlan(data);
  expect(text).not.toMatch(/children|disability|profile|1300/);
  expect(decodePlan(text, places)).toEqual(snapshot);
});
it("rechaza datos incompatibles, códigos ajenos, tamaños excesivos e importes incoherentes", () => {
  const x = JSON.parse(encodePlan(snapshot));
  const bad = [
    {},
    { ...x, format: 0 },
    { ...x, size: 31 },
    { ...x, plan: { ...x.plan, expenses: 20 } },
    { ...x, plan: { ...x.plan, limit: 0 } },
    { ...x, move: { ...x.move, list: Array(4).fill(emptyHome) } },
  ];
  for (const invalid of bad)
    expect(() => decodePlan(JSON.stringify(invalid), places)).toThrow();
  for (const h of [
    { code: "toString" },
    { price: -1 },
    { parts: 0 },
    { price: "0" },
    { deposit: 1.5 },
    { extra: 1.234 },
    { setup: 1e90 },
    { code: "04001" },
  ]) {
    expect(() =>
      decodePlan(
        JSON.stringify({
          ...x,
          move: { ...x.move, home: { ...emptyHome, ...h } },
        }),
        places,
      ),
    ).toThrow();
  }
  expect(() =>
    decodePlan(" ".repeat(33000) + JSON.stringify(x), places),
  ).toThrow();
});
it("conserva el ahorro actual de cero y las opciones de la pareja", () => {
  const data = {
    ...snapshot,
    size: 0,
    spending: null,
    plan: { ...initial, pair: true, other: 1050, familyCosts: 0 },
    move: { home: emptyHome, fund: { ...defaultFund, monthly: 0 }, list: [] },
  };
  expect(decodePlan(encodePlan(data), places)).toEqual(data);
});

it("acepta las reservas de 9 y 12 meses y rechaza valores sin opción en la interfaz", () => {
  for (const months of [9, 12, 10]) {
    const file = encodePlan({
      ...snapshot,
      move: { ...snapshot.move, fund: { ...defaultFund, months } },
    });
    if (months === 10) expect(() => decodePlan(file, places)).toThrow();
    else expect(decodePlan(file, places).move.fund.months).toBe(months);
  }
});
it("valida las ayudas y abre los planes anteriores sin ese dato", () => {
  const x = { ...snapshot, plan: { ...snapshot.plan, benefits: 80.25 } };
  const encoded = encodePlan(x);
  expect(decodePlan(encoded, places)).toEqual(x);
  const old = JSON.parse(encoded);
  delete old.plan.benefits;
  expect(decodePlan(JSON.stringify(old), places)).toEqual(snapshot);
  old.plan.benefits = -1;
  expect(() => decodePlan(JSON.stringify(old), places)).toThrow();
  expect(
    decodePlan(
      encodePlan({
        ...snapshot,
        plan: { ...snapshot.plan, benefits: undefined },
      }),
      places,
    ),
  ).toEqual(snapshot);
});
