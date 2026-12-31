import { cents, finance, money, median, type Place } from "./finance";

export type Household = {
  first: number;
  second: number;
  benefits: number;
  rent: number;
  costs: number;
  saving: number;
  limit: number;
};

export function overview(h: Household) {
  const earnings = money(h.first + h.second + h.benefits);
  const budget = finance(earnings, h.costs, h.saving, h.limit);
  return {
    budget,
    earnings,
    balance: budget.balance(h.rent),
    essential: money(h.rent + h.costs),
  };
}

// Distribute each cent exactly once. Shared benefits are applied before salaries.
export function split(h: Household, proportion: number) {
  const charge =
    cents(h.rent) + cents(h.costs) + cents(h.saving) - cents(h.benefits);
  const first = Math.round(charge * proportion);
  const second = charge - first;
  return [first, second].map((amount, i) => ({
    amount: amount / 100,
    remaining: (cents(i === 0 ? h.first : h.second) - amount) / 100,
  }));
}
export function fairShare(h: Household) {
  const total = cents(h.first) + cents(h.second);
  return total ? cents(h.first) / total : 0.5;
}
export function forecastYears(
  h: Household,
  rise: number,
  raise: number,
  inflation: number,
) {
  let rent = h.rent,
    wages = money(h.first + h.second),
    costs = h.costs,
    extra = 0;
  return Array.from({ length: 6 }, (_, year) => {
    if (year) {
      rent = money(rent * (1 + rise / 100));
      wages = money(wages * (1 + raise / 100));
      costs = money(costs * (1 + inflation / 100));
      extra += 12 * (cents(rent) - cents(h.rent));
    }
    const b = finance(money(wages + h.benefits), costs, h.saving, h.limit);
    return {
      year,
      rent,
      effort: b.effort(rent),
      balance: b.balance(rent),
      extra: extra / 100,
      within: b.level(rent) === 0,
    };
  });
}
export function protection(
  h: Household,
  reserve: number,
  benefit: number,
  duration: number,
) {
  // Replacement income is incremental, paid for a limited number of full months.
  const gap =
    cents(h.rent) + cents(h.costs) - cents(h.second) - cents(h.benefits);
  if (gap <= 0) return { gap: 0, months: null, need: 0 };
  const covered = Math.min(gap, cents(benefit));
  const during = gap - covered;
  const full =
    during === 0
      ? duration
      : Math.min(duration, Math.floor(cents(reserve) / during));
  const remaining = cents(reserve) - full * during;
  const months = full + (full === duration ? Math.floor(remaining / gap) : 0);
  return {
    gap: gap / 100,
    months,
    need:
      Math.max(0, 6 * gap - Math.min(6, duration) * covered - cents(reserve)) /
      100,
  };
}
export function savingsPlan(
  h: Household,
  reserve: number,
  monthly: number,
  setup: number,
  months: number,
  age: number,
  targetAge: number,
) {
  const goal =
    2 * cents(h.rent) +
    cents(setup) +
    months * (cents(h.rent) + cents(h.costs));
  const gap = Math.max(0, goal - cents(reserve)),
    time = (targetAge - age) * 12;
  const wait = !gap
    ? 0
    : cents(monthly) > 0
      ? Math.ceil(gap / cents(monthly))
      : null;
  return {
    goal: goal / 100,
    gap: gap / 100,
    wait,
    perMonth: time > 0 ? Math.ceil(gap / time) / 100 : null,
  };
}

export type Purchase = {
  price: number;
  down: number;
  fees: number;
  interest: number;
  term: number;
  upkeep: number;
  rise: number;
  appreciation: number;
};
export function purchase(h: Household, p: Purchase, years: number) {
  const deposit = money((p.price * p.down) / 100),
    fees = money((p.price * p.fees) / 100);
  const capital = money(p.price - deposit);
  const rate = p.interest / 1200;
  const payment =
    rate === 0
      ? capital / (12 * p.term)
      : (capital * rate) / -Math.expm1(-12 * p.term * Math.log1p(rate));
  const history: {
    year: number;
    renting: number;
    cost: number;
    value: number;
    debt: number;
  }[] = [];
  let debt = capital,
    interest = 0,
    rent = h.rent,
    lease = 0;
  for (let month = 1; month <= years * 12; month++) {
    if (month <= p.term * 12) {
      const due = debt * rate;
      interest += due;
      debt = month === p.term * 12 ? 0 : Math.max(0, debt + due - payment);
    }
    if (month > 1 && month % 12 === 1) rent = money(rent * (1 + p.rise / 100));
    lease += cents(rent);
    if (month % 12 === 0) {
      const year = month / 12;
      const value = money(p.price * (1 + p.appreciation / 100) ** year);
      const cost = money(interest + fees + month * p.upkeep + p.price - value);
      history.push({
        year,
        value,
        cost,
        renting: lease / 100,
        debt: money(debt),
      });
    }
  }
  const { cost, value } = history[history.length - 1];
  return {
    history,
    firstCheaper: history.find((y) => y.cost < y.renting)?.year ?? null,
    entry: money(deposit + fees),
    payment: money(payment),
    interest: money(interest),
    debt: money(debt),
    value,
    equity: money(value - debt),
    cost,
    renting: lease / 100,
    difference: money(lease / 100 - cost),
  };
}

export function career(
  balance: number,
  relocation: number,
  days: number,
  minutes: number,
) {
  return {
    annual: money(12 * balance - relocation),
    hours: money((12 * days * minutes) / 60),
  };
}

export type Sample = "offer" | "deposit" | "local" | "estimate";
export function survey(
  towns: Place[],
  province: string,
  source: Sample,
  cap: number,
  minPop: number,
) {
  const scope = towns.filter(
    (t) => (!province || t.id.startsWith(province)) && t.pop >= minPop,
  );
  const rows = scope.filter(
    (t) =>
      !t.proxy &&
      t.rent !== null &&
      (t.reference?.kind === source ||
        (source === "local" &&
          ["offer", "deposit"].includes(t.reference?.kind ?? "")) ||
        (source === "estimate" && t.reference?.kind === "projection")),
  ) as (Place & { rent: number })[];
  rows.sort((a, b) => a.rent - b.rent || b.pop - a.pop);
  const affordable = rows.filter((t) => t.rent <= cap);
  return {
    scope: scope.length,
    rows,
    affordable,
    mid: median(rows.map((t) => t.rent)),
    share: rows.length
      ? Math.round((1000 * affordable.length) / rows.length) / 10
      : null,
  };
}
export const sampleNames = {
  offer: "Oferta local · diciembre 2025",
  deposit: "Fianzas de Cataluña · 2025",
  local: "Oferta y fianzas · 2025",
  estimate: "Estimaciones · base 2024",
};
