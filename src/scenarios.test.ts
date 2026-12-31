import { describe, it, expect } from "vitest";
import {
  overview,
  split,
  fairShare,
  forecastYears,
  protection,
  savingsPlan,
  purchase,
  career,
  survey,
} from "./scenarios";
import { currentRents } from "./rents";
import { withCoverage } from "./territory";
import { readFileSync } from "node:fs";
import type { Data } from "./finance";
const raw: Data = JSON.parse(readFileSync("public/map.json", "utf8"));

const h = {
  first: 1800,
  second: 0,
  benefits: 0,
  costs: 500,
  saving: 200,
  limit: 30,
  rent: 800,
};
const flat = {
  price: 200000,
  down: 20,
  fees: 10,
  interest: 3,
  term: 20,
  upkeep: 100,
  rise: 0,
  appreciation: 0,
};
describe("Decisiones del hogar", () => {
  it("incluye la ayuda una vez, incluso cuando sobra", () => {
    for (const benefits of [0, 100, 2000])
      for (const fraction of [0, 0.5, 1, 0.312]) {
        const p = { ...h, second: 1200, rent: 853.37, benefits };
        const [a, b] = split(p, fraction);
        expect(a.remaining + b.remaining).toBeCloseTo(overview(p).balance, 6);
      }
    expect(fairShare({ ...h, second: 1200 })).toBe(0.6);
    expect(fairShare({ ...h, first: 0 })).toBe(0.5);
  });
  it("actualiza cinco veces y suma cinco años completos", () => {
    const f = forecastYears(h, 10, 0, 0);
    expect(f[0].balance).toBe(300);
    expect(f[2].extra).toBe(2976);
    expect(f[5].rent).toBe(1288.41);
    expect(f[5].balance).toBe(-188.41);
    expect(forecastYears({ ...h, first: 0 }, 0, 0, 0)[0].effort).toBe("—");
  });
  it("no sigue cobrando la prestación después de su fin", () => {
    expect(protection(h, 1300, 1300, 3)).toEqual({
      months: 4,
      gap: 1300,
      need: 2600,
    });
    expect(protection(h, 0, 2000, 0).months).toBe(0);
    expect(protection(h, 599, 1000, 3).months).toBe(1);
    expect(protection({ ...h, second: 1300 }, 0, 0, 0).months).toBeNull();
  });
  it("redondea al alza el ahorro mensual y controla metas vencidas", () => {
    expect(savingsPlan(h, 3100, 200, 0, 3, 25, 26)).toEqual({
      goal: 5500,
      gap: 2400,
      wait: 12,
      perMonth: 200,
    });
    expect(savingsPlan(h, 3100, 0, 1, 3, 25, 26).perMonth).toBe(200.09);
    expect(savingsPlan(h, 0, 0, 0, 3, 25, 25)).toMatchObject({
      wait: null,
      perMonth: null,
    });
    expect(savingsPlan(h, 10000, 0, 0, 0, 25, 28).wait).toBe(0);
  });
  it("distingue principal de costes y detiene la deuda al terminar el plazo", () => {
    const q = purchase(h, flat, 10);
    expect(q.payment).toBeCloseTo(887.36, 2);
    expect(q.interest).toBeCloseTo(q.payment * 120 - (160000 - q.debt), 0);
    expect(q.entry).toBe(60000);
    expect(purchase(h, flat, 30).debt).toBe(0);
    expect(purchase(h, flat, 30).interest).toBe(purchase(h, flat, 20).interest);
    expect(purchase(h, { ...flat, interest: 0 }, 30)).toMatchObject({
      interest: 0,
      cost: 56000,
      renting: 288000,
    });
    expect(
      purchase(h, { ...flat, down: 100, appreciation: -10 }, 1),
    ).toMatchObject({ payment: 0, equity: 180000, cost: 41200 });
  });
  it("separa la entrada del coste acumulado al comparar la compra", () => {
    const result = purchase(h, { ...flat, interest: 0 }, 4);
    expect(result.history.map((y) => y.cost)).toEqual([
      21200, 22400, 23600, 24800,
    ]);
    expect(result.firstCheaper).toBe(3);
    expect(purchase(h, flat, 1).firstCheaper).toBeNull();
    expect(
      purchase(h, { ...flat, fees: 0, interest: 0, upkeep: 800 }, 2)
        .firstCheaper,
    ).toBeNull();
    expect(purchase(h, { ...flat, term: 1 }, 2).history[1].debt).toBe(0);
  });
  it("descuenta la mudanza una vez", () =>
    expect(career(100, 300, 20, 60)).toEqual({ annual: 900, hours: 240 }));
});
describe("Observatorio", () => {
  const { towns } = withCoverage(currentRents(raw, 0), true);
  it("no cuenta precios provinciales como locales", () => {
    expect(survey(towns, "", "offer", 9999, 0).rows.length).toBe(276);
    expect(survey(towns, "", "local", 9999, 0).rows.length).toBe(797);
    expect(survey(towns, "", "estimate", 9999, 0).rows.length).toBe(1863);
    expect(survey(towns, "50", "deposit", 9999, 0).share).toBeNull();
    expect(
      survey(towns, "50", "offer", 812, 500000).affordable.map((t) => t.id),
    ).toEqual(["50297"]);
  });
});
