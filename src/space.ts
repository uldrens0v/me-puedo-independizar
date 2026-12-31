import { referencePrice } from "./advice";
import { distance, type Place } from "./finance";

export function spaceFor(p: Place, cap: number): number | null {
  const unit = p.unitRent?.value;
  if (!unit || !Number.isFinite(unit) || unit < 0) return null;
  if (!Number.isFinite(cap) || cap <= 0) return 0;

  // The displayed unit is rounded. Invert the same monthly price as the map.
  const fits = (size: number) => (referencePrice(p, size) ?? Infinity) <= cap;
  let low = 0;
  let high = 1;
  while (Number.isSafeInteger(high) && fits(high)) {
    low = high;
    high *= 2;
  }
  while (high - low > 1) {
    const mid = low + Math.floor((high - low) / 2);
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}

type Option = { place: Place; km: number; cost: number };

export function optionsFor(
  towns: Place[],
  anchor: Place,
  cap: number,
  size: number,
  excluded: string[],
): Option[] {
  if (!Number.isFinite(cap) || cap <= 0 || !Number.isFinite(size) || size <= 0)
    return [];
  const province = anchor.id.length === 2;
  const skip = new Set([anchor.id, ...excluded]);
  const matches: Option[] = [];
  for (const place of towns) {
    if (
      place.id.length !== 5 ||
      skip.has(place.id) ||
      !place.unitRent ||
      place.unitRent.kind === "province" ||
      (province && !place.id.startsWith(anchor.id))
    )
      continue;
    const cost = referencePrice(place, size);
    if (cost === null || !(cost > 0 && cost <= cap)) continue;
    const km = province ? 0 : distance(anchor, place);
    if (km <= 50) matches.push({ place, km, cost });
  }
  return matches
    .sort((a, b) => (province ? b.place.pop - a.place.pop : a.km - b.km))
    .slice(0, 3);
}
