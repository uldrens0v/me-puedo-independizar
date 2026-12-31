import { norm, type Data, type Place } from "./finance";

export function withCoverage(data: Data, include: boolean) {
  const provinces = new Map(data.provinces.map((p) => [p.id, p]));
  const towns = include
    ? data.towns.map((t) => {
        if (t.rent !== null && t.unitRent) return t;
        const province = provinces.get(t.id.slice(0, 2));
        const unitRent =
          t.unitRent ??
          (province?.unitRent
            ? { kind: "province" as const, value: province.unitRent.value }
            : undefined);
        if (t.rent !== null || province?.rent == null)
          return unitRent === t.unitRent ? t : { ...t, unitRent };
        return {
          ...t,
          unitRent,
          rent: province.rent,
          reference: province.reference,
          proxy: true,
        };
      })
    : data.towns;
  return { ...data, towns };
}
export function territory(p: Place) {
  return p.id.length === 5
    ? "Municipio"
    : ["51", "52"].includes(p.id)
      ? "Ciudad autónoma"
      : "Provincia";
}
export function origin(p: Place) {
  if (p.rent === null) return "Sin precio";
  if (p.reference?.kind === "offer") {
    return (
      (p.proxy || p.id.length === 2 ? "Oferta provincial" : "Oferta local") +
      " · dic. 2025"
    );
  }
  if (p.reference?.kind === "deposit") return "Media INCASÒL · 2025";
  if (p.reference?.kind === "projection")
    return "Estimación 2025 con variación provincial";
  if (p.reference?.kind === "historical") return "Referencia histórica · 2024";
  if (p.id.length === 2) return "Mediana territorial";
  if (p.incasol) return "Alquiler medio INCASÒL";
  return p.proxy ? "Referencia provincial" : "Dato municipal";
}
export function groupedByProvince(data: Data) {
  const groups = new Map(data.provinces.map((p) => [p.id, [] as Place[]]));
  for (const t of data.towns) {
    const list = groups.get(t.id.slice(0, 2));
    if (!list) throw new Error("Municipio sin provincia: " + t.id);
    list.push(t);
  }
  const collator = new Intl.Collator("es", { sensitivity: "base" });
  for (const list of groups.values())
    list.sort((a, b) => collator.compare(a.name, b.name));
  return groups;
}
const aliases: Record<string, string[]> = {
  "01": ["Álava"],
  "03": ["Alacant"],
  "07": ["Islas Baleares", "Baleares", "Illes Balears"],
  "15": ["La Coruña"],
  "17": ["Gerona"],
  "20": ["Guipúzcoa"],
  "25": ["Lérida"],
  "31": ["Nafarroa"],
  "32": ["Orense"],
  "46": ["Valencia", "València"],
  "48": ["Vizcaya"],
};
export function termsFor(t: Place) {
  const names = [t.name, ...t.name.split("/"), ...(aliases[t.id] ?? [])];
  if (t.alias) names.push(t.alias, ...t.alias.split("/"));
  return [...new Set(names.map(norm))];
}
export function matchesPlace(t: Place, q: string) {
  return (
    !q || t.id.startsWith(q) || termsFor(t).some((term) => term.includes(q))
  );
}
export function territorialSearch(places: Place[]) {
  const keys = places
    .map((t) => {
      return { t, terms: termsFor(t) };
    })
    .sort((a, b) => b.t.pop - a.t.pop);
  const codes = new Map(places.map((t) => [t.id, t]));
  return (query: string) => {
    const q = norm(query);
    if (!q) return [];
    if (codes.has(q)) return [codes.get(q)!];
    const ranked: Place[][] = [[], [], [], []];
    for (const { t, terms } of keys) {
      const rank = terms.includes(q)
        ? t.id.length === 5
          ? 0
          : 1
        : terms.some((v) => v.startsWith(q)) || t.id.startsWith(q)
          ? 2
          : terms.some((v) => v.includes(q))
            ? 3
            : -1;
      if (rank >= 0) ranked[rank].push(t);
    }
    return ranked.flat().slice(0, 10);
  };
}
