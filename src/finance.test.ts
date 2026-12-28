import { it, expect } from "vitest";
import {
  finance,
  norm,
  euro,
  calculate,
  initial,
  searchIndex,
  estimate,
  median,
  validData,
  nearby,
  distance,
  netAfterCosts,
  sum,
  type Data,
  type Place,
} from "./finance";
import { csv } from "./export";
import { readFileSync } from "node:fs";

it("respeta los límites y los precios desconocidos", () => {
  const f = finance(2000, 0, 0, 30);
  expect(f.max).toBe(600);
  expect([600, 600.01, 700, 800, 801, null].map(f.level)).toEqual([
    0, 1, 1, 2, 3, 4,
  ]);
  expect(f.effort(600)).toBe("30,0 %");
  expect(f.needed(600)).toBe(2000);
});
it("prioriza el ahorro y los gastos", () => {
  const f = finance(2400, 1900, 300, 30);
  expect(f.max).toBe(200);
  expect(f.needed(201)).toBe(2401);
  expect(f.level(201)).toBe(3);
  expect(finance(100, 300, 0, 40).max).toBe(0);
});
it("maneja ingresos nulos y acentos", () => {
  expect(finance(0, 0, 0, 30).effort(500)).toBe("—");
  expect(finance(0, 0, 0, 30).level(500)).toBe(3);
  expect(norm(" Málaga ")).toBe("malaga");
});
const data: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
const byId = Object.fromEntries(data.towns.map((t) => [t.id, t]));
const madrid = byId["28079"],
  zaragoza = byId["50297"];
