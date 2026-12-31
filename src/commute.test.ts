import { describe, expect, it } from "vitest";
import {
  monthlyTrip,
  compareTrips,
  emptyJourney,
  fare,
  whole,
  duration,
  rentBasis,
  savingChange,
  type Journey,
} from "./commute";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Commute } from "./Commute";
import type { Place } from "./finance";

const pass: Journey = { ...emptyJourney, pass: "30", minutes: "35" };
const daily: Journey = {
  basis: "daily",
  pass: "80",
  daily: "4,25",
  minutes: "65",
};

describe("Transporte de casa al trabajo", () => {
  it("distingue el último día de ahorro del día de empate", () => {
    const near = { rent: 900, trip: { ...pass, pass: "0" } };
    const far = { rent: 750, trip: { ...daily, daily: "6" } };
    expect(savingChange(near, far)).toEqual({ day: 25, saves: false });
    expect(savingChange(far, near)).toEqual({ day: 26, saves: true });
    expect(savingChange(near, { ...far, rent: 749.99 })).toEqual({
      day: 26,
      saves: false,
    });
    expect(savingChange(near, { ...far, rent: 714 })).toEqual({
      day: 31,
      saves: false,
    });
    expect(savingChange(near, { ...far, rent: 713.99 })).toBeNull();
    expect(savingChange(near, { ...far, trip: pass })).toBeNull();
    expect(savingChange(near, { ...far, rent: null })).toBeNull();
    expect(
      savingChange(near, { ...far, trip: { ...daily, daily: "" } }),
    ).toBeNull();
  });
  it("suma el abono una vez y el billete de ida y vuelta por cada día presencial", () => {
    const near = monthlyTrip(800, 20, pass)!;
    const far = monthlyTrip(635, 20, daily)!;
    expect(near).toEqual({ transport: 30, total: 830, minutes: 700 });
    expect(far).toEqual({ transport: 85, total: 720, minutes: 1300 });
    expect(compareTrips(near, far)).toEqual({
      saved: 110,
      extra: 600,
      perHour: 11,
    });
    expect(compareTrips(far, near)).toEqual({
      saved: -110,
      extra: -600,
      perHour: null,
    });
  });
  it("conserva los céntimos y no redondea las horas antes de comparar", () => {
    const a = monthlyTrip(620.11, 3, { ...daily, daily: "0", minutes: "10" })!;
    const b = monthlyTrip(619, 3, { ...daily, daily: "0.33", minutes: "17" })!;
    expect(b.total).toBe(619.99);
    expect(compareTrips(a, b)).toEqual({
      saved: 0.12,
      extra: 21,
      perHour: 0.34,
    });
    expect(duration(a.minutes)).toBe("30 min");
    expect(duration(1300)).toBe("21 h 40 min");
    expect(duration(60)).toBe("1 h");
    expect(duration(0)).toBe("0 min");
  });
  it("el teletrabajo anula los viajes sin descontar un abono contratado", () => {
    const a = monthlyTrip(800, 0, pass)!;
    const b = monthlyTrip(800, 0, { ...emptyJourney, basis: "daily" })!;
    expect(a).toEqual({ transport: 30, total: 830, minutes: 0 });
    expect(b).toEqual({ transport: 0, total: 800, minutes: 0 });
    expect(compareTrips(a, b)).toEqual({ saved: 30, extra: 0, perHour: null });
  });
  it("no presenta ahorro por hora si el viaje se acorta o el total empata o sube", () => {
    const a = monthlyTrip(800, 10, pass)!;
    const b = monthlyTrip(787.5, 10, daily)!;
    expect(compareTrips(a, b)).toEqual({ saved: 0, extra: 300, perHour: null });
    expect(
      compareTrips(a, monthlyTrip(700, 10, { ...pass, minutes: "0" })!).perHour,
    ).toBeNull();
    expect(compareTrips(a, monthlyTrip(900, 10, daily)!).perHour).toBeNull();
  });
  it("distingue datos sin completar de coste o minutos nulos", () => {
    expect(monthlyTrip(null, 5, pass)).toBeNull();
    expect(monthlyTrip(810, 8, emptyJourney)).toBeNull();
    expect(monthlyTrip(810, 8, { ...pass, minutes: "" })).toBeNull();
    expect(monthlyTrip(810, 8, { ...pass, pass: "" })).toBeNull();
    expect(monthlyTrip(810, 8, { ...pass, pass: "0", minutes: "0" })).toEqual({
      transport: 0,
      total: 810,
      minutes: 0,
    });
    for (const days of [null, -1, 32, 2.5, NaN])
      expect(monthlyTrip(810, days, pass)).toBeNull();
    for (const price of ["", "-1", "3,015", "1.200", "12e4", "1000000"])
      expect(fare(price)).toBeNull();
    expect(whole("31", 31)).toBe(31);
    expect(whole("1441", 1440)).toBeNull();
    expect(whole("5.1", 1440)).toBeNull();
  });
});

describe("Base de la renta mensual", () => {
  const town: Place = {
    id: "28079",
    name: "Madrid",
    province: "Madrid",
    d: "",
    x: 0,
    y: 0,
    pop: 1,
    rent: 1561,
    reference: { kind: "offer", area: 70, unit: 22.3, path: "" },
  };
  it("se abre con dos zonas aunque falte un precio y distingue una provincia homónima", () => {
    const noRent = {
      ...town,
      id: "09059",
      name: "Burgos",
      province: "Burgos",
      rent: null,
    };
    const province = { ...town, id: "28", rent: 1421 };
    const view = (places: Place[]) =>
      renderToStaticMarkup(createElement(Commute, { places, size: 0 }));
    expect(view([town])).toBe("");
    expect(view([town, noRent])).toContain("Alquiler al mes (€)");
    const html = view([town, province, noRent]);
    expect(html).toContain('<details class="commute">');
    expect(html).toContain("Madrid · Municipio");
    expect(html).toContain("Madrid · Provincia");
    expect(html).toContain("bases distintas");
    expect(html).toContain("Sin referencia. Introduce el alquiler.");
    expect(html).not.toContain("<article");
  });
  it("indica el área aplicada y los precios provinciales", () => {
    expect(rentBasis(town, 0)).toBe("Oferta local · dic. 2025 · 70 m²");
    expect(rentBasis({ ...town, proxy: true }, 0)).toContain(
      "Oferta provincial",
    );
    expect(rentBasis({ ...town, id: "28" }, 0)).toContain("Oferta provincial");
    expect(
      rentBasis(
        { ...town, proxy: true, reference: { kind: "historical" } },
        45,
      ),
    ).toMatch(/provincial.*2024.*45 m²/);
  });
  it("respeta el origen del importe aunque el precio por metro sea provincial", () => {
    const deposit: Place = {
      ...town,
      reference: { kind: "deposit" },
      unitRent: { kind: "province", value: 15 },
    };
    expect(rentBasis(deposit, 0)).toBe(
      "Media INCASÒL · 2025 · Sin superficie fija",
    );
    expect(rentBasis({ ...town, rent: null }, 0)).toBe("Sin precio");
  });
});
