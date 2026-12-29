import { it, expect } from "vitest";
import { initial, type Place } from "./finance";
import {
  capitalDistance,
  grossEstimate,
  listingLink,
  personalTarget,
  referencePrice,
  shore,
} from "./advice";
import { defaultsPay, payroll } from "./payroll";
import { simulate, forecast, defaultFund, emptyHome } from "./moving";
import { encodePlan, decodePlan } from "./planFile";
import regions from "./aidRegions.json";

it("reparte fianza y garantía y suma la parte de comunidad una vez", () => {
  const h = {
    ...emptyHome,
    price: 800,
    parts: 2,
    guarantee: 1,
    community: 25,
    setup: 100,
  };
  const result = forecast(initial, h, null, defaultFund)!;
  expect(result).toMatchObject({
    ownRent: 400,
    deposit: 800,
    entry: 1300,
    costs: 475,
    year: 10600,
    balance: 325,
  });
  expect(
    simulate(
      { ...initial, benefits: 150, pair: true, other: 1000 },
      h,
      null,
      "unemployed",
    )!.income,
  ).toBe(1150);
});
it("calcula el sueldo propio necesario y comprueba su conversión desde bruto", () => {
  const n = personalTarget(3000, {
    ...initial,
    other: 1100,
    pair: true,
    benefits: 200,
  });
  expect(n).toBe(1700);
  expect(
    personalTarget(250, {
      ...initial,
      other: 1100,
      pair: false,
      benefits: 300,
    }),
  ).toBe(0);
  for (const target of [800, 1200, n, 2400, 5000]) {
    const annual = grossEstimate(target)!;
    expect(
      payroll({ ...defaultsPay, gross: String(annual) })!.monthly,
    ).toBeGreaterThanOrEqual(target);
  }
  expect(grossEstimate(100000)).toBeNull();
});
it("solo ajusta la oferta por m² cuando hay superficie", () => {
  const p = { rent: 1407, reference: { kind: "offer", unit: 20.1 } } as Place;
  expect(referencePrice(p, 65)).toBe(1306.5);
  expect(referencePrice(p, 0)).toBe(1407);
  expect(referencePrice({ ...p, reference: { kind: "deposit" } }, 65)).toBe(
    1407,
  );
  expect(referencePrice(undefined, 65)).toBeNull();
});
it("conserva los datos de un anuncio y rechaza enlaces e importes no válidos al restaurarlo", () => {
  const home = {
    ...emptyHome,
    price: 850,
    rooms: 2,
    guarantee: 1,
    sqm: 75,
    furnished: false,
    community: 32.34,
    url: "https://www.idealista.com/inmueble/123/",
  };
  const data = {
    move: { home, fund: defaultFund, list: [home] },
    plan: initial,
    size: 0,
    allAreas: true,
    spending: null,
  };
  const saved = encodePlan(data);
  expect(decodePlan(saved, {}).move).toEqual(data.move);
  for (const url of [
    "https://a:b@example.com/",
    "http://example.org/",
    "javascript:void(0)",
    "texto",
  ]) {
    expect(listingLink(url)).toBeNull();
    expect(() => decodePlan(saved.replace(home.url, url), {})).toThrow();
  }
  for (const change of [
    { sqm: 0.1 },
    { guarantee: 4 },
    { community: -1 },
    { rooms: 100 },
    { furnished: "no" },
  ]) {
    const copy = JSON.parse(saved);
    Object.assign(copy.move.list[0], change);
    expect(() => decodePlan(JSON.stringify(copy), {})).toThrow();
  }
});
it("incluye las 52 zonas en ayudas y distingue costa y capital", () => {
  const codes = regions.flatMap((r) => r.codes);
  expect(codes.sort()).toEqual(
    Array.from({ length: 52 }, (_, i) => String(i + 1).padStart(2, "0")),
  );
  expect(shore["08019"]).toBeLessThanOrEqual(10);
  expect(shore["28079"]).toBeUndefined();
  const hubs = capitalDistance([
    { id: "28079", x: 400, y: 310 },
    { id: "28101", x: 401, y: 309 },
    { id: "28102", x: 515, y: 350 },
  ] as Place[]);
  expect(hubs.get("28079")).toBe(0);
  expect(hubs.has("28101")).toBe(true);
  expect(hubs.has("28102")).toBe(false);
});
