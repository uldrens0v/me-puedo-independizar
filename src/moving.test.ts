import { expect, it } from "vitest";
import { initial } from "./finance";
import {
  emptyHome,
  defaultFund,
  amountByDeadline,
  forecast,
  simulate,
  when,
  spendingTotal,
  verdict,
} from "./moving";
const h = { ...emptyHome, parts: 2, setup: 350, extra: 50 };
it("prorratea los gastos anuales sin perder céntimos", () => {
  expect(spendingTotal({ monthly: [0.1, 0.2, 349.7], annual: 120.01 })).toBe(
    360.01,
  );
});
it("separa la fianza, el primer mes y el fondo de emergencia", () => {
  expect(
    forecast(initial, h, 800, { ...defaultFund, saved: 850 }),
  ).toMatchObject({
    ownRent: 400,
    costs: 500,
    entry: 1150,
    deposit: 400,
    reserve: 2700,
    target: 3850,
    deficit: 3000,
    wait: 20,
    year: 11150,
    balance: 300,
    within: true,
  });
});
it("prioriza el precio anunciado y deja los precios desconocidos sin evaluar", () => {
  expect(forecast(initial, h, null, defaultFund)).toBeNull();
  expect(simulate(initial, { ...h, price: 0 }, 650)).toBeNull();
  expect(
    simulate(initial, { ...h, price: 1000, parts: 3 }, null)?.ownRent,
  ).toBe(333.34);
});
it("mantiene los ingresos del hogar separados de las partes del alquiler", () => {
  const p = { ...initial, pair: true, other: 900, familyCosts: 120 };
  expect(simulate(p, h, 800)).toMatchObject({
    income: 2250,
    costs: 620,
    ownRent: 400,
  });
  expect(simulate(p, h, 800, "other")?.income).toBe(1350);
  expect(simulate(p, h, 800, "income")?.income).toBe(2025);
  expect(simulate(p, h, 800, "bills")?.costs).toBe(720);
  expect(simulate(p, h, 800, "rent")?.ownRent).toBe(440);
});
it("distingue saldo, ahorro y límite de esfuerzo", () => {
  expect(
    [400, 405.01, 750.01, 900.01].map((r) =>
      verdict(simulate(initial, emptyHome, r)!),
    ),
  ).toEqual([
    "Dentro de tu presupuesto",
    "Superas tu límite de alquiler",
    "No alcanzas el ahorro previsto",
    "Los ingresos no cubren los gastos",
  ]);
});
it("calcula el mes de llegada sin desbordamientos ni divisiones por cero", () => {
  const plan = (saved: number, monthly: number) =>
    forecast(initial, h, 800, { saved, monthly, months: 0 })!;
  expect(plan(1150, 0).wait).toBe(0);
  expect(plan(1200, 0).progress).toBe(1);
  expect(plan(1149.99, 0).wait).toBeNull();
  expect(plan(1149.99, 0.01).wait).toBe(1);
  expect(plan(1000, 149.99).wait).toBe(2);
  expect(when(1, new Date(2026, 0, 31))).toContain("febrero");
  expect(when(1, new Date(2026, 11, 31))).toContain("2027");
  expect(when(null)).toBe("Sin fecha");
  expect(when(0)).toBe("Ya cubierto");
  expect(when(1201)).toMatch(/100 años/);
});
it("calcula el ahorro mínimo hasta el último céntimo", () => {
  expect(amountByDeadline(100, 3)).toBe(33.34);
  expect(amountByDeadline(1800, 12)).toBe(150);
  expect(amountByDeadline(0, 1)).toBe(0);
});
it("mantiene las ayudas cuando se pierde el segundo sueldo", () => {
  const p = { ...initial, pair: true, other: 900, benefits: 140.5 };
  expect(simulate(p, h, 800)?.income).toBe(2390.5);
  expect(simulate(p, h, 800, "other")?.income).toBe(1490.5);
  expect(simulate({ ...p, benefits: undefined }, h, 800)?.income).toBe(2250);
});
