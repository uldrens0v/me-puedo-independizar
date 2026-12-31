import { symbol } from "./mark";
import { origin, territory } from "./territory";
import { unitSource } from "./rents";
import {
  money,
  distance,
  type Place,
  type Budget,
  euro,
  colors,
  labels,
} from "./finance";
function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = "MePuedoIndependizar-" + name;
  a.click();
}
export function csv(rows: Place[], size: number, center?: Place) {
  const fields = [
    ...(center ? ["Km en línea recta desde INE " + center.id] : []),
    "Código INE",
    "Zona",
    "Tipo",
    "Origen del importe",
    "Provincia",
    "Población 2024",
    "Precio por m² 2024",
    "Contratos SERPAVI 2024",
    "Media INCASÒL 2024",
    "Tramo INCASÒL 2024",
    "Fianzas 2024",
    "Oferta €/m² dic. 2025",
    "Superficie aplicada (m²)",
    "Media INCASÒL 2025",
    "Tramo INCASÒL 2025",
    "Fianzas 2025",
    "Alquiler mensual por m² (€)",
    "Origen del alquiler por m²",
    "Base de la estimación 2024",
    "Variación provincial aplicada (%)",
    size ? "Estimación " + size + " m²" : "Referencia mensual (€)",
  ];
  const quote = (s: string) =>
    '"' + s.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
  const num = (n: number | null | undefined) =>
    n?.toFixed(2).replace(".", ",") ?? "";
  return [
    fields.join(";"),
    ...rows.map((t) =>
      [
        ...(center ? [num(distance(center, t))] : []),
        quote(t.id),
        quote(t.name),
        quote(territory(t)),
        quote(origin(t)),
        quote(t.province),
        t.pop,
        num(t.m2),
        t.contracts,
        num(t.deposit?.value),
        quote(t.deposit?.band ?? ""),
        t.deposit?.count,
        num(t.reference?.kind === "offer" ? t.reference.unit : null),
        t.reference?.kind === "offer" ? t.reference.area : size || "",
        num(t.deposit25?.value),
        quote(t.deposit25?.band ?? ""),
        t.deposit25?.count,
        num(t.unitRent?.value),
        quote(unitSource(t)),
        num(t.reference?.kind === "projection" ? t.reference.base : null),
        num(t.reference?.kind === "projection" ? t.reference.change : null),
        num(t.rent),
      ].join(";"),
    ),
  ].join("\r\n");
}
export function downloadCSV(rows: Place[], size: number, center?: Place) {
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csv(rows, size, center)], {
      type: "text/csv;charset=utf-8",
    }),
  );
  download(url, "municipios.csv");
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function poster(rows: Place[], size: number, b: Budget) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 850;
  const c = canvas.getContext("2d")!;
  function text(
    t: string,
    x: number,
    y: number,
    n: number,
    color = "#13243b",
    weight = 650,
    max = 1090,
  ) {
    c.fillStyle = color;
    c.font = weight + " " + n + "px DM, sans-serif";
    c.fillText(t, x, y, max);
  }
  function box(x: number, y: number, w: number, h: number, bg: string) {
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(x, y, w, h, h > 100 ? 16 : 2);
    c.fill();
  }
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, 1200, 850);
  drawWordmark(c);
  box(64, 112, 1072, 2, "#13243b");
  text("Alquiler en España", 782, 79, 22);
  text(
    rows.length > 1 ? "Comparación de alquileres" : rows[0].name,
    64,
    176,
    53,
    "#13243b",
    780,
    1060,
  );
  text(
    (size
      ? "Estimación para " + size + " m²"
      : "Precio mensual de referencia") +
      "   ·   " +
      (rows.some((p) => p.proxy || p.id.length === 2)
        ? "Incluye referencia provincial"
        : "Municipios") +
      "   ·   Límite del " +
      b.limit +
      " %",
    64,
    228,
    26,
    "#516278",
    500,
  );
  const top = Math.max(b.max, ...rows.map((t) => t.rent ?? 0), 1);
  rows.forEach((t, i) => {
    const y = 275 + i * 151;
    box(60, y, 1080, 132, "#f1f5fa");
    text(
      rows.length > 1
        ? t.name +
            (t.id.length === 2
              ? " · " + territory(t)
              : t.proxy
                ? " · Ref. provincial"
                : "")
        : t.id.length === 2
          ? territory(t) + " de " + t.name
          : "Municipio de " + t.name + (t.proxy ? " · Ref. provincial" : ""),
      88,
      y + 53,
      30,
      "#13243b",
      700,
      590,
    );
    text(
      t.rent ? euro(t.rent) + " / mes" : "Sin precio",
      858,
      y + 53,
      28,
      "#13243b",
      700,
      260,
    );
    text(origin(t), 88, y + 124, 17, "#516278", 500, 720);
    box(88, y + 81, 600, 18, "#dfe7f3");
    if (t.rent)
      box(88, y + 81, (600 * t.rent) / top, 18, colors[b.level(t.rent)]);
    if (b.max > 0) box(88 + (600 * b.max) / top - 2, y + 71, 4, 38, "#13243b");
    text(labels[b.level(t.rent)], 810, y + 99, 23, "#13243b", 600, 302);
  });
  if (rows.length === 1) {
    text("Esfuerzo mensual", 84, 503, 24);
    text(rows[0].rent ? b.effort(rows[0].rent) : "—", 84, 575, 48, "#1654cf");
    text("Ingresos necesarios", 596, 503, 24);
    text(
      rows[0].rent ? euro(b.needed(rows[0].rent)) : "—",
      596,
      575,
      48,
      "#1654cf",
    );
  }
  text(
    "La línea vertical marca el límite mensual de " + euro(b.max) + ".",
    64,
    765,
    23,
    "#516278",
    500,
  );
  text(
    "Idealista e INCASÒL 2025 · Estimaciones con base 2024 · Ceuta 2024",
    64,
    808,
    22,
    "#516278",
    500,
  );
  download(canvas.toDataURL(), rows.map((t) => t.id).join("-") + ".png");
}

