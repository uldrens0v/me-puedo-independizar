import { useState } from "react";
import { Pencil, ArrowRight, Search, X, RotateCcw } from "lucide-react";
import catalog from "./salaries.json";
import {
  calculate,
  fmt,
  money,
  euro,
  norm,
  type Plan,
  type Place,
} from "./finance";
import { payroll, type PayProfile } from "./payroll";
import { SearchBox, type Finder } from "./ui";
import { origin, territory } from "./territory";

const sectors = [...new Set(catalog.jobs.map((j) => j.sector))].sort((a, b) =>
  a.localeCompare(b, "es"),
);
export const jobsList = catalog.jobs
  .map((j) => {
    const group = catalog.groups[j.group as keyof typeof catalog.groups];
    const female = j.name
      .replace(/o(?= |$)/, "a")
      .replace(/(or)(?= |$)/, "$1a");
    return {
      ...j,
      group,
      ref: j.annual ?? group.pay,
      key: norm(
        [
          j.name,
          female,
          j.title ?? "",
          j.sector,
          j.id.replaceAll("-", " "),
        ].join(" "),
      ),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "es"));
type Props = {
  profile: PayProfile;
  plan: Plan;
  find: Finder;
  apply: (value: PayProfile, net: number, place?: Place) => void;
};
export function Salary({ profile, plan, find, apply }: Props) {
  const [p, set] = useState(profile);
  const [sector, filter] = useState("");
  const [query, search] = useState("");
  const [place, select] = useState<Place>();
  const [choosing, choose] = useState(!p.job);
  const patch = (value: Partial<PayProfile>) => set({ ...p, ...value });
  const job = jobsList.find((j) => j.id === p.job);
  const results = jobsList.filter(
    (j) =>
      (!sector || j.sector === sector) &&
      norm(query)
        .split(/\s+/)
        .every((w) => j.key.includes(w)),
  );
  const pay = p.mode === "gross" ? payroll(p) : null;
  const ordinary = !!pay && p.payCount === 14 && p.ordinaryOnly;
  const net =
    (ordinary ? pay.ordinary : pay?.monthly) ??
    (p.mode === "net" ? money(Number(p.net)) : 0);
  const valid = net > 0 && net <= 999999;
  const budget = calculate({
    ...plan,
    salary: valid ? net : 0,
    familyCosts: p.extra,
  });
  function pick(j: (typeof jobsList)[number]) {
    patch({ job: j.id, gross: String(j.ref), mode: "gross" });
    choose(false);
    search("");
    filter("");
  }
  const gross = p.mode === "gross";
  return (
    <section className="salary">
      <div className="payGrid">
        <div>
          <div className="between">
            <h3>Profesión</h3>
            {job && (
              <button className="link" onClick={() => choose(!choosing)}>
                {choosing ? "Cancelar" : "Cambiar"} <Pencil />
              </button>
            )}
          </div>
          {choosing ? (
            <div className="occupation">
              <select
                aria-label="Sector profesional"
                value={sector}
                onChange={(e) => {
                  filter(e.target.value);
                  search("");
                }}
              >
                <option value="">Todos los sectores</option>
                {sectors.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <div className="input">
                <Search size={16} />
                <input
                  aria-label="Buscar profesión"
                  value={query}
                  placeholder="Buscar profesión"
                  type="search"
                  autoComplete="off"
                  onChange={(e) => search(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && results[0]) pick(results[0]);
                  }}
                />
              </div>
              <small>{results.length} profesiones · Bruto anual</small>
              <div className="jobList" key={query + sector}>
                {results.map((j) => (
                  <button key={j.id} className="row" onClick={() => pick(j)}>
                    <span>
                      {j.name}
                      <small>
                        {j.annual ? "Media del puesto" : "Media del grupo INE"}
                      </small>
                    </span>
                    <b>{euro(j.ref)}</b>
                  </button>
                ))}
                {!results.length && (
                  <p>Puedes escribir tu sueldo en el campo inferior.</p>
                )}
              </div>
            </div>
          ) : (
            job && (
              <div className="jobPicked">
                <div className="between">
                  <b>{job.name}</b>
                  <b>{euro(job.ref)}/año</b>
                </div>
                {job.annual ? (
                  <small>
                    Media anualizada de sueldo base ·{" "}
                    <a
                      href={
                        "https://es.indeed.com/career/" + job.id + "/salaries"
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Indeed España
                    </a>{" "}
                    · {job.date?.split("-").reverse().join("/")} · {fmt(job.n!)}{" "}
                    registros en la unidad salarial más frecuente.
                  </small>
                ) : (
                  <small>
                    Sin media específica. Referencia de {job.group.label} ·{" "}
                    <a
                      href={
                        "https://www.ine.es/jaxiT3/Tabla.htm?t=" +
                        job.group.table
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      INE 2024
                    </a>
                    .
                  </small>
                )}
                {job.sector === "Administración pública" && (
                  <small>
                    Para regímenes especiales, como MUFACE, introduce tu neto
                    real.
                  </small>
                )}
                {(!gross || Number(p.gross) !== job.ref) && (
                  <button className="link" onClick={() => pick(job)}>
                    <RotateCcw />
                    Usar referencia
                  </button>
                )}
              </div>
            )
          )}
          <div className="payMode">
            {(["gross", "net"] as const).map((mode) => (
              <button
                key={mode}
                aria-pressed={p.mode === mode}
                onClick={() => patch({ mode })}
              >
                {mode === "gross" ? "Bruto anual" : "Neto mensual"}
              </button>
            ))}
          </div>
          <label>
            {gross ? "Sueldo bruto anual (€)" : "Neto mensual medio (€)"}
            <input
              type="number"
              step=".01"
              min="0"
              max={gross ? 1000000 : 999999}
              value={p[p.mode]}
              placeholder={gross ? "Ej. 28000" : "Ej. 1750"}
              onChange={(e) => patch({ [p.mode]: e.target.value })}
            />
          </label>
          <small>
            {gross
              ? "Incluye todas las pagas. Puedes sustituir la referencia por tu sueldo."
              : "Divide el neto anual entre 12, incluidas las extras. No se descuentan impuestos de nuevo."}
          </small>
          {p[p.mode] && !valid && (
            <p role="alert">Revisa el importe y la base de cotización.</p>
          )}
          <h3>Situación familiar</h3>
          <div className="payFields">
            <label>
              Hijos a cargo
              <select
                value={p.children}
                onChange={(e) => {
                  const children = +e.target.value;
                  patch({
                    children,
                    toddlers: Math.min(children, p.toddlers),
                    family:
                      !children && p.family === "single" ? "general" : p.family,
                  });
                }}
              >
                {Array.from({ length: 17 }, (_, i) => (
                  <option key={i} value={i}>
                    {i || "Sin hijos"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Menores de 3 años
              <select
                disabled={!p.children}
                value={p.toddlers}
                onChange={(e) => patch({ toddlers: +e.target.value })}
              >
                {Array.from({ length: p.children + 1 }, (_, i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
          </div>
          {gross && (
            <>
              {p.children > 0 && (
                <small>
                  Cuenta solo descendientes con derecho al mínimo fiscal. Indica
                  cuántos tienen menos de 3 años a 31 de diciembre.
                </small>
              )}
              <label>
                Situación para el IRPF
                <select
                  value={p.family}
                  onChange={(e) => patch({ family: e.target.value })}
                >
                  <option value="general">General · situación 3</option>
                  {p.children > 0 && (
                    <option value="single">Monoparental · situación 1</option>
                  )}
                  <option value="spouse">
                    Cónyuge con rentas ≤ 1.500 € · situación 2
                  </option>
                </select>
              </label>
              {p.family === "single" && (
                <small>
                  Para personas solteras, viudas, divorciadas o separadas
                  legalmente con hijos que cumplan la situación 1 del modelo
                  145. Se computan por entero.
                </small>
              )}
              {p.children > 0 && p.family !== "single" && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={p.full}
                    onChange={(e) => patch({ full: e.target.checked })}
                  />
                  Mínimo por hijos íntegro en lugar de compartido
                </label>
              )}
              <label>
                Discapacidad reconocida del trabajador
                <select
                  value={p.disability}
                  onChange={(e) => patch({ disability: e.target.value })}
                >
                  <option value="none">
                    Sin discapacidad o inferior al 33 %
                  </option>
                  <option value="medium">
                    Desde el 33 % hasta menos del 65 %
                  </option>
                  <option value="assisted">
                    33–64 % con movilidad reducida o ayuda
                  </option>
                  <option value="high">65 % o superior</option>
                </select>
              </label>
            </>
          )}
          <label>
            Gastos familiares adicionales al mes (€)
            <input
              type="number"
              min="0"
              max="999999"
              step=".01"
              placeholder="0"
              value={p.extra || ""}
              onChange={(e) =>
                patch({
                  extra: money(Math.max(0, Math.min(+e.target.value, 999999))),
                })
              }
            />
          </label>
          <small>
            Solo los que no estén ya incluidos en «Gastos sin alquiler».
          </small>
          {gross && (
            <details className="payOptions">
              <summary>Pagas, contrato y cotizaciones</summary>
              <div className="payFields">
                <label>
                  Pagas al año
                  <select
                    value={p.payCount}
                    onChange={(e) =>
                      patch({ payCount: +e.target.value, ordinaryOnly: false })
                    }
                  >
                    <option>12</option>
                    <option>14</option>
                  </select>
                </label>
                <label>
                  Edad en 2026
                  <select
                    value={p.age}
                    onChange={(e) => patch({ age: +e.target.value })}
                  >
                    <option value={0}>Menos de 65</option>
                    <option value={1}>65–74</option>
                    <option value={2}>75 o más</option>
                  </select>
                </label>
              </div>
              <label>
                Contrato
                <select
                  value={p.contract}
                  onChange={(e) => patch({ contract: e.target.value })}
                >
                  <option value="permanent">Indefinido</option>
                  <option value="temporary">Temporal de un año o más</option>
                  <option value="short">Temporal inferior a un año</option>
                </select>
              </label>
              <label>
                Base mínima de cotización
                <select
                  value={p.minimum}
                  onChange={(e) => patch({ minimum: +e.target.value })}
                >
                  <option value={1424.4}>
                    Grupos 4–11 · 1.424,40 €/mes aprox.
                  </option>
                  <option value={1435.2}>Grupo 3 · 1.435,20 €/mes</option>
                  <option value={1649.7}>Grupo 2 · 1.649,70 €/mes</option>
                  <option value={1989.3}>Grupo 1 · 1.989,30 €/mes</option>
                  <option value={0}>Jornada parcial · según bruto</option>
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={p.cityTax}
                  onChange={(e) => patch({ cityTax: e.target.checked })}
                />
                Residencia y rentas con derecho a reducción en Ceuta o Melilla
              </label>
            </details>
          )}
        </div>
        <div className="payResult">
          <div className="summary" aria-live="polite">
            <small>
              {gross ? "Neto mensual estimado" : "Neto mensual indicado"} ·{" "}
              {ordinary ? "Mes sin paga extra" : "Media de 12 meses"}
            </small>
            <strong>{valid ? euro(net) : "—"}</strong>
            {pay && pay.monthly > 0 && (
              <>
                <div className="payLine">
                  <span>Bruto anual</span>
                  <b>{euro(pay.gross)}</b>
                </div>
                <div className="payLine">
                  <span>Seguridad Social</span>
                  <b>−{euro(pay.contribution)}</b>
                </div>
                <div className="payLine">
                  <span>IRPF 2026 · {fmt(pay.rate)} %</span>
                  <b>−{euro(pay.withheld)}</b>
                </div>
                <div className="payLine">
                  <span>Neto anual</span>
                  <b>{euro(pay.annual)}</b>
                </div>
                <small className="note">
                  Régimen general y territorio común. Es una estimación de
                  nómina.
                </small>
                {p.payCount === 14 && (
                  <>
                    <small>
                      12 nóminas de {euro(pay.ordinary)} y 2 extras de{" "}
                      {euro(pay.bonus)}, suponiendo pagas brutas iguales.
                    </small>
                    <label className="check ordinary">
                      <input
                        type="checkbox"
                        checked={p.ordinaryOnly}
                        onChange={(e) =>
                          patch({ ordinaryOnly: e.target.checked })
                        }
                      />
                      Calcular el presupuesto sin las pagas extra
                    </label>
                    <small>
                      {ordinary
                        ? "La media con extras es de " +
                          euro(pay.monthly) +
                          " al mes."
                        : "En un mes sin extras recibirías " +
                          euro(pay.ordinary) +
                          "."}
                    </small>
                  </>
                )}
              </>
            )}
          </div>
          {pay && pay.gross < 12 * p.minimum && (
            <small>
              El bruto es inferior a la base mínima seleccionada. Revisa la
              jornada y el grupo de cotización.
            </small>
          )}
          <h3>Presupuesto de alquiler</h3>
          <div className="payLine">
            <span>Ingresos del hogar</span>
            <b>{valid ? euro(budget.income) : "—"}</b>
          </div>
          <div className="payLine">
            <span>Gastos y ahorro</span>
            <b>{euro(plan.expenses + p.extra + plan.save)}</b>
          </div>
          <div className="payLine">
            <span>Alquiler máximo</span>
            <b>{valid ? euro(budget.max) : "—"}</b>
          </div>
          <p>Consultar una zona (opcional)</p>
          {!place ? (
            <SearchBox find={find} pick={select} />
          ) : (
            <div className="jobPicked">
              <div className="between">
                <b>{place.name}</b>
                <button
                  aria-label="Cambiar zona"
                  onClick={() => select(undefined)}
                >
                  <X />
                </button>
              </div>
              <small>
                {territory(place)} · {origin(place)}{" "}
                {place.rent ? euro(place.rent) : ""}
              </small>
              {gross &&
                ["01", "20", "31", "48"].includes(place.id.slice(0, 2)) && (
                  <small className="locationWarning">
                    Si tu nómina tributa en Navarra o el País Vasco, introduce
                    el neto real. Aquí se usa la retención de territorio común.
                  </small>
                )}
              {place.proxy && (
                <small>
                  Falta un precio local. La ficha puede incluir alquileres de
                  municipios cercanos.
                </small>
              )}
              {valid && place.rent !== null && (
                <p>
                  {place.rent <= budget.max
                    ? "Dentro del límite"
                    : "Supera el límite en " + euro(place.rent - budget.max)}
                  . Tras gastos y ahorro quedarían{" "}
                  <b>{euro(budget.balance(place.rent))}</b> al mes.
                </p>
              )}
            </div>
          )}
          <button
            className="primary"
            disabled={!valid}
            onClick={() => apply(p, net, place)}
          >
            {place ? "Aplicar y abrir ficha" : "Aplicar al mapa"}
            <ArrowRight />
          </button>
          <small>
            La profesión y los datos personales solo se usan en esta sesión. El
            mapa recibe el neto seleccionado y los gastos adicionales.
          </small>
          <details className="payOptions">
            <summary>Fuentes y límites del cálculo</summary>
            <p>
              Estimación de nómina de 2026 en territorio común para un
              asalariado del régimen general, con ingresos regulares anualizados
              de un pagador. No calcula la declaración anual, tipos forales,
              autónomos, clases pasivas ni mutualidades. Con contratos cortos,
              varias fuentes de ingresos o situaciones especiales, usa el neto
              de nómina.
            </p>
            <p>
              <a
                href="https://www.agenciatributaria.es/static_files/Sede/Programas_ayuda/Retenciones/2026/ALGORITMO_2026.pdf"
                target="_blank"
                rel="noreferrer"
              >
                Retenciones AEAT 2026
              </a>{" "}
              ·{" "}
              <a
                href="https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296"
                target="_blank"
                rel="noreferrer"
              >
                Cotización 2026
              </a>
              .
            </p>
            <p>
              Las medias de Indeed son importes anuales de la muestra nacional,
              redondeados al euro. Pueden incluir distintas jornadas y diferir
              del importe destacado en su web. Si falta una muestra comparable
              se indica el grupo de la encuesta salarial del INE de 2024.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
