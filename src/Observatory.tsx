import { useMemo, useState } from "react";
import { Download, ImageDown, ArrowRight } from "lucide-react";
import { euro, fmt, type Place } from "./finance";
import { sampleNames, survey, type Sample } from "./scenarios";
import { origin } from "./territory";
import { downloadCSV, drawWordmark } from "./export";

function saveCard(
  zone: string,
  source: string,
  cap: number,
  data: ReturnType<typeof survey>,
  filter: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  const label = (
    s: string,
    y: number,
    n: number,
    color = "#14233d",
    weight = 700,
    x = 66,
    w = 940,
  ) => {
    c.font = weight + " " + n + "px DM, sans-serif";
    c.fillStyle = color;
    c.fillText(s, x, y, w);
  };
  c.fillStyle = "#f8f9fc";
  c.fillRect(0, 0, 1080, 1350);
  drawWordmark(c);
  label(zone, 225, 78);
  label(source, 284, 39, "#435875", 550);
  label("Con un alquiler máximo de " + euro(cap), 404, 47);
  label(
    fmt(data.affordable.length) + " de " + fmt(data.rows.length),
    538,
    115,
    "#174ecc",
    810,
  );
  label(
    "municipios de la muestra entran en el límite.",
    605,
    41,
    "#14233d",
    550,
  );
  c.fillStyle = "#dbe4f3";
  c.fillRect(66, 665, 944, 32);
  c.fillStyle = "#174ecc";
  c.fillRect(66, 665, (944 * data.affordable.length) / data.rows.length, 32);
  label("Mediana municipal", 821, 38, "#435875");
  label(euro(data.mid!) + " / mes", 916, 77);
  label(filter, 1048, 35);
  label(
    "Cada municipio cuenta una vez. Se excluyen sustituciones provinciales.",
    1108,
    29,
    "#435875",
    500,
  );
  label("Datos completos y metodología", 1220, 33, "#435875", 500);
  label(new URL(import.meta.env.SITE_URL).host, 1283, 48, "#174ecc");
  const a = document.createElement("a");
  a.href = canvas.toDataURL();
  a.download = "Observatorio-" + zone.replace(/[^\p{L}\d-]/gu, "-") + ".png";
  a.click();
}

export function Observatory({
  towns,
  provinces,
  cap,
  size,
  choose,
  initialZone,
}: {
  towns: Place[];
  provinces: Place[];
  cap: number;
  size: number;
  choose: (t: Place) => void;
  initialZone: string;
}) {
  const [zone, setZone] = useState(initialZone);
  const [source, setSource] = useState<Sample>("offer");
  const [population, setPopulation] = useState(0);
  const [fits, only] = useState(false);
  const [count, setCount] = useState(8);
  const [expensive, reverse] = useState(false);
  const report = useMemo(
    () => survey(towns, zone, source, cap, population),
    [towns, zone, source, cap, population],
  );
  const rows = fits ? report.affordable : report.rows;
  const places = expensive ? [...rows].reverse() : rows;
  const region = provinces.find((p) => p.id === zone)?.name ?? "España";
  const filter =
    (population ? "Desde " + fmt(population) + " hab." : "Toda la población") +
    " · " +
    (source === "deposit"
      ? "Vivienda contratada"
      : source === "local"
        ? "Superficies mixtas"
        : source === "estimate" && !size
          ? "Superficies mixtas"
          : (size || 70) + " m²");
  return (
    <>
      <div className="labFields">
        <label>
          Territorio
          <select
            value={zone}
            onChange={(e) => {
              setZone(e.target.value);
              setCount(8);
            }}
          >
            <option value="">España</option>
            {[...provinces]
              .sort((a, b) => a.name.localeCompare(b.name, "es"))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Referencia
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value as Sample);
              setCount(8);
            }}
          >
            {(Object.keys(sampleNames) as Sample[])
              .filter((s) => !size || !["deposit", "local"].includes(s))
              .map((s) => (
                <option value={s} key={s}>
                  {sampleNames[s]}
                </option>
              ))}
          </select>
        </label>
        <label>
          Población mínima
          <select
            value={population}
            onChange={(e) => {
              setPopulation(+e.target.value);
              setCount(8);
            }}
          >
            {[0, 5000, 20000, 50000, 100000, 250000].map((n) => (
              <option key={n} value={n}>
                {n ? fmt(n) + " hab." : "Todas"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="labHero" role="status">
        <span>
          Hasta {euro(cap)} al mes en {region}
        </span>
        <strong>
          {report.rows.length
            ? fmt(report.affordable.length) +
              " de " +
              fmt(report.rows.length) +
              " municipios"
            : "Sin datos con estos filtros"}
        </strong>
        {report.share !== null && (
          <>
            <div className="labMeter">
              <i style={{ width: report.share + "%" }} />
            </div>
            <span>
              {fmt(report.share)} % dentro del límite · Mediana{" "}
              {euro(report.mid!)}
            </span>
          </>
        )}
      </div>
      <p>
        {filter}. {fmt(report.rows.length)} de {fmt(report.scope)} municipios
        tienen esta referencia. Cada uno pesa lo mismo. No se incluyen
        sustituciones provinciales.
      </p>
      {source === "local" && (
        <p>
          Combina precios de oferta de 70 m² y medias de contratos de distintos
          tamaños. Para una comparación homogénea, elige solo una fuente.
        </p>
      )}
      {source === "estimate" && (
        <p>
          Proyección de alquileres de 2024 con la variación de oferta de cada
          provincia. No son anuncios observados.
        </p>
      )}
      {!!report.rows.length && (
        <>
          <div className="labActions">
            <button
              onClick={() =>
                saveCard(region, sampleNames[source], cap, report, filter)
              }
            >
              <ImageDown /> Tarjeta PNG
            </button>
            <button onClick={() => downloadCSV(report.rows, size)}>
              <Download /> Muestra CSV
            </button>
          </div>
          <small>
            La tarjeta muestra tu límite de alquiler, sin sueldos. El CSV
            contiene todos los municipios de la muestra.
          </small>
          <div className="labActions">
            <label className="labCheck">
              <input
                type="checkbox"
                checked={fits}
                onChange={(e) => only(e.target.checked)}
              />{" "}
              Solo asequibles
            </label>
            <button onClick={() => reverse(!expensive)}>
              {expensive ? "Más caros primero" : "Más baratos primero"} ↕
            </button>
          </div>
          {places.length === 0 && (
            <p>
              Ninguna referencia entra en el límite. Puedes ajustar el
              presupuesto o el territorio.
            </p>
          )}
          {places.slice(0, count).map((t) => (
            <button className="labPlace" key={t.id} onClick={() => choose(t)}>
              <span>
                {t.name}
                <small>
                  {t.province} · {origin(t)}
                </small>
              </span>
              <b>{euro(t.rent)}</b>
              <ArrowRight />
            </button>
          ))}
          {places.length > count && (
            <button className="labNext" onClick={() => setCount(count + 20)}>
              Ver más resultados
            </button>
          )}
        </>
      )}
    </>
  );
}