export function jobPoster(
  rows: {
    name: string;
    pay: number;
    travel: number;
    extra: number;
    rent: number;
    net: number;
  }[],
  size: number,
  custom: boolean,
  provincial = false,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  function type(
    t: string,
    x: number,
    y: number,
    n: number,
    color: string,
    weight = 600,
    max = 1060,
  ) {
    c.fillStyle = color;
    c.font = weight + " " + n + "px DM, sans-serif";
    c.fillText(t, x, y, max);
  }
  function block(
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    r = 0,
  ) {
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  const ink = "#1654cf",
    charcoal = "#13243b",
    soft = "#516278";
  block(0, 0, 1200, 1200, "#ffffff", 0);
  drawWordmark(c);
  block(68, 122, 1066, 2, charcoal);
  type("Ofertas de trabajo", 825, 88, 26, ink, 740);
  type("Saldo mensual por oferta", 68, 228, 68, charcoal, 795);
  type(
    "Sueldo neto menos alquiler, transporte y otros gastos",
    68,
    290,
    34,
    soft,
    500,
  );
  const scale = Math.max(
    ...rows.map((j) => Math.max(j.pay, j.rent + j.travel + j.extra)),
  );
  rows.forEach((j, i) => {
    const x = 68 + i * 548;
    block(x, 351, 518, 478, "#f1f5fa", 18);
    type("OFERTA " + (i ? "B" : "A"), x + 32, 404, 21, ink, 780);
    type(j.name, x + 32, 461, 41, charcoal, 770, 452);
    [
      ["Sueldo neto", j.pay],
      ["Alquiler", j.rent],
      ["Transporte", j.travel],
      ["Otros gastos", j.extra],
    ].forEach(([k, v], n) => {
      type(String(k), x + 32, 522 + n * 46, 25, soft, 520);
      c.textAlign = "right";
      type(euro(+v), x + 484, 522 + n * 46, 26, charcoal, 660, 240);
      c.textAlign = "left";
    });
    let left = x + 32;
    [j.rent, j.travel + j.extra, Math.max(0, j.net)].forEach((value, i) => {
      const w = (452 * value) / scale;
      block(left, 698, w, 17, ["#5979ca", "#afbee1", "#50bf9e"][i], 0);
      left += w;
    });
    type("Saldo", x + 32, 779, 26, charcoal);
    c.textAlign = "right";
    type(euro(j.net), x + 484, 779, 40, ink, 800, 327);
    c.textAlign = "left";
  });
  block(68, 864, 1066, 175, ink, 18);
  const delta = money(rows[0].net - rows[1].net);
  type(
    delta
      ? "Mayor saldo con la oferta " + (delta > 0 ? "A" : "B")
      : "Ofertas A y B",
    104,
    925,
    31,
    "#ffffff",
    530,
  );
  type(
    delta ? euro(Math.abs(delta) * 12) + " más al año" : "Mismo saldo mensual",
    104,
    1000,
    59,
    "#fff",
    770,
    980,
  );
  type(
    "El saldo anual se calcula multiplicando el saldo mensual por 12.",
    68,
    1109,
    23,
    soft,
    520,
  );
  type(
    (custom ? "Alquiler personalizado · " : "") +
      (provincial ? "Incluye referencia provincial · " : "") +
      "Oferta y estimaciones 2025 · Ceuta 2024" +
      (size ? " · Estimación para " + size + " m²" : ""),
    68,
    1151,
    23,
    soft,
    520,
  );
  download(canvas.toDataURL(), "ofertas.png");
}

export function drawWordmark(c: CanvasRenderingContext2D) {
  c.save();
  c.translate(66, 42);
  c.scale(1.7, 1.7);
  c.save();
  c.translate(2, 4);
  c.scale(0.135, 0.135);
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = 16;
  c.strokeStyle = "#184cd5";
  c.stroke(new Path2D(symbol));
  c.restore();
  c.fillStyle = "#13243b";
  c.font = "760 24px DM,sans-serif";
  c.letterSpacing = "-1.45px";
  c.fillText("¿Me puedo independizar?", 42, 25);
  c.restore();
}
