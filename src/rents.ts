import { cents, estimate, money, type Data, type Place } from "./finance";

export const standardArea = 70;
export type Ask = { unit: number; path: string; change?: number };
export type Reference =
  | { kind: "offer"; unit: number; area: number; path: string }
  | { kind: "deposit" }
  | { kind: "projection"; base: number; change: number; path: string }
  | { kind: "historical" };

function advertised(p: Place, size: number): Place {
  const { unit, path } = p.asking!;
  const area = size || standardArea;
  return {
    ...p,
    rent: money(area * unit),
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
  const towns = baseline.towns.map((t): Place => {
    if (t.asking) return advertised(t, size);
    if (!size && t.deposit25?.value) {
      return { ...t, rent: t.deposit25.value, reference: { kind: "deposit" } };
    }
    if (t.rent === null) return t;
    const province = index.get(t.id.slice(0, 2))?.asking;
    if (province?.change == null)
      return { ...t, reference: { kind: "historical" } };
    // Reported rates have one decimal place. Do the multiplication in integer cents.
    const multiplier = 1000 + Math.round(province.change * 10);
    return {
      ...t,
      rent: Math.round((cents(t.rent) * multiplier) / 1000) / 100,
      reference: {
        kind: "projection",
        base: t.rent,
        change: province.change,
        path: province.path,
      },
    };
  });
  return { ...baseline, towns, provinces };
}
