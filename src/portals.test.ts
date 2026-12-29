import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Data } from "./finance";
import { housingLinks, type Operation } from "./portals";

const { towns, provinces }: Data = JSON.parse(
  readFileSync("public/map.json", "utf8"),
);
const destinations = (
  id: string,
  operation: Operation = "compra",
  provincial = false,
) => {
  const place = [...provinces, ...towns].find((p) => p.id === id)!;
  return housingLinks(place, operation, provincial).map((site) => site.href);
};

describe("Buscadores de vivienda", () => {
  it("distingue la ciudad de Barcelona de la provincia en los cinco portales", () => {
    expect(destinations("08019")).toEqual([
      "https://www.idealista.com/venta-viviendas/barcelona-barcelona/",
      "https://www.fotocasa.es/es/comprar/viviendas/barcelona-capital/todas-las-zonas/l",
      "https://www.pisos.com/venta/pisos-barcelona_capital/",
      "https://www.habitaclia.com/comprar/viviendas/barcelona-provincia/barcelona-capital/s",
      "https://www.yaencontre.com/venta/pisos/barcelona",
    ]);
    expect(destinations("08")).toEqual([
      "https://www.idealista.com/venta-viviendas/barcelona-provincia/",
      "https://www.fotocasa.es/es/comprar/viviendas/barcelona-provincia/todas-las-zonas/l",
      "https://www.pisos.com/venta/pisos-barcelona/",
      "https://www.habitaclia.com/comprar/viviendas/barcelona-provincia/s",
      "https://www.yaencontre.com/venta/pisos/barcelona-provincia",
    ]);
    expect(destinations("08019", "compra", true)).toEqual(destinations("08"));
  });

  it("conserva artículos y grafías propias de cada portal", () => {
    expect(destinations("08101", "alquiler")).toEqual([
      "https://www.idealista.com/alquiler-viviendas/hospitalet-de-llobregat-barcelona/",
      "https://www.fotocasa.es/es/alquiler/viviendas/l-hospitalet-de-llobregat/todas-las-zonas/l",
      "https://www.pisos.com/alquiler/pisos-hospitalet_de_llobregat/",
      "https://www.habitaclia.com/alquiler/viviendas/barcelona-provincia/l-hospitalet-de-llobregat/s",
      "https://www.yaencontre.com/alquiler/pisos/hospitalet-de-llobregat-l",
    ]);
    expect(destinations("08073")[0]).toBe(
      "https://www.idealista.com/venta-viviendas/cornella-de-llobregat-barcelona/",
    );
    expect(destinations("35016").at(-1)).toBe(
      "https://www.yaencontre.com/venta/pisos/palmas-de-gran-canaria-las",
    );
    expect(destinations("51001")[0]).toBe(destinations("51")[0]);
  });

  it("evita confundir municipios homónimos", () => {
    const badajoz = destinations("06118");
    const salamanca = destinations("37279");
    expect(badajoz).toHaveLength(4);
    expect(badajoz[1]).toContain("sancti-spiritus-badajoz/");
    expect(salamanca[1]).toContain("sancti-spiritus-salamanca/");
    expect(salamanca.every((url) => !badajoz.includes(url))).toBe(true);
  });

  it("rechaza códigos de provincia desconocidos o mal formados", () => {
    for (const id of ["8019", "99", "08/19"])
      expect(housingLinks({ id, name: "Barcelona" }, "compra")).toEqual([]);
  });

  it("ofrece cuatro o cinco enlaces únicos por zona y operación sin parámetros personales", () => {
    const seen = new Set<string>();
    for (const operation of ["alquiler", "compra"] as const) {
      for (const place of [...provinces, ...towns]) {
        const links = housingLinks(place, operation);
        if (links.length < (place.id.length === 2 ? 5 : 4) || links.length > 5)
          throw Error(place.id);
        for (const { href } of links) {
          if (
            !/^https:\/\/www\.(idealista\.com|fotocasa\.es|pisos\.com|habitaclia\.com|yaencontre\.com)\/[a-z0-9_/-]+$/.test(
              href,
            )
          )
            throw Error(href);
          if (seen.has(href) && !["51001", "52001"].includes(place.id))
            throw Error(place.id + " " + href);
          seen.add(href);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(81000);
  });
});
