import { distance, money, type Place, type Plan } from "./finance";
import { projectRent } from "./rents";
import { defaultsPay, payroll, type PayProfile } from "./payroll";
import beaches from "./beaches.json";

export const shore: Record<string, number> = beaches;
const capitals = new Set(
  "01059 02003 03014 04013 05019 06015 07040 08019 09059 10037 11012 12040 13034 14021 15030 16078 17079 18087 19130 20069 21041 22125 23050 24089 25120 26089 27028 28079 29067 30030 31201 32054 33044 34120 35016 36038 37274 38038 39075 40194 41091 42173 43148 44216 45168 46250 47186 48020 49275 50297 51001 52001".split(
    " ",
  ),
);

export function capitalDistance(towns: Place[]) {
  const hubs = towns.filter((t) => capitals.has(t.id));
  const result = new Map<string, number>();
  for (const t of towns) {
    let best = Infinity;
    for (const hub of hubs) best = Math.min(best, distance(hub, t));
    if (best <= 30) result.set(t.id, Math.round(best * 10) / 10);
  }
  return result;
}

export function personalTarget(total: number, plan: Plan) {
  return Math.max(
    0,
    money(total - (plan.pair ? plan.other : 0) - (plan.benefits ?? 0)),
  );
}

// Find a sufficient gross amount in multiples of €100. Withholding rounding and
// exemption thresholds can create small jumps, so verify the returned estimate.
export function grossEstimate(
  target: number,
  profile: PayProfile = defaultsPay,
) {
  if (target <= 0) return 0;
  const enough = (n: number) => {
    const pay = payroll({ ...profile, gross: String(n * 100), mode: "gross" });
    return (
      !!pay &&
      (profile.payCount === 14 && profile.ordinaryOnly
        ? pay.ordinary
        : pay.monthly) >= target
    );
  };
  let lo = 1,
    hi = 10000;
  if (!enough(hi)) return null;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (enough(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo * 100;
}

export function listingLink(value: string) {
  try {
    if (!/^https:\/\/[^/\s]/i.test(value)) return null;
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.href.length > 2048
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function referencePrice(p: Place | undefined, area: number) {
  if (!p) return null;
  if (area && p.unitRent) {
    if (p.unitRent.kind === "projection" && p.m2)
      return projectRent(area * p.m2, p.unitRent.change);
    if (p.unitRent.kind === "historical" && p.m2) return money(area * p.m2);
    return money(area * p.unitRent.value);
  }
  if (p.rent == null) return null;
  return area && p.reference?.kind === "offer"
    ? money(area * p.reference.unit)
    : p.rent;
}
