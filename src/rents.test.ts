import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Data } from "./finance";
import { currentRents, unitBand, unitSource, unitText } from "./rents";
import { referencePrice } from "./advice";
import { origin, withCoverage } from "./territory";
import { csv } from "./export";

const raw: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
const current = currentRents(raw, 0);
const areas = new Map(
  [...current.provinces, ...current.towns].map((p) => [p.id, p]),
);
const at = (id: string) => areas.get(id)!;

describe("Alquiler por m² al mes", () => {
  it("etiqueta el alcance de cada dato y los límites de la leyenda", () => {
    expect(unitText(at("28079"))).toBe("22,30 €/m²");
    expect(unitText(at("28"))).toBe("20,30 €/m²");
    expect(unitText(at("04047"))).toBe("≈ 4,05 €/m²");
    expect(unitText(at("51"))).toBe("9,45 €/m² · 2024");
    expect(unitSource(at("08039"))).toBe("Sin dato por m²");
    const bands = [6.99, 7, 9.99, 10, 14.99, 15].map((value) =>
      unitBand({ ...at("28079"), unitRent: { kind: "offer", value } }),
    );
    expect(bands).toEqual([0, 1, 1, 2, 2, 3]);
    expect(unitBand(at("48916"))).toBe(4);
  });

  it("compara anuncios a igual superficie sin multiplicar una referencia redondeada", () => {
    const reference = withCoverage(current, true);
    for (const size of [35, 50, 90]) {
      const sized = withCoverage(currentRents(raw, size), true);
      expect(
        sized.towns.every(
          (t, i) => referencePrice(reference.towns[i], size) === t.rent,
        ),
      ).toBe(true);
    }
    expect(referencePrice(at("28079"), 40)).toBe(892);
  });

  it("distingue oferta municipal, proyección local y dato histórico", () => {
    const tally = (kind: string) =>
      current.towns.filter((t) => t.unitRent?.kind === kind).length;
    expect(tally("offer")).toBe(276);
    expect(tally("projection")).toBe(2278);
    expect(tally("historical")).toBe(1);
    expect(current.towns.filter((t) => !t.unitRent)).toHaveLength(5577);
    expect(at("28079").unitRent).toEqual({ kind: "offer", value: 22.3 });
    expect(at("51001").unitRent).toEqual({ kind: "historical", value: 9.45 });
    // En Gádor, redondear 3,75564… antes de aplicar el +7,9 % daría 4,06.
    expect(at("04047").unitRent).toEqual({
      kind: "projection",
      value: 4.05,
      change: 7.9,
    });
  });

  it("separa la renta de INCASÒL del precio por superficie", () => {
    expect(at("08001")).toMatchObject({
      rent: 792.52,
      reference: { kind: "deposit" },
      unitRent: { kind: "projection", value: 7.79 },
    });
    const local = withCoverage(current, false);
    const campins = local.towns.find((t) => t.id === "08039")!;
    expect(campins.rent).toBe(803.33);
    expect(campins.unitRent).toBeUndefined();
    const covered = withCoverage(current, true);
    expect(covered.towns.find((t) => t.id === campins.id)).toMatchObject({
      rent: 803.33,
      reference: { kind: "deposit" },
      unitRent: { kind: "province", value: 16.8 },
    });
    expect(campins.unitRent).toBeUndefined();
    expect(covered.towns.find((t) => t.id === "48916")?.unitRent).toEqual({
      kind: "province",
      value: 15.1,
    });
    expect(
      covered.towns.filter((t) => t.unitRent?.kind === "province"),
    ).toHaveLength(5577);
  });

  it("conserva el mismo precio y origen al cambiar los metros del piso", () => {
    const reference = withCoverage(current, true);
    const units = new Map(reference.towns.map((t) => [t.id, t.unitRent]));
    for (const size of [30, 70, 150]) {
      const sized = withCoverage(currentRents(raw, size), true);
      expect(
        sized.towns.every((t) => {
          const unit = units.get(t.id);
          return (
            unit &&
            unit.value > 0 &&
            t.unitRent?.kind === unit.kind &&
            t.unitRent.value === unit.value
          );
        }),
      ).toBe(true);
    }
  });
});

describe("Alquileres de 2025", () => {
  it("distingue anuncios, contratos, variación provincial y base histórica", () => {
    const tally = (kind: string) =>
      current.towns.filter((t) => t.reference?.kind === kind).length;
    expect(tally("offer")).toBe(276);
    expect(tally("deposit")).toBe(521);
    expect(tally("projection")).toBe(1863);
    expect(tally("historical")).toBe(1);
    expect(
      current.provinces.filter((t) => t.reference?.kind === "offer"),
    ).toHaveLength(51);
    expect(at("51001")).toMatchObject({
      rent: 675,
      reference: { kind: "historical" },
    });
    expect(origin(at("51"))).toContain("2024");
  });

  it("usa oferta de diciembre por superficie y separa ciudad y provincia", () => {
    expect(at("28079")).toMatchObject({
      rent: 1561,
      reference: { unit: 22.3, area: 70 },
    });
    expect(at("28").rent).toBe(1421);
    expect(at("50297").rent).toBe(812);
    expect(at("08019")).toMatchObject({
      rent: 1407,
      deposit25: { value: 1134.61, count: 30789 },
    });
    expect(
      currentRents(raw, 50).towns.find((t) => t.id === "08019")?.rent,
    ).toBe(1005);
    expect(raw.towns.find((t) => t.id === "08019")?.rent).toBe(900);
  });

  it("prioriza fianzas anuales sin atribuirles un tamaño ni inventar la media de un tramo", () => {
    expect(at("08001")).toMatchObject({
      rent: 792.52,
      reference: { kind: "deposit" },
    });
    expect(
      currentRents(raw, 70).towns.find((t) => t.id === "08001")?.reference
        ?.kind,
    ).toBe("projection");
    expect(at("08063")).toMatchObject({
      rent: 756.46,
      deposit25: { value: null },
      reference: { kind: "projection", base: 763.33, change: -0.9 },
    });
    expect(at("08079").rent).toBe(396.4);
    expect(at("08079").reference).toEqual(
      currentRents(raw, 0).towns.find((t) => t.id === "08079")?.reference,
    );
  });

  it("diferencia la referencia de la provincia de un dato municipal", () => {
    const proxy = withCoverage(current, true).towns.find(
      (t) => t.id === "48916",
    )!;
    expect(proxy.rent).toBe(at("48").rent);
    expect(proxy.proxy).toBe(true);
    expect(origin(proxy)).toContain("provincial");
    expect(at("48916").rent).toBeNull();
    const text = csv([proxy, at("08019"), at("08063")], 0);
    expect(text).toContain("20,10;70;1134,61");
    expect(text).toContain("763,33;-0,90;756,46");
  });

  it("mantiene la cobertura y las fuentes de todos los municipios para las 25 superficies", () => {
    for (let size = 30; size <= 150; size += 5) {
      const sized = currentRents(raw, size);
      expect(sized.towns.filter((t) => t.rent !== null)).toHaveLength(2555);
      const all = withCoverage(sized, true);
      expect(
        all.towns.every(
          (t) =>
            t.reference &&
            t.rent &&
            t.rent > 0 &&
            t.reference.kind !== "deposit",
        ),
      ).toBe(true);
      expect(
        all.towns.every(
          (t) => t.reference?.kind !== "offer" || t.reference.area === size,
        ),
      ).toBe(true);
    }
  });
});
