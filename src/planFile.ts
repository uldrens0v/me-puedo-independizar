import { listingLink } from "./advice";
import { money, type Plan } from "./finance";
import {
  categories,
  spendingTotal,
  type Spending,
  type Home,
  type Fund,
} from "./moving";
export type MoveState = { home: Home; fund: Fund; list: Home[] };
export type SnapshotData = {
  plan: Plan;
  spending: Spending | null;
  move: MoveState;
  size: number;
  allAreas: boolean;
};

// Only amounts and location codes belong in the file. Do not copy the payroll profile.
export function encodePlan({
  plan,
  move,
  spending,
  size,
  allAreas,
}: SnapshotData) {
  const { salary, pair, other, expenses, save, limit, familyCosts = 0 } = plan;
  return JSON.stringify(
    {
      format: "mpi-1",
      plan: {
        salary,
        pair,
        other: pair ? other : 0,
        expenses,
        save,
        limit,
        familyCosts,
        benefits: plan.benefits ?? 0,
      },
      move,
      spending,
      size,
      allAreas,
    },
    null,
    2,
  );
}
function requireValid(value: unknown): asserts value {
  if (!value) throw new Error("Formato de plan incorrecto");
}
function amount(value: unknown) {
  requireValid(
    typeof value === "number" &&
      value >= 0 &&
      value <= 999999 &&
      money(value) === value,
  );
  return value;
}
function integer(v: unknown, min: number, max: number) {
  const n = amount(v);
  requireValid(Number.isInteger(n) && n >= min && n <= max);
  return n;
}
function record(v: unknown): Record<string, unknown> {
  requireValid(v && typeof v === "object" && !Array.isArray(v));
  return v as Record<string, unknown>;
}
export function decodePlan(
  text: string,
  places: Record<string, unknown>,
): SnapshotData {
  requireValid(text.length < 32768);
  const x = record(JSON.parse(text));
  requireValid(x.format === "mpi-1" && typeof x.allAreas === "boolean");
  const size = integer(x.size, 0, 150);
  requireValid(size === 0 || (size >= 30 && size % 5 === 0));
  const p = record(x.plan);
  requireValid(typeof p.pair === "boolean");
  const plan: Plan = {
    salary: amount(p.salary),
    pair: p.pair,
    other: amount(p.other),
    expenses: amount(p.expenses),
    save: amount(p.save),
    limit: integer(p.limit, 10, 60),
    familyCosts: amount(p.familyCosts),
    benefits: p.benefits === undefined ? 0 : amount(p.benefits),
  };
  let spending: Spending | null = null;
  if (x.spending !== null) {
    const s = record(x.spending);
    requireValid(
      Array.isArray(s.monthly) && s.monthly.length === categories.length,
    );
    spending = { monthly: s.monthly.map(amount), annual: amount(s.annual) };
    requireValid(spendingTotal(spending) === plan.expenses);
  }
  function home(value: unknown): Home {
    const h = record(value);
    requireValid(
      typeof h.code === "string" && (!h.code || Object.hasOwn(places, h.code)),
    );
    const price = h.price === null ? null : amount(h.price);
    requireValid(price !== 0);
    if (h.url !== undefined)
      requireValid(typeof h.url === "string" && !!listingLink(h.url));
    if (h.furnished !== undefined)
      requireValid(typeof h.furnished === "boolean");
    return {
      code: h.code,
      price,
      parts: integer(h.parts, 1, 6),
      extra: amount(h.extra),
      deposit: integer(h.deposit, 0, 3),
      setup: amount(h.setup),
      ...(typeof h.url === "string" && { url: listingLink(h.url)! }),
      ...(typeof h.furnished === "boolean" && { furnished: h.furnished }),
      ...(h.sqm !== undefined && { sqm: integer(h.sqm, 0, 5000) }),
      ...(h.rooms !== undefined && { rooms: integer(h.rooms, 0, 99) }),
      ...(h.community !== undefined && { community: amount(h.community) }),
      ...(h.guarantee !== undefined && {
        guarantee: integer(h.guarantee, 0, 3),
      }),
    };
  }
  const m = record(x.move),
    f = record(m.fund);
  requireValid(Array.isArray(m.list) && m.list.length <= 3);
  const months = integer(f.months, 0, 12);
  requireValid(months <= 6 || months === 9 || months === 12);
  const fund = {
    months,
    saved: amount(f.saved),
    monthly: f.monthly === null ? null : amount(f.monthly),
  };
  return {
    plan,
    spending,
    size,
    allAreas: x.allAreas,
    move: { home: home(m.home), list: m.list.map(home), fund },
  };
}
