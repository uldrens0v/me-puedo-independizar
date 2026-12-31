import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { referencePrice } from "./advice";
import { distance, money, type Data, type Place } from "./finance";
import { currentRents } from "./rents";
import { optionsFor, spaceFor } from "./space";
import { withCoverage } from "./territory";

const raw: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
const current = currentRents(raw, 0);
const covered = withCoverage(current, true);
const at = (id: string) => current.towns.find((p) => p.id === id)!;

describe("Superficie equivalente al presupuesto", () => {
  it("distingue una renta mensual sin superficie de un presupuesto insuficiente", () => {
    const campins = at("08039");
    expect(campins.rent).toBe(803.33);
    expect(spaceFor(campins, 900)).toBeNull();
    expect(spaceFor(campins, 0)).toBeNull();
    const madrid = at("28079");
    for (const cap of [-1, 0, 22.29, NaN, Infinity])
      expect(spaceFor(madrid, cap)).toBe(0);
    expect(spaceFor({ ...madrid, rent: null }, 22.3)).toBe(1);
    expect(spaceFor(madrid, 4460)).toBe(200);
  });

  it("usa el coste proyectado con precisión completa aunque el mapa muestre 4,05 €/m²", () => {
    const gador = at("04047");
    expect(spaceFor(gador, 283.5)).toBe(69);
    expect(spaceFor(gador, 283.66)).toBe(70);
  });

  it("invierte el precio del mapa al céntimo en los 8.132 municipios con cobertura", () => {
    expect(covered.towns).toHaveLength(8132);
    const mismatches = covered.towns.filter((town) => {
      const cost = referencePrice(town, 73)!;
      return (
        spaceFor(town, cost) !== 73 || spaceFor(town, money(cost - 0.01)) !== 72
      );
    });
    expect(mismatches.map((p) => p.id)).toEqual([]);
  });
});

describe("Municipios alternativos para la misma superficie", () => {
  const anchor = at("28079");
  function town(id: string, offset: number, pop = 1): Place {
    return { ...anchor, id, y: anchor.y + offset, pop };
  }

  it("ordena por distancia, admite otra provincia y filtra a 50 km antes de redondear", () => {
    const inside = town("28001", 44);
    const outside = town("28002", 44.1);
    const across = town("45001", 2);
    const excluded = town("28003", 1);
    const towns = [outside, inside, { ...anchor }, excluded, across];
    expect(optionsFor(towns, anchor, 892, 40, [excluded.id])).toEqual(
      [across, inside].map((place) => ({
        place,
        km: distance(anchor, place),
        cost: 892,
      })),
    );
    expect(optionsFor(towns, anchor, 891.99, 40, [])).toEqual([]);
    expect(optionsFor(towns, anchor, 2000, 0, [])).toEqual([]);
    expect(optionsFor(towns, anchor, 0, 40, [])).toEqual([]);
    expect(optionsFor(towns, anchor, NaN, 40, [])).toEqual([]);
  });

  it("elige los tres más cercanos y descarta rentas sin base municipal por m²", () => {
    const near = [town("28001", 1), town("28002", 2), town("28003", 3)];
    const towns: Place[] = [
      { ...town("28004", 0), unitRent: undefined },
      { ...town("28005", 0), unitRent: { kind: "province", value: 10 } },
      town("28006", 4, 100000),
      ...near.slice().reverse(),
    ];
    expect(optionsFor(towns, anchor, 2000, 40, []).map((p) => p.place)).toEqual(
      near,
    );
  });

  it("en una provincia selecciona por población y admite proyecciones municipales", () => {
    const province = current.provinces.find((p) => p.id === "04")!;
    const gador = at("04047");
    const big = town("04002", 120, 100000);
    const small = town("04003", 0, 1);
    const towns = [small, anchor, gador, big, town("04004", 0, 150000)];
    expect(optionsFor(towns, province, 1561, 70, ["04004"])).toEqual([
      { place: big, km: 0, cost: 1561 },
      { place: gador, km: 0, cost: 283.66 },
      { place: small, km: 0, cost: 1561 },
    ]);
  });
});
