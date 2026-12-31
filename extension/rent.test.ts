import { vi, it, expect, afterEach } from "vitest";
import { supported, readListing } from "./rent";
afterEach(() => vi.unstubAllGlobals());
function listing(heading: string, prices: string[]) {
  vi.stubGlobal("location", new URL("https://www.idealista.com/inmueble/123/"));
  vi.stubGlobal("document", {
    querySelector: () => ({ innerText: heading }),
    querySelectorAll: () =>
      prices.map((innerText) => ({
        innerText,
        getClientRects: () => [1],
        closest: () => null,
      })),
  });
  return readListing();
}
it("solo permite los portales previstos", () => {
  for (const domain of [
    "idealista.com",
    "fotocasa.es",
    "pisos.com",
    "habitaclia.com",
    "yaencontre.com",
  ])
    expect(supported("https://www." + domain)).toBe(true);
  for (const link of [
    "http://idealista.com",
    "https://idealista.com.falso.es/",
    "chrome://newtab",
    "about:blank",
    "https://other.invalid",
  ])
    expect(supported(link)).toBe(false);
});
it("reconoce importes mensuales en español y duplicados", () => {
  expect(
    listing("Piso en alquiler", ["1.275,50 €/mes", "1 275,50 € / mes"]),
  ).toBe(1275.5);
  expect(
    listing("Apartamento en Zaragoza", ["875 € al mes", "Comunidad 110 €/mes"]),
  ).toBe(875);
});
it("deja en blanco importes ambiguos, hipotecas, resultados y precios por día", () => {
  expect(
    listing("Apartamento en venta", ["289.000 €", "850 €/mes"]),
  ).toBeNull();
  expect(listing("Pisos en Zaragoza", ["875 €/mes"])).toBeNull();
  expect(
    listing("Apartamento", [
      "desde 700 €/mes",
      "80 €/día",
      "Cuota hipoteca 900 €/mes",
    ]),
  ).toBeNull();
  expect(listing("Apartamento", ["900 €/mes", "975 €/mes"])).toBeNull();
});
