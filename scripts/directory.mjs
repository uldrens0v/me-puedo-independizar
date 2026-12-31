// Plain HTML access to the observed sample. Built from the same pinned snapshot.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { strict as assert } from "node:assert";
const { towns, provinces } = JSON.parse(readFileSync("dist/map.json", "utf8"));
const expected = JSON.parse(
  readFileSync("dist/coverage.json", "utf8"),
).rents2025;
const base = readFileSync("dist/index.html", "utf8").match(
  /rel="canonical" href="([^"]+)"/,
)[1];
const byName = (a, b) => a.name.localeCompare(b.name, "es");
const fmt = (n) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const root = "dist/alquiler";
mkdirSync(root, { recursive: true });
const pages = [];
const coverage = [];
assert.equal(new Set(towns.map((t) => t.id)).size, 8132);
assert.equal(provinces.length, 52);
const backup = "https://analisi.transparenciacatalunya.cat/d/qww9-bvhh";
function write(file, title, description, content) {
  const address = base + "alquiler/" + (file === "index" ? "" : file + "/");
  pages.push(address);
  const back = file === "index" ? "../" : "../../";
  if (file !== "index") mkdirSync(root + "/" + file, { recursive: true });
  writeFileSync(
    root + "/" + (file === "index" ? "" : file + "/") + "index.html",
    `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ¿Me puedo independizar?</title><meta name="description" content="${description}">
<link rel="canonical" href="${address}"><link rel="icon" href="${back}icon.svg"><meta name="referrer" content="no-referrer">
<link rel="stylesheet" href="${back}alquiler/lista.css"></head><body>
<header><a href="${back}"><img width="40" height="40" alt="" src="${back}icon.svg">¿Me puedo independizar?</a></header>
<main id="inicio">${file !== "index" ? '<a href="../">← Todas las provincias</a>' : ""}
<h1>${title}</h1><p>${description}</p>${content}
</main><footer><a href="#inicio">Volver arriba ↑</a> · <a href="${back}">Abrir calculadora</a></footer>
</body></html>`,
  );
}
const entries = provinces.sort(byName).map((p) => {
  const group = towns.filter((t) => t.id.startsWith(p.id)).sort(byName);
  const offers = group.filter((t) => t.asking).length,
    deposits = group.filter((t) => !t.asking && t.deposit25?.value).length;
  const count = offers + deposits;
  coverage.push({
    code: p.id,
    name: p.name,
    municipalities: group.length,
    offers,
    deposits,
    withoutObservedPrice: group.length - count,
  });
  const label = esc(p.name);
  const row = (t) => {
    const code = t.id,
      local = t.asking,
      deposit = t.deposit25?.value;
    assert.match(code, /^\d{5}$/);
    const src = local
      ? "https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/" +
        esc(local.path) +
        "/historico/"
      : backup;
    const price = local ? local.unit * 70 : deposit;
    if (price) assert.ok(Number.isFinite(price) && price > 0);
    return `<li><a href="../../#zona=${code}">${esc(t.name)}<small>INE ${code}</small></a><span>${price ? `<b>${fmt(price)} €/mes</b><a href="${src}">${local ? "Oferta · 70 m²" : "Contratos"}</a>` : "Sin dato local de 2025"}</span></li>`;
  };
  const summary = `${count} de ${group.length} municipios con precio local de 2025 en la muestra. Abre un municipio para calcular tu presupuesto con la referencia disponible o con el precio de un anuncio.`;
  const description = `<details><summary>Fuentes de los importes</summary><p>La oferta de diciembre de 2025 se estima multiplicando el precio por metro cuadrado de Idealista por 70. Para Cataluña, si falta esa cifra, se usa la media de los contratos con fianza de INCASÒL de 2025, de distintas superficies. Cada importe enlaza a su fuente. Aquí se excluyen proyecciones y precios provinciales.</p></details>`;
  const observed = group.filter((t) => t.asking || t.deposit25?.value),
    rest = group.filter((t) => !t.asking && !t.deposit25?.value);
  write(
    p.id,
    "Alquiler en " + label + " en 2025",
    summary,
    `<a class="cta" href="../../#zona=${p.id}">Calcular con la referencia territorial →</a>${description}
 ${observed.length ? "<h2>Con referencia municipal</h2><ul>" + observed.map(row).join("") + "</ul>" : ""}
 ${rest.length ? "<h2>Sin precio local de 2025</h2><ul>" + rest.map(row).join("") + "</ul>" : ""}`,
  );
  return `<li><a href="./${p.id}/">${label}</a><span>${count} de ${group.length} municipios</span></li>`;
});
const sum = (key) => coverage.reduce((s, p) => s + p[key], 0);
assert.equal(sum("municipalities"), towns.length);
assert.equal(sum("offers"), expected.municipalOffers);
assert.equal(sum("offers") + sum("deposits"), expected.municipalSources);
write(
  "index",
  "Alquiler por provincia en 2025",
  `Disponemos de referencias locales de oferta o contratos para ${fmt(expected.municipalSources)} de los ${fmt(towns.length)} municipios. Cada provincia indica cuántos tienen un importe local en la muestra.`,
  "<ul>" + entries.join("") + "</ul>",
);
writeFileSync(
  root + "/cobertura.json",
  JSON.stringify({ year: 2025, provinces: coverage }, null, 2),
);
writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [base, ...pages]
      .map((url) => "<url><loc>" + esc(url) + "</loc></url>")
      .join("\n") +
    "</urlset>",
);
writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
);
console.log(
  pages.length,
  "páginas locales,",
  sum("offers"),
  "ofertas municipales y",
  sum("deposits"),
  "referencias de contratos.",
);
