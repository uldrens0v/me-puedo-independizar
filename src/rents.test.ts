import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Data } from "./finance";
import { currentRents } from "./rents";
import { origin, withCoverage } from "./territory";
import { csv } from "./export";

const raw: Data = JSON.parse(readFileSync("public/map.json", "utf8"));
const current = currentRents(raw, 0);
const areas = new Map(
  [...current.provinces, ...current.towns].map((p) => [p.id, p]),
);
const at = (id: string) => areas.get(id)!;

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
