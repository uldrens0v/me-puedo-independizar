import type { Ask, Reference, UnitRent } from "./rents";
export type Place = {
  asking?: Ask;
  reference?: Reference;
  unitRent?: UnitRent;
  deposit25?: { value: number | null; count: number; band: string };
  id: string;
  name: string;
  province: string;
  rent: number | null;
  pop: number;
  d: string;
  x: number;
  y: number;
  m2?: number | null;
  contracts?: number | null;
  deposit?: { value: number | null; count: number; band: string };
  incasol?: boolean;
  alias?: string;
  proxy?: boolean;
  bounds?: [number, number, number, number];
};
export type Data = { towns: Place[]; provinces: Place[]; land: string[] };
export type Plan = {
  salary: number;
  other: number;
  pair: boolean;
  familyCosts?: number;
  benefits?: number;
  expenses: number;
  save: number;
  limit: number;
};
export const initial: Plan = {
  salary: 1350,
  other: 0,
  benefits: 0,
  pair: false,
  expenses: 450,
  save: 150,
  limit: 30,
};
export const sum = (p: Plan) =>
  money(p.salary + (p.pair ? p.other : 0) + (p.benefits ?? 0));
export const cents = (n: number) => Math.round(n * 100);
export const money = (n: number) => cents(n) / 100;
export const fmt = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
export const euro = (n: number) => fmt(money(n)) + " €";
export const labels = [
  "Asequible",
  "Ajustado",
  "Elevado",
  "Fuera de presupuesto",
  "Sin datos",
];
export const colors = ["#72ceb0", "#f5d477", "#ffa16a", "#f47169", "#cbd3dd"];
export function finance(
  income: number,
  expenses: number,
  saving: number,
  limit: number,
) {
  const total = cents(income),
    fixed = cents(expenses) + cents(saving);
  const cash = total - fixed,
    cap = Math.floor((total * limit) / 100);
  const max = Math.max(0, Math.min(cap, cash)) / 100;
  function level(r: number | null) {
    if (r === null) return 4;
    const c = cents(r);
    if (!total || c > cash) return 3;
    if (100 * c <= total * limit) return 0;
    if (100 * c <= total * (limit + 5)) return 1;
    return 100 * c <= total * (limit + 10) ? 2 : 3;
  }
  return {
    max,
    level,
    income: total / 100,
    limit,
    available: cash / 100,
    balance: (r: number) => (cash - cents(r)) / 100,
    needed: (r: number) =>
      Math.ceil(Math.max(cents(r) / limit, (cents(r) + fixed) / 100)),
    effort: (r: number) =>
      total
        ? ((100 * cents(r)) / total).toFixed(1).replace(".", ",") + " %"
        : "—",
  };
}
export type Budget = ReturnType<typeof finance>;
export const calculate = (p: Plan) =>
  finance(sum(p), money(p.expenses + (p.familyCosts ?? 0)), p.save, p.limit);
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function median(values: number[]) {
  if (!values.length) return null;
  const v = values.map(cents).sort((a, b) => a - b),
    mid = Math.floor(v.length / 2);
  return Math.round((v[mid] + v[Math.ceil(v.length / 2) - 1]) / 2) / 100;
}
export function estimate(data: Data, size: number) {
  const towns = size
    ? data.towns.map((t) => ({
        ...t,
        incasol: false,
        rent: t.m2 ? money(t.m2 * size) : null,
      }))
    : data.towns;
  const groups: Record<string, number[]> = {};
  for (const t of towns)
    if (t.rent !== null && !t.incasol)
      (groups[t.id.slice(0, 2)] ??= []).push(t.rent);
  const provinces = data.provinces.map((p) => ({
    ...p,
    rent: median(groups[p.id] || []),
  }));
  return { ...data, towns, provinces };
}
// Reverse the two display transforms before computing great-circle distance.
function coordinates({ id, x, y }: Place) {
  const island = ["35", "38"].includes(id.slice(0, 2));
  return island
    ? [29.6 - (y - 685) / 42, (x + 55) / 34 - 18.4]
    : [44 - y / 98, x / 75 - 9.5];
}
export function distance(a: Place, b: Place) {
  const [lat, lng] = coordinates(a),
    [toLat, toLng] = coordinates(b),
    rad = Math.PI / 180;
  const h =
    Math.sin(((lat - toLat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(toLat * rad) *
      Math.sin(((lng - toLng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function nearby(p: Place, towns: Place[], max: number) {
  return towns
    .filter((t) => t !== p && t.rent !== null && t.rent <= max)
    .map((t) => ({ t, km: distance(p, t) }))
    .filter((item) => item.km <= 100)
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
}
export function searchIndex(towns: Place[]) {
  const index = towns
    .map((t) => ({ t, key: norm(t.name) }))
    .sort((a, b) => b.t.pop - a.t.pop);
  return (term: string) => {
    const q = norm(term);
    if (!q) return [];
    return index
      .filter(({ key, t }) => key.includes(q) || t.id.startsWith(q))
      .sort(
        (a, b) =>
          Number(b.key === q) - Number(a.key === q) ||
          Number(b.key.startsWith(q)) - Number(a.key.startsWith(q)),
      )
      .slice(0, 8)
      .map((v) => v.t);
  };
}
export function validData(data: Data) {
  return (
    Array.isArray(data?.land) &&
    data.land.every((d) => typeof d === "string") &&
    [data.towns, data.provinces].every(
      (list) =>
        Array.isArray(list) &&
        list.length &&
        new Set(list.map((t) => t.id)).size === list.length &&
        list.every(
          (t) =>
            typeof t.name === "string" &&
            typeof t.d === "string" &&
            Number.isFinite(t.x + t.y) &&
            (t.rent === null || (Number.isFinite(t.rent) && t.rent > 0)),
        ),
    )
  );
}

export type Job = {
  setup?: number;
  days?: number;
  minutes?: number;
  id: string;
  pay: number;
  travel: number;
  extra: number;
  custom: number | null;
};
export function netAfterCosts(job: Job, reference: number | null) {
  const rent = job.custom ?? reference;
  if (rent === null || job.pay <= 0) return null;
  return (
    (cents(job.pay) - cents(rent) - cents(job.travel) - cents(job.extra)) / 100
  );
}

// Compare like-for-like SERPAVI observations, without a budget or population filter.
export function localSample(p: Place, towns: Place[]) {
  const rows = towns
    .filter(
      (t) =>
        t.id !== p.id &&
        t.id.startsWith(p.id.slice(0, 2)) &&
        !t.proxy &&
        !t.incasol &&
        (!t.reference ||
          t.reference.kind === "projection" ||
          t.reference.kind === "historical") &&
        t.rent !== null,
    )
    .map((t) => ({ t, km: distance(p, t) }))
    .filter(({ km }) => km <= 30)
    .sort((a, b) => a.km - b.km)
    .slice(0, 5);
  return {
    rows,
    value: rows.length >= 3 ? median(rows.map(({ t }) => t.rent!)) : null,
  };
}