it("calcula el presupuesto combinado sin contar un segundo salario desactivado", () => {
  expect(sum({ ...initial, other: 1000 })).toBe(1350);
  expect(calculate({ ...initial, pair: true, other: 1000 }).max).toBe(705);
});
it("clasifica en céntimos incluso con importes decimales", () => {
  const b = finance(1800, 1099.99, 300, 30);
  expect(b.available).toBe(400.01);
  expect(b.balance(400.01)).toBe(0);
  expect(b.level(400.01)).toBe(0);
  expect(b.level(400.02)).toBe(3);
  expect(finance(1000.01, 0, 0, 30).max).toBe(300);
  expect(b.needed(400.01)).toBe(1800);
});
it("comprueba que el sueldo mínimo es suficiente y un euro menos nunca lo es", () => {
  for (const limit of [10, 23, 30, 45, 60]) {
    const model = finance(1000, 300, 123, limit);
    for (const t of data.towns) {
      if (t.rent === null) continue;
      const n = model.needed(t.rent);
      if (
        finance(n, 300, 123, limit).level(t.rent) !== 0 ||
        finance(n - 1, 300, 123, limit).level(t.rent) === 0
      )
        throw new Error(t.name);
    }
  }
});
it("verifica la cobertura, la integridad y los datos ausentes", () => {
  expect(validData(data)).toBe(true);
  expect(data.towns).toHaveLength(8132);
  expect(data.towns.filter((t) => t.rent !== null)).toHaveLength(2636);
  expect(data.provinces).toHaveLength(52);
  expect(
    data.towns.every(
      (t) =>
        /^\d{5}$/.test(t.id) &&
        t.d.length > 0 &&
        (t.rent === null ||
          (t.incasol && t.deposit?.value === t.rent) ||
          (t.m2! > 0 && t.contracts! >= 10)),
    ),
  ).toBe(true);
  expect(validData({ ...data, towns: [madrid, madrid] })).toBe(false);
  expect(validData({ ...data, provinces: [] })).toBe(false);
  expect(validData({ ...data, towns: [{ ...madrid, rent: 0 }] })).toBe(false);
});
it("calcula las medianas de importes sin introducir ceros", () => {
  expect(median([])).toBe(null);
  expect(median([200, 100, 900])).toBe(200);
  expect(median([300, 200.01])).toBe(250.01);
  const reference = estimate(data, 0);
  expect(reference.towns).toBe(data.towns);
  const sized = estimate(data, 70);
  expect(sized.towns.find((t) => t === madrid)).toBeUndefined();
  expect(sized.towns.find((t) => t.id === madrid.id)?.rent).toBe(977.78);
  expect(madrid.rent).toBe(868.75);
  expect(sized.towns.filter((t) => !t.rent)).toHaveLength(5577);
  for (const p of sized.provinces)
    expect(p.rent).toBe(
      median(
        sized.towns
          .filter((t) => t.id.startsWith(p.id) && t.rent)
          .map((t) => t.rent!),
      ),
    );
});
it("busca por código, nombre completo o sin tildes", () => {
  const search = searchIndex(data.towns);
  expect(search("")).toEqual([]);
  expect(search("malaga")[0].name).toBe("Málaga");
  expect(search("A Coruña")[0].id).toBe("15030");
  expect(search("08019")[0].name).toBe("Barcelona");
  expect(search("madrid")[0]).toBe(madrid);
  expect(search("Zaragoza")[0]).toBe(zaragoza);
  expect(search("municipio inexistente")).toHaveLength(0);
});
it("separa la distancia geográfica de la posición del recuadro de Canarias", () => {
  expect(distance(madrid, madrid)).toBe(0);
  expect(distance(madrid, zaragoza)).toBeGreaterThan(240);
  expect(distance(madrid, zaragoza)).toBeLessThan(300);
  expect(distance(madrid, byId["35016"])).toBeGreaterThan(1600);
  expect(distance(byId["38038"], byId["35016"])).toBeLessThan(135);
  const list = nearby(madrid, data.towns, 550);
  expect(list).toHaveLength(4);
  expect(
    list.every(
      ({ t, km }, i) =>
        km <= 100 &&
        t !== madrid &&
        t.rent !== null &&
        t.rent <= 550 &&
        (!i || km >= list[i - 1].km),
    ),
  ).toBe(true);
  expect(nearby(madrid, data.towns, 0)).toEqual([]);
});
it("compara empleos con transporte, gastos, alquiler gratuito y datos ausentes", () => {
  const job = {
    id: madrid.id,
    pay: 1900,
    travel: 60,
    extra: 450,
    custom: null,
  };
  expect(netAfterCosts(job, madrid.rent)).toBe(521.25);
  expect(netAfterCosts(job, null)).toBeNull();
  expect(netAfterCosts({ ...job, pay: 0 }, 550)).toBeNull();
  expect(netAfterCosts({ ...job, custom: 0 }, null)).toBe(1390);
  expect(netAfterCosts({ ...job, custom: 1500.15 }, 550)).toBe(-110.15);
});
it("exporta datos en formato español y escapa texto de hoja de cálculo", () => {
  const row: Place = { ...zaragoza, name: '=X"YZ', rent: null, m2: null };
  const text = csv([madrid, row], 0);
  expect(text).toContain("868,75");
  expect(text).toContain(`"'=X""YZ"`);
  expect(text).not.toContain("null");
  expect(csv([madrid], 70)).toContain("Estimación 70 m²");
});

it("ordena coincidencias por prefijo y permite provincias sin precios", () => {
  const town = { ...madrid, name: "Santa Rosa", pop: 100 };
  const other = { ...zaragoza, name: "Villa de Santa Rosa", pop: 200 };
  const find = searchIndex([other, town]);
  expect(find("Santa")[0]).toBe(town);
  const result = estimate({ ...data, towns: [] }, 0);
  expect(result.provinces.every((p) => p.rent === null)).toBe(true);
});

it("formatea euros y redondea fracciones a céntimos", () => {
  expect(euro(1234.567)).toBe("1.234,57 €");
  expect(euro(-120)).toBe("-120 €");
  expect(euro(0)).toBe("0 €");
});
