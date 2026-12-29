import { cents, finance, money, sum, type Plan } from "./finance";

export const categories = [
  "Alimentación",
  "Luz, agua y gas",
  "Internet y móvil",
  "Transporte",
  "Salud",
  "Cuotas y deudas",
  "Ocio",
  "Otros gastos",
] as const;
export type Spending = { monthly: number[]; annual: number };
export function spendingTotal(s: Spending) {
  const regular = s.monthly.reduce((total, x) => total + cents(x), 0);
  // Round the provision up to cover all annual bills, even for uneven cents.
  return (regular + Math.ceil(cents(s.annual) / 12)) / 100;
}
export function blankSpending(): Spending {
  return { monthly: categories.map(() => 0), annual: 0 };
}
export type Home = {
  code: string;
  price: number | null;
  parts: number;
  extra: number;
  deposit: number;
  setup: number;
  url?: string;
  sqm?: number;
  rooms?: number;
  furnished?: boolean;
  community?: number;
  guarantee?: number;
};
export const emptyHome: Home = {
  code: "",
  price: null,
  parts: 1,
  extra: 0,
  deposit: 1,
  setup: 0,
};
export type Fund = {
  saved: number;
  monthly: number | null;
  months: number;
};
export const defaultFund: Fund = { saved: 0, monthly: null, months: 3 };
export type Shock = "rent" | "income" | "other" | "bills" | "unemployed";
export function simulate(p: Plan, h: Home, rent: number | null, shock?: Shock) {
  const full = h.price ?? rent;
  if (full === null || full <= 0) return null;
  // Reserve the odd cent for our share. The household may include two incomes.
  const share = Math.ceil(cents(full) / h.parts);
  const ownRent =
    (shock === "rent" ? Math.round((share * 110) / 100) : share) / 100;
  const income = money(
    shock === "income"
      ? sum(p) * 0.9
      : shock === "other"
        ? sum({ ...p, pair: false })
        : shock === "unemployed"
          ? sum({ ...p, salary: 0 })
          : sum(p),
  );
  const costs = money(
    p.expenses +
      (p.familyCosts ?? 0) +
      h.extra +
      (h.community ?? 0) +
      (shock === "bills" ? 100 : 0),
  );
  const b = finance(income, costs, p.save, p.limit);
  return {
    ownRent,
    income,
    costs,
    limit: b.max,
    effort: b.effort(ownRent),
    gap: money(Math.max(0, ownRent - b.max)),
    balance: b.balance(ownRent),
    beforeSaving: money(b.balance(ownRent) + p.save),
    needed: b.needed(ownRent),
    within: b.level(ownRent) === 0,
  };
}
export function forecast(p: Plan, h: Home, rent: number | null, fund: Fund) {
  const m = simulate(p, h, rent);
  if (!m) return null;
  const deposit = cents(m.ownRent) * (h.deposit + (h.guarantee ?? 0));
  const entry = cents(m.ownRent) + deposit + cents(h.setup);
  const reserve = (cents(m.ownRent) + cents(m.costs)) * fund.months;
  const target = entry + reserve;
  const deficit = Math.max(0, target - cents(fund.saved));
  const monthly = cents(fund.monthly ?? p.save);
  const wait = !deficit ? 0 : monthly ? Math.ceil(deficit / monthly) : null;
  const year = 12 * (cents(m.ownRent) + cents(m.costs)) + cents(h.setup);
  return {
    ...m,
    entry: entry / 100,
    deposit: deposit / 100,
    reserve: reserve / 100,
    target: target / 100,
    deficit: deficit / 100,
    wait,
    year: year / 100,
    progress: Math.min(1, cents(fund.saved) / target),
  };
}
export type Forecast = NonNullable<ReturnType<typeof forecast>>;
export function when(wait: number | null, now = new Date()) {
  if (wait === null) return "Sin fecha";
  if (!wait) return "Ya cubierto";
  if (wait > 1200) return "Más de 100 años";
  return new Date(
    now.getFullYear(),
    now.getMonth() + wait,
    1,
  ).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
}
export function verdict(m: NonNullable<ReturnType<typeof simulate>>) {
  return m.beforeSaving < 0
    ? "Los ingresos no cubren los gastos"
    : m.balance < 0
      ? "No alcanzas el ahorro previsto"
      : !m.within
        ? "Superas tu límite de alquiler"
        : "Dentro de tu presupuesto";
}
export function amountByDeadline(deficit: number, months: number) {
  return Math.ceil(cents(deficit) / months) / 100;
}
