import { euro, fmt, type Place } from "./finance";
import { drawWordmark } from "./export";
import { unitPrice, unitSource } from "./rents";

export type SpaceRow = {
  place: Place;
  area: number | null;
  cost: number | null;
};

export function areaScale(area: number, largest: number) {
  // A floor plan is a two-dimensional mark. Its *area* encodes the value.
  return Math.sqrt(area / Math.max(80, largest));
}

export function zoneName(place: Place) {
  return place.id.length === 2 && !["51", "52"].includes(place.id)
    ? "Provincia de " + place.name
    : place.name;
}

// Reuse the illustration on screen. Only the budget and public zone data
// go into this export. The payroll and the rest of the plan stay out.
export async function downloadSpaceCard(
  grid: HTMLElement,
  rows: SpaceRow[],
  amount: number,
  largest: number,
) {
  const sources = [...grid.querySelectorAll(".spaceDrawing")].map((el) => {
    const svg = el.querySelector("svg.floorArt");
    if (!svg) return null;
    const source = svg.cloneNode(true) as SVGSVGElement;
    source.setAttribute("width", "700");
    source.setAttribute("height", "560");
    const picture = new Image();
    picture.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(source));
    return picture;
  });
  await Promise.all([
    document.fonts.ready,
    ...sources.map((img) => img?.decode()),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  const ink = "#132b45",
    muted = "#4b5e70",
    blue = "#174ecc";
  function label(
    text: string,
    x: number,
    y: number,
    n: number,
    weight = 670,
    color = ink,
    width = 940,
  ) {
    c.font = weight + " " + n + "px DM, sans-serif";
    c.fillStyle = color;
    c.fillText(text, x, y, width);
  }
  c.fillStyle = "#fffcf5";
  c.fillRect(0, 0, 1080, 1350);
  drawWordmark(c);
  label("Con " + euro(amount) + " al mes", 66, 200, 76, 820);
  label(
    "Superficie estimada según el alquiler por m²",
    69,
    260,
    36,
    530,
    muted,
  );
  c.fillStyle = "#e8eff2";
  c.fillRect(64, 310, 380, 810);
  c.fillStyle = "#bdcfd5";
  for (let x = 74; x < 444; x += 18)
    for (let y = 320; y < 1120; y += 18) c.fillRect(x, y, 2, 2);
  rows.forEach(({ place, area }, index) => {
    const y = 310 + index * 270;
    const img = sources[index];
    if (img && area) {
      const w = 309 * areaScale(area, largest);
      c.drawImage(img, 254 - w / 2, y + 135 - w * 0.4, w, w * 0.8);
    } else label("—", 230, y + 142, 42, 620, muted);
    c.fillStyle = "#bfd0d4";
    c.fillRect(64, y, 950, 2);
    label(zoneName(place), 487, y + 58, 40, 710, ink, 525);
    label(
      area === null ? "Sin referencia" : fmt(area) + " m²",
      484,
      y + 149,
      78,
      810,
      blue,
      526,
    );
    if (place.unitRent)
      label(unitPrice(place.unitRent.value), 487, y + 199, 33, 630);
    label(unitSource(place), 487, y + 239, 25, 520, muted, 530);
  });
  c.fillStyle = "#bfd0d4";
  c.fillRect(64, 1120, 950, 2);
  label(
    "Planos ilustrativos a la misma escala. La oferta real puede variar.",
    66,
    1197,
    29,
    500,
    muted,
  );
  label(new URL(import.meta.env.SITE_URL).host, 66, 1280, 38, 680, blue);
  const a = document.createElement("a");
  a.download = "Comparar-alquileres.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}
