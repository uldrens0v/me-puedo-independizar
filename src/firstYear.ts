import { cents } from "./finance";
import type { Forecast } from "./moving";
export type EventLine = { month: number; amount: number; income: boolean };
// All months start with the regular budget. Rent for month 1 is paid at signing.
export function firstYear(m: Forecast, saved: number, events: EventLine[]) {
  const signing = cents(saved) - cents(m.entry);
  let cash = signing;
  const rows = Array.from({ length: 12 }, (_, i) => {
    const exceptional = events
      .filter((e) => e.month === i + 1)
      .reduce((sum, e) => sum + (e.income ? 1 : -1) * cents(e.amount), 0);
    const flow =
      cents(m.balance) + (i === 0 ? cents(m.ownRent) : 0) + exceptional;
    cash += flow;
    return {
      month: i + 1,
      extra: exceptional / 100,
      flow: flow / 100,
      cash: cash / 100,
    };
  });
  const low = Math.min(signing, ...rows.map((r) => cents(r.cash)));
  const firstNegative =
    signing < 0 ? 0 : (rows.find((r) => r.cash < 0)?.month ?? null);
  return {
    rows,
    signing: signing / 100,
    firstNegative,
    need: Math.max(0, -low) / 100,
    final: cash / 100,
  };
}
