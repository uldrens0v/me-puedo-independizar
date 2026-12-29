import type { Place } from "./finance";
import zones from "./portalZones.json";

type Site = "idealista" | "fotocasa" | "pisos" | "habitaclia" | "yaencontre";
export type Operation = "alquiler" | "compra";
type Zone = {
  idealista: string;
  fotocasa: string;
  pisos: string;
  yaencontre: string;
};
type Exceptions = Partial<Record<keyof Zone, string | null>>;
const provinces: Record<string, Zone> = zones.provinces;
const exceptions: Record<string, Exceptions> = zones.towns;

function slug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Each portal uses its own place names. An explicit null suppresses an ambiguous match.
function municipality(
  { id, name }: Pick<Place, "id" | "name">,
  province: Zone,
) {
  const full = slug(name);
  const short = full.replace(/^l-/, "");
  const capital = full === province.fotocasa.replace(/-provincia$/, "");
  return {
    idealista: short + "-" + province.idealista.replace(/-provincia$/, ""),
    fotocasa: full + (capital ? "-capital" : ""),
    pisos: short.replaceAll("-", "_") + (capital ? "_capital" : ""),
    yaencontre: full.replace(/^(el|la|los|las|l|a|o|os|as)-(.+)$/, "$2-$1"),
    ...exceptions[id],
  };
}

export function housingLinks(
  place: Pick<Place, "id" | "name">,
  operation: Operation,
  provincial = false,
) {
  const province = provinces[place.id.slice(0, 2)];
  if (!province || !/^\d{2}(?:\d{3})?$/.test(place.id)) return [];
  const town = !provincial && place.id.length === 5;
  const zone = town ? municipality(place, province) : province;
  const sale = operation === "compra";
  const action = sale ? "venta" : "alquiler";
  const verb = sale ? "comprar" : "alquiler";
  const links: { id: Site; name: string; href: string }[] = [];
  if (zone.idealista)
    links.push({
      id: "idealista",
      name: "Idealista",
      href: `https://www.idealista.com/${action}-viviendas/${zone.idealista}/`,
    });
  if (zone.fotocasa)
    links.push({
      id: "fotocasa",
      name: "Fotocasa",
      href: `https://www.fotocasa.es/es/${verb}/viviendas/${zone.fotocasa}/todas-las-zonas/l`,
    });
  if (zone.pisos)
    links.push({
      id: "pisos",
      name: "Pisos.com",
      href: `https://www.pisos.com/${action}/pisos-${zone.pisos}/`,
    });
  if (zone.fotocasa)
    links.push({
      id: "habitaclia",
      name: "Habitaclia",
      href: `https://www.habitaclia.com/${verb}/viviendas/${province.fotocasa}/${town ? zone.fotocasa + "/" : ""}s`,
    });
  if (zone.yaencontre)
    links.push({
      id: "yaencontre",
      name: "yaencontre",
      href: `https://www.yaencontre.com/${action}/pisos/${zone.yaencontre}`,
    });
  return links;
}
