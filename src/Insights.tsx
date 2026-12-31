import { capitalDistance, shore } from "./advice";
import { Commute } from "./Commute";
import { SpaceCompare } from "./SpaceCompare";
import { ListingComparison, RentNote } from "./RentNote";
import { unitText, unitPrice, unitSource } from "./rents";
import { PortalLinks } from "./PortalLinks";
import { RentalEvidence } from "./RentalEvidence";
import {
  territorialSearch,
  origin,
  territory,
  matchesPlace,
} from "./territory";
import { useState, useMemo } from "react";
import {
  MapPinned,
  KeyRound,
  Radar,
  X,
  Download,
  ArrowLeftRight,
  ChevronRight,
  Bookmark,
  ArrowUpRight,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import {
  type Budget,
  type Place,
  euro,
  fmt,
  nearby,
  distance,
  colors,
  norm,
} from "./finance";
import { Badge, Favorite, SearchBox } from "./ui";
import { poster, downloadCSV } from "./export";
export type Context = {
  radius: (p: Place) => void;
  openMoving: (p: Place, price?: number, sqm?: number) => void;
  provinces: Place[];
  directory: (id: string) => void;
  find: (s: string) => Place[];
  towns: Place[];
  b: Budget;
  size: number;
  resize: (area: number) => void;
  select: (p: Place) => void;
  locate: (p: Place) => void;
  ids: string[];
  toggle: (id: string) => void;
  compared: Place[];
  compare: (p: Place[]) => void;
};
export function Detail({ p, ctx }: { p: Place; ctx: Context }) {
  const { towns, b, size, select, locate, ids, toggle, compared, compare } =
    ctx;
  const province = p.id.length === 2;
  const within = useMemo(
    () => (province ? towns.filter((t) => t.id.startsWith(p.id)) : []),
    [p, towns],
  );
  const priced = within.filter((t) => t.rent !== null && !t.proxy);
  const options = useMemo(
    () =>
      province
        ? priced
            .sort((a, b) => b.pop - a.pop)
            .slice(0, 4)
            .map((t) => ({ t, km: null }))
        : nearby(
            p,
            towns.filter((t) => !t.proxy),
            b.max,
          ),
    [p, towns, b.max],
  );
  const rent = p.rent,
    added = compared.includes(p);
  const [quote, setQuote] = useState("");
  const [surface, setSurface] = useState("");
  const sqm = Number(surface);
  const validSurface =
    !surface || (Number.isInteger(sqm) && sqm >= 1 && sqm <= 5000);
  const offer = Number(quote);
  const validOffer =
    Number.isFinite(offer) &&
    offer >= 0.01 &&
    offer <= 999999 &&
    Math.abs(offer * 100 - Math.round(offer * 100)) < 1e-6;
  return (
    <>
      <div className="placeHead">
        <div>
          <h3>{p.name}</h3>
          <small>
            {province
              ? fmt(priced.length) +
                " de " +
                fmt(within.length) +
                " municipios con precio local · " +
                fmt(p.pop) +
                " hab."
              : p.province +
                " · INE " +
                p.id +
                " · " +
                fmt(p.pop) +
                " habitantes"}
          </small>
        </div>
        <Favorite p={p} ids={ids} toggle={toggle} />
      </div>
      <div className="summary">
        <div className="between" aria-live="polite">
          <strong>
            {rent ? euro(rent) : "Sin precio"}{" "}
            <small>{rent ? "/ mes" : ""}</small>
          </strong>
          <Badge place={p} b={b} />
        </div>
        <RentNote place={p} size={size} resize={ctx.resize} />
        {rent !== null && (
          <>
            <div className="bar">
              <span
                style={{
                  width:
                    (b.income ? Math.min(100, (rent / b.income) * 100) : 100) +
                    "%",
                  background: colors[b.level(rent)],
                }}
              />
              {b.income > 0 && (
                <em style={{ left: (b.max / b.income) * 100 + "%" }} />
              )}
            </div>
            <div className="between">
              <small>Alquiler sobre ingresos · {b.effort(rent)}</small>
              <small>Tu límite · {euro(b.max)}</small>
            </div>
          </>
        )}
      </div>
      <SpaceCompare
        launch="detail"
        initial={[p]}
        size={size}
        towns={towns}
        find={ctx.find}
        limit={b.max}
        choose={(t, area) => {
          ctx.resize(area);
          if (t.id !== p.id) select(t);
        }}
      />
      <PortalLinks key={p.id} place={p} />
      {rent !== null ? (
        <>
          <div className="metrics">
            <div>
              <small>Tras alquiler, gastos y ahorro</small>
              <b>{euro(b.balance(rent))}</b>
            </div>
            <div>
              <small>Ingresos netos necesarios</small>
              <b>{euro(b.needed(rent))}</b>
            </div>
          </div>
        </>
      ) : (
        <p>Puedes introducir el precio de un anuncio.</p>
      )}
      <button className="moveFromPlace" onClick={() => ctx.openMoving(p)}>
        <KeyRound /> Planificar mudanza <ChevronRight />
      </button>
      {!province && (
        <RentalEvidence p={p} towns={towns} b={b} size={size} select={select} />
      )}
      <div className="actions">
        <button
          className="primary"
          onClick={() =>
            compare(added || compared.length >= 3 ? compared : [...compared, p])
          }
        >
          <ArrowLeftRight />
          {added || compared.length >= 3
            ? "Ver comparación"
            : "Añadir a comparación"}
        </button>
        <button className="outline" onClick={() => locate(p)}>
          <MapPinned />
          Ver en mapa
        </button>
        {rent !== null && (
          <button className="outline" onClick={() => poster([p], size, b)}>
            <Download />
            Guardar PNG
          </button>
        )}
      </div>
      {province && (
        <section className="provStats">
          <strong>
            {priced.filter((t) => b.level(t.rent) === 0).length} de{" "}
            {priced.length} con base local entran en tu presupuesto
          </strong>
          <small>
            {within.length - priced.length} sin precio local · {fmt(p.pop)}{" "}
            habitantes en total
          </small>
        </section>
      )}
      {province ? (
        <button className="link" onClick={() => ctx.directory(p.id)}>
          Ver todos los municipios ({within.length}) <ChevronRight />
        </button>
      ) : (
        <button
          className="link"
          onClick={() =>
            select(ctx.provinces.find((g) => g.id === p.id.slice(0, 2))!)
          }
        >
          Ver territorio · {p.province}
          <ChevronRight />
        </button>
      )}
      {!province && (
        <details className="offer">
          <summary>Calcular con el alquiler de un anuncio</summary>
          <label>
            Alquiler mensual del anuncio (€)
            <div className="input">
              <input
                aria-label="Precio del anuncio"
                type="number"
                step=".01"
                min="0"
                placeholder="Ej. 750"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
              />
            </div>
          </label>
          <label>
            Superficie del anuncio (m², opcional)
            <div className="input">
              <input
                type="number"
                min="1"
                max="5000"
                inputMode="numeric"
                placeholder="Ej. 45"
                value={surface}
                aria-invalid={!validSurface}
                onChange={(e) => setSurface(e.target.value)}
              />
            </div>
          </label>
          {!validSurface && (
            <p role="alert">Indica entre 1 y 5.000 m², sin decimales.</p>
          )}
          {validOffer && validSurface && (
            <ListingComparison place={p} price={offer} area={sqm} size={size} />
          )}
          {validOffer ? (
            <p aria-live="polite">
              {b.balance(offer) < 0
                ? "Te faltan " +
                  euro(-b.balance(offer)) +
                  " para cubrir los gastos y el ahorro."
                : "Tras los gastos y el ahorro te quedan " +
                  euro(b.balance(offer)) +
                  "."}{" "}
              Necesitas {euro(b.needed(offer))} de ingresos.{" "}
              {b.income > 0 &&
                "El alquiler supone un " +
                  b.effort(offer) +
                  " de tus ingresos. "}
              {offer > b.max
                ? "Supera tu presupuesto en " + euro(offer - b.max)
                : "Dentro de tu presupuesto, con " +
                  euro(b.max - offer) +
                  " de margen"}
              .
            </p>
          ) : (
            quote && (
              <p>
                Indica entre 0,01 € y 999.999 € con dos decimales como máximo.
              </p>
            )
          )}
          {validOffer && validSurface && (
            <button
              className="primary"
              onClick={() =>
                ctx.openMoving(
                  p,
                  Math.round(offer * 100) / 100,
                  sqm || undefined,
                )
              }
            >
              Planificar con este anuncio <ChevronRight />
            </button>
          )}
        </details>
      )}
      <h3>
        {province
          ? "Municipios más poblados con datos"
          : "Alternativas dentro de tu presupuesto"}
      </h3>
      {!province && <small>Hasta 100 km en línea recta.</small>}
      {!options.length && <p>Sin alternativas en ese radio y presupuesto.</p>}
      {options.map(({ t, km }) => (
        <button key={t.id} className="alternative" onClick={() => select(t)}>
          <span>
            {t.name}
            <small>
              {km === null
                ? fmt(t.pop) + " hab."
                : fmt(Math.round(km)) + " km · " + t.province}
            </small>
          </span>
          <b>{euro(t.rent!)}</b>
          <ChevronRight />
        </button>
      ))}
      {!province && (
        <button className="link" onClick={() => ctx.radius(p)}>
          <Radar />
          Buscar por distancia desde {p.name}
          <ChevronRight />
        </button>
      )}
    </>
  );
}
export function Comparison({ ctx }: { ctx: Context }) {
  const { towns, b, size, compared: places, compare, select } = ctx;
  const find = ctx.find;
  const prices = places.flatMap((t) => (t.rent === null ? [] : [t.rent]));
  const max = Math.max(b.max, ...prices, 1);
  return (
    <>
      <p>
        Compara hasta tres municipios o provincias. Tu límite es de{" "}
        <b>{euro(b.max)} al mes</b>.
      </p>
      {places.length < 3 && (
        <SearchBox
          find={find}
          omit={places.map((t) => t.id)}
          pick={(p) => compare([...places, p])}
        />
      )}
      <SpaceCompare
        launch="compare"
        initial={places}
        size={size}
        towns={towns}
        find={find}
        limit={b.max}
        choose={(t, area) => {
          ctx.resize(area);
          select(t);
        }}
      />
      {!places.length ? (
        <div className="empty">
          <ArrowLeftRight />
          <h3>Comparación de ejemplo</h3>
          <button
            className="primary"
            onClick={() =>
              compare(
                ["28079", "46250", "50297"].map((id) =>
                  towns.find((t) => t.id === id)!,
                ),
              )
            }
          >
            Comparar Madrid, Valencia y Zaragoza
          </button>
        </div>
      ) : (
        <>
          <div className="comparison">
            {places.map((p) => (
              <article key={p.id}>
                <div className="between">
                  <button onClick={() => select(p)}>
                    {p.name} <ArrowUpRight />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Quitar " + p.name}
                    onClick={() => compare(places.filter((x) => x !== p))}
                  >
                    <Trash2 />
                  </button>
                </div>
                <small>
                  {p.id.length === 2
                    ? territory(p) + " · " + origin(p)
                    : p.province + " · " + origin(p)}
                </small>
                <div className="between">
                  <strong>{p.rent ? euro(p.rent) : "Sin precio"}</strong>
                  <Badge place={p} b={b} />
                </div>
                <small>
                  {p.unitRent && <b>{unitPrice(p.unitRent.value)} · </b>}
                  {unitSource(p)}
                </small>
                <div className="bar">
                  <span
                    style={{
                      width: (100 * (p.rent || 0)) / max + "%",
                      background: colors[b.level(p.rent)],
                    }}
                  />
                  {b.max > 0 && (
                    <em style={{ left: (100 * b.max) / max + "%" }} />
                  )}
                </div>
                {p.rent !== null && (
                  <div className="metrics">
                    {[
                      ["Alquiler sobre ingresos", b.effort(p.rent)],
                      ["Saldo mensual¹", euro(b.balance(p.rent))],
                      ["Ingresos necesarios", euro(b.needed(p.rent))],
                      ["Alquiler anual", euro(p.rent * 12)],
                    ].map(([label, v]) => (
                      <div key={label}>
                        <small>{label}</small>
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
          <small>
            ¹ Saldo tras alquiler, gastos y ahorro. La línea vertical representa
            tu límite.
          </small>
          <Commute places={places} size={size} />
          {prices.length >= 2 && (
            <div className="summary">
              Diferencia anual entre el alquiler más bajo y el más alto con
              datos
              <strong>
                {euro(12 * (Math.max(...prices) - Math.min(...prices)))}
              </strong>
            </div>
          )}
          <div className="actions">
            <button className="primary" onClick={() => poster(places, size, b)}>
              <Download />
              Guardar PNG
            </button>
            <button className="outline" onClick={() => compare([])}>
              Vaciar comparación
            </button>
          </div>
        </>
      )}
    </>
  );
}
export const defaults = {
  center: "",
  radius: 30,
  expanded: false,
  ceiling: "",
  term: "",
  province: "",
  minimum: 0,
  affordable: false,
  beach: false,
  capital: false,
  localOnly: false,
  observedOnly: false,
  order: "popular",
  n: 30,
};
export type Filters = typeof defaults;
function matchesSource(t: Place, f: Filters, byUnit: boolean) {
  if (byUnit && !t.unitRent) return false;
  if (!f.localOnly && !f.observedOnly) return true;
  if (t.id.length !== 5) return false;
  if (byUnit)
    return f.observedOnly
      ? t.unitRent?.kind === "offer"
      : t.unitRent?.kind !== "province";
  if (t.proxy || t.rent === null) return false;
  return (
    !f.observedOnly ||
    t.reference?.kind === "offer" ||
    t.reference?.kind === "deposit"
  );
}

export function Ranking({
  ctx,
  saved,
  f,
  update,
  provinces,
}: {
  ctx: Context;
  saved: boolean;
  f: Filters;
  update: (f: Filters) => void;
  provinces: Place[];
}) {
  const { towns, b, ids, toggle, size, select } = ctx;
  const hubs = useMemo(
    () => (f.capital ? capitalDistance(towns) : null),
    [towns, f.capital],
  );
  const center = towns.find((t) => t.id === f.center);
  const km = useMemo(
    () =>
      center ? new Map(towns.map((t) => [t.id, distance(center, t)])) : null,
    [center, towns],
  );
  const findTown = useMemo(() => territorialSearch(towns), [towns]);
  const byUnit = f.order === "unit-low" || f.order === "unit-high";
  const rows = useMemo(() => {
    const q = norm(f.term);
    const filtered = (saved ? [...towns, ...provinces] : towns).filter(
      (t) =>
        (!saved || ids.includes(t.id)) &&
        (!f.beach || shore[t.id] != null) &&
        (!hubs || hubs.has(t.id)) &&
        (!km || (km.get(t.id) ?? Infinity) <= f.radius) &&
        (!f.ceiling || (t.rent !== null && t.rent <= Number(f.ceiling))) &&
        matchesSource(t, f, byUnit) &&
        (!f.province || t.province === f.province) &&
        t.pop >= f.minimum &&
        (!f.affordable || b.level(t.rent) === 0) &&
        matchesPlace(t, q),
    );
    const ascending = f.order === "low";
    return filtered.sort((a, z) => {
      if (f.order === "near" && km) return km.get(a.id)! - km.get(z.id)!;
      if (f.order === "name") return a.name.localeCompare(z.name, "es");
      if (f.order === "popular") return z.pop - a.pop;
      if (byUnit && a.unitRent && z.unitRent) {
        const diff = a.unitRent.value - z.unitRent.value;
        return (f.order === "unit-low" ? diff : -diff) || z.pop - a.pop;
      }
      if (a.rent === null || z.rent === null)
        return Number(a.rent === null) - Number(z.rent === null);
      return ascending ? a.rent - z.rent : z.rent - a.rent;
    });
  }, [f, saved, ids, towns, provinces, b, km, hubs, byUnit]);
  const patch = (v: Partial<Filters>) => update({ ...f, n: 30, ...v });
  return (
    <>
      {saved && !ids.length ? (
        <div className="empty">
          <Bookmark />
          <h3>Sin zonas guardadas</h3>
          <p>
            Usa el marcador de una ficha o del ranking para guardar zonas en
            este dispositivo.
          </p>
        </div>
      ) : (
        <>
          {!saved && (
            <section className="recommend">
              <button
                className="link"
                onClick={() =>
                  patch({
                    affordable: true,
                    localOnly: true,
                    expanded: true,
                    order: center ? "near" : "low",
                  })
                }
              >
                Dónde vivir con mi sueldo · hasta {euro(b.max)}
              </button>
              <div className="prefs">
                <label>
                  <input
                    type="checkbox"
                    checked={f.beach}
                    onChange={(e) => patch({ beach: e.target.checked })}
                  />
                  Playa a 10 km o menos
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={f.capital}
                    onChange={(e) => patch({ capital: e.target.checked })}
                  />
                  Capital a 30 km o menos
                </label>
              </div>
              {(f.capital || f.beach) && (
                <small>
                  Desde el centro aproximado, en línea recta.{" "}
                  {f.beach && "Playas de GeoNames. La lista es parcial."}
                </small>
              )}
            </section>
          )}
          <div className="filters">
            <input
              type="search"
              aria-label="Filtrar por nombre"
              placeholder="Municipio o código INE"
              value={f.term}
              onChange={(e) => patch({ term: e.target.value })}
            />
            <select
              aria-label="Provincia"
              value={f.province}
              onChange={(e) => patch({ province: e.target.value })}
            >
              <option value="">Todas las provincias</option>
              {provinces
                .map((p) => p.name)
                .sort((a, b) => a.localeCompare(b, "es"))
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
            <select
              aria-label="Población mínima"
              value={f.minimum}
              onChange={(e) => patch({ minimum: +e.target.value })}
            >
              {[0, 10000, 50000, 100000, 500000].map((n) => (
                <option value={n} key={n}>
                  {n ? "Desde " + fmt(n) + " hab." : "Toda la población"}
                </option>
              ))}
            </select>
            <select
              aria-label="Ordenar por"
              value={f.order}
              onChange={(e) => patch({ order: e.target.value })}
            >
              {center && <option value="near">Más cercanos</option>}
              <option value="popular">Más poblados</option>
              <option value="low">Más baratos</option>
              <option value="high">Más caros</option>
              <option value="unit-low">Menor €/m²</option>
              <option value="unit-high">Mayor €/m²</option>
              <option value="name">Nombre (A–Z)</option>
            </select>
          </div>
          {!saved && (
            <section className="radiusFilters">
              <button
                className="link"
                aria-expanded={f.expanded}
                onClick={() => patch({ expanded: !f.expanded })}
              >
                <Radar />
                {center
                  ? center.name + " · " + f.radius + " km"
                  : "Distancia y precio máximo"}
                {f.ceiling ? " · hasta " + euro(+f.ceiling) : ""}
              </button>
              {f.expanded && (
                <>
                  {center ? (
                    <button
                      className="centerTown"
                      title="Quitar municipio de origen"
                      onClick={() =>
                        patch({
                          center: "",
                          order: f.order === "near" ? "popular" : f.order,
                        })
                      }
                    >
                      {center.name} · {center.province}
                      <X />
                    </button>
                  ) : (
                    <SearchBox
                      find={findTown}
                      label="Municipio de origen"
                      pick={(t) => patch({ center: t.id, order: "near" })}
                    />
                  )}
                  <div className="filters">
                    <label>
                      Radio de búsqueda
                      <select
                        disabled={!center}
                        value={f.radius}
                        onChange={(e) => patch({ radius: +e.target.value })}
                      >
                        {[5, 10, 15, 20, 30, 50, 75, 100, 150].map((k) => (
                          <option key={k} value={k}>
                            Hasta {k} km
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Precio máximo (€)
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step=".01"
                        placeholder="Sin límite"
                        value={f.ceiling}
                        onChange={(e) =>
                          patch({
                            ceiling:
                              e.target.value === ""
                                ? ""
                                : String(
                                    Math.min(
                                      999999,
                                      Math.max(0, +e.target.value),
                                    ),
                                  ),
                          })
                        }
                      />
                    </label>
                  </div>
                  <small>
                    Se incluye el municipio de origen. Distancias en línea recta
                    entre centros aproximados, sin tener en cuenta el recorrido
                    por carretera.
                  </small>
                </>
              )}
            </section>
          )}
          <div className="between toolbar">
            <label>
              <input
                type="checkbox"
                checked={f.affordable}
                onChange={(e) => patch({ affordable: e.target.checked })}
              />
              Solo asequibles
            </label>
            <button onClick={() => update(defaults)}>
              <SlidersHorizontal />
              Limpiar filtros
            </button>
          </div>
          <div className="toolbar">
            <label>
              <input
                type="checkbox"
                checked={f.localOnly}
                onChange={(e) => patch({ localOnly: e.target.checked })}
              />
              Solo con base municipal
            </label>
          </div>
          <div className="toolbar">
            <label>
              <input
                type="checkbox"
                checked={f.observedOnly}
                onChange={(e) => patch({ observedOnly: e.target.checked })}
              />
              Solo datos locales de 2025
            </label>
          </div>
          <div className="between toolbar">
            <b>
              {fmt(rows.length)} {saved ? "zonas" : "municipios"}
            </b>
            <button
              disabled={!rows.length}
              onClick={() => downloadCSV(rows, size, center)}
            >
              <Download />
              Exportar CSV
            </button>
          </div>
          {!rows.length && (
            <p role="status">
              No hay resultados con estos filtros. Prueba a ampliar el radio o
              quitar un filtro.
            </p>
          )}
          {rows.slice(0, f.n).map((p) => (
            <div className="entry" key={p.id}>
              <button className="row" onClick={() => select(p)}>
                <span>
                  {p.name}
                  <small>
                    {p.id.length === 2 ? territory(p) : p.province} ·{" "}
                    {fmt(p.pop)} hab.
                    {km &&
                      " · " + fmt(Math.round(km.get(p.id)! * 10) / 10) + " km"}
                    {f.beach && " · Playa a " + fmt(shore[p.id]) + " km"}
                    {hubs && " · Capital a " + fmt(hubs.get(p.id)!) + " km"}
                    {" · " + (byUnit ? unitSource(p) : origin(p))}
                    {byUnit && p.rent != null && " · " + euro(p.rent) + "/mes"}
                    {!byUnit && p.unitRent && " · " + unitText(p)}
                    {f.affordable &&
                      p.rent != null &&
                      " · Te quedan " + euro(b.balance(p.rent)) + " al mes"}
                  </small>
                </span>
                <Badge place={p} b={b} />
                <b>
                  {byUnit && p.unitRent
                    ? unitPrice(p.unitRent.value)
                    : p.rent
                      ? euro(p.rent)
                      : "—"}
                </b>
              </button>
              <Favorite p={p} ids={ids} toggle={toggle} />
            </div>
          ))}
          {rows.length > f.n && (
            <button className="link" onClick={() => patch({ n: f.n + 30 })}>
              Ver más
            </button>
          )}
        </>
      )}
    </>
  );
}
