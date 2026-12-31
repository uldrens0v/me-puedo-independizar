import { it, expect } from "vitest";
import { initial } from "./finance";
import { forecast, emptyHome, defaultFund } from "./moving";
import { firstYear } from "./firstYear";
const m = forecast(
  { ...initial, salary: 1800, expenses: 500, save: 200 },
  emptyHome,
  800,
  defaultFund,
)!;
it("el primer mes no cobra el alquiler dos veces", () => {
  const r = firstYear(m, 3100, []);
  expect(r.signing).toBe(1500);
  expect(r.rows[0].cash).toBe(2600);
  expect(r.final).toBe(5900);
  expect(r.firstNegative).toBeNull();
});
it("calcula el déficit de firma aunque el sueldo posterior lo cubra", () => {
  expect(firstYear(m, 1200, [])).toMatchObject({
    need: 400,
    firstNegative: 0,
    final: 4000,
  });
});
it("compensa cobros coincidentes y encuentra el peor cierre en céntimos", () => {
  const r = firstYear(m, 1600, [
    { month: 2, income: false, amount: 1600.27 },
    { month: 2, income: true, amount: 100.17 },
    { month: 3, income: false, amount: 500 },
  ]);
  expect(r.firstNegative).toBe(2);
  expect(r.need).toBe(300.1);
  expect(r.rows[1].cash).toBe(-100.1);
});
