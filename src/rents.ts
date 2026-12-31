import { cents, estimate, money, type Data, type Place } from "./finance";

export const standardArea = 70;
export type Ask = { unit: number; path: string; change?: number };
export type UnitRent =
  | { kind: "offer" | "historical" | "province"; value: number }
  | { kind: "projection"; value: number; change: number };
const unitNumber = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const unitPrice = (value: number) => unitNumber.format(value) + " €/m²";

export function unitBand(p: Place) {
  if (!p.unitRent) return 4;
  const { value } = p.unitRent;
  return value < 7 ? 0 : value < 10 ? 1 : value < 15 ? 2 : 3;
}

export function unitText({ unitRent }: Place) {
  if (!unitRent) return "Sin dato por m²";
  const { kind, value } = unitRent;
  const price = unitPrice(value);
  if (kind === "projection") return "≈ " + price;
  if (kind === "province") return price + " prov.";
  if (kind === "historical") return price + " · 2024";
  return price;
}

export function unitSource({ id, unitRent }: Place) {
  switch (unitRent?.kind) {
    case "offer":
      return (
        (id.length === 5 ? "Oferta local" : "Oferta provincial") +
        " · dic. 2025"
      );
    case "projection":
      return "Estimación 2025 con base local de 2024";
    case "historical":
      return "SERPAVI · 2024";
    case "province":
      return "Referencia provincial · dic. 2025";
    default:
      return "Sin dato por m²";
  }
}
export type Reference =
  | { kind: "offer"; unit: number; area: number; path: string }
  | { kind: "deposit" }
  | { kind: "projection"; base: number; change: number; path: string }
  | { kind: "historical" };

const multiplier = (change: number) => 1000 + Math.round(change * 10);
// The monthly series applies the published change to the base in cents.
export function projectRent(base: number, change: number) {
  return Math.round((cents(base) * multiplier(change)) / 1000) / 100;
}

function localUnit(base: number, change?: number): UnitRent {
  if (change == null) return { kind: "historical", value: money(base) };
  return {
    kind: "projection",
    change,
    value: money((base * multiplier(change)) / 1000),
  };
}

function advertised(p: Place, size: number): Place {
  const { unit, path } = p.asking!;
  const area = size || standardArea;
  return {
    ...p,
    rent: money(area * unit),
    unitRent: { kind: "offer", value: unit },
    reference: { kind: "offer", unit, area, path },
  };
}

// Keep the 2024 series immutable so that repeated size changes never compound an increase.
export function currentRents(raw: Data, size: number): Data {
  const baseline = estimate(raw, size);
  const provinces = baseline.provinces.map((p): Place =>
    p.asking
      ? advertised(p, size)
      : { ...p, reference: { kind: "historical" } },
  );
  const index = new Map(provinces.map((p) => [p.id, p]));
  const towns = baseline.towns.map((town): Place => {
    if (town.asking) return advertised(town, size);
    const province = index.get(town.id.slice(0, 2))?.asking;
    // Contract totals have no floor area. Keep the two series independent
    // and only round the SERPAVI ratio after applying the annual change.
    const t: Place = town.m2
      ? { ...town, unitRent: localUnit(town.m2, province?.change) }
      : town;
    if (!size && t.deposit25?.value) {
      return { ...t, rent: t.deposit25.value, reference: { kind: "deposit" } };
    }
    if (t.rent === null) return t;
    if (province?.change == null)
      return { ...t, reference: { kind: "historical" } };
    return {
      ...t,
      rent: projectRent(t.rent, province.change),
      reference: {
        kind: "projection",
        base: t.rent,
        change: province.change,
        path: province.path,
      },
    };
  });
  // The autonomous cities cover the same territory as their sole municipality.
  for (const p of provinces) {
    if (!p.unitRent && (p.id === "51" || p.id === "52")) {
      const city = towns.find((t) => t.id === p.id + "001");
      p.unitRent = city?.unitRent;
      p.m2 = city?.m2;
    }
  }
  return { ...baseline, towns, provinces };
}
