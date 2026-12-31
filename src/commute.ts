import { cents, fmt, type Place } from "./finance";
import { origin } from "./territory";

export type Journey = {
  basis: "pass" | "daily";
  pass: string;
  daily: string;
  minutes: string;
};

export const emptyJourney: Journey = {
  basis: "pass",
  pass: "",
  daily: "",
  minutes: "",
};

export function whole(value: string, limit: number) {
  const n = Number(value);
  return /^\d+$/.test(value) && n <= limit ? n : null;
}

export function fare(value: string) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) return null;
  const n = Number(value.replace(",", "."));
  return n <= 999999 ? n : null;
}

export function monthlyTrip(
  rent: number | null,
  days: number | null,
  journey: Journey,
) {
  if (
    rent === null ||
    days === null ||
    !Number.isInteger(days) ||
    days < 0 ||
    days > 31
  )
    return null;
  const pass = journey.basis === "pass";
  const price = !days && !pass ? 0 : fare(journey[journey.basis]);
  const minutes = days ? whole(journey.minutes, 1440) : 0;
  if (price === null || minutes === null) return null;
  // El abono se paga incluso si ese mes no se usa.
  const tickets = cents(price) * (pass ? 1 : days);
  return {
    transport: tickets / 100,
    total: (cents(rent) + tickets) / 100,
    minutes: minutes * days,
  };
}

type Trip = NonNullable<ReturnType<typeof monthlyTrip>>;

type Option = { rent: number | null; trip: Journey };

// Each monthly pass is fixed, each return ticket adds a constant amount per
// day. Check whole days so that an exact tie is never counted as a saving.
export function savingChange(base: Option, alternative: Option) {
  const cost = (row: Option, day: number) =>
    monthlyTrip(row.rent, day, row.trip)?.total;
  const first = cost(base, 0);
  const other = cost(alternative, 0);
  if (first == null || other == null) return null;
  const cheaperAtHome = other < first;
  for (let day = 1; day <= 31; day++) {
    const here = cost(base, day);
    const there = cost(alternative, day);
    if (here == null || there == null) return null;
    if (there < here !== cheaperAtHome) {
      return { day, saves: there < here };
    }
  }
  return null;
}

export function compareTrips(base: Trip, other: Trip) {
  const saved = cents(base.total) - cents(other.total);
  const extra = other.minutes - base.minutes;
  return {
    saved: saved / 100,
    extra,
    perHour:
      saved > 0 && extra > 0 ? Math.round((saved * 60) / extra) / 100 : null,
  };
}

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return fmt(rest) + " min";
  return fmt(hours) + " h" + (rest ? " " + rest + " min" : "");
}

export function rentBasis(place: Place, size: number) {
  const source = origin(place);
  if (place.rent === null) return source;
  const area = place.reference?.kind === "offer" ? place.reference.area : size;
  const provincial = place.proxy || place.id.length === 2;
  const scope =
    provincial &&
    place.reference?.kind !== "offer" &&
    (!place.proxy || place.reference)
      ? "Base provincial · "
      : "";
  return (
    scope + source + (area ? " · " + area + " m²" : " · Sin superficie fija")
  );
}
