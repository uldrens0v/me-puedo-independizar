import { career } from "./scenarios";
import { origin } from "./territory";
import { useState } from "react";
import { jobPoster } from "./export";
import { Pencil, RotateCcw, Download } from "lucide-react";
import { type Job, type Place, netAfterCosts, euro, money } from "./finance";
import { type Finder, SearchBox } from "./ui";

export const examples: Job[] = [
  { id: "28079", pay: 1900, travel: 60, extra: 450, custom: null },
  { id: "50297", pay: 1650, travel: 30, extra: 450, custom: null },
];
type Props = {
  size: number;
  jobs: Job[];
  update: (jobs: Job[]) => void;
  find: Finder;
  lookup: Record<string, Place>;
};
export function Jobs({ size, jobs, update, find, lookup }: Props) {
  const [edit, change] = useState(-1);
  function patch(n: number, value: Partial<Job>) {
    update(jobs.map((j, i) => (i === n ? { ...j, ...value } : j)));
  }
  const balances = jobs.map((j) => netAfterCosts(j, lookup[j.id].rent));
  const annual = jobs.map((job, i) =>
    balances[i] === null
      ? null
      : career(balances[i]!, job.setup ?? 0, job.days ?? 0, job.minutes ?? 0),
  );
  const gap =
    annual[0] && annual[1] ? money(annual[0].annual - annual[1].annual) : null;
  const [a, b] = balances;
  const diff = a === null || b === null ? null : money(Math.abs(a - b));
  const winner = a !== null && b !== null && a > b ? 0 : 1,
    other = 1 - winner;
  const scale = Math.max(
    ...jobs.map((j) =>
      Math.max(
        j.pay,
        (j.custom ?? lookup[j.id].rent ?? 0) + j.travel + j.extra,
      ),
    ),
    1,
  );
  return (
    <>
      <p>
        Introduce el sueldo neto anual dividido entre 12, incluidas las pagas
        extra. Los cambios aquí no afectan al mapa.
      </p>
      <div className="jobs">
        {jobs.map((j, n) => {
          const t = lookup[j.id],
            letter = n === 0 ? "A" : "B",
            rent = j.custom ?? t.rent;
          function field(
            key:
              | "pay"
              | "travel"
              | "custom"
              | "extra"
              | "setup"
              | "days"
              | "minutes",
            label: string,
            unit = "€",
            max = 999999,
          ) {
            return (
              <label>
                {label}
                <div className="input">
                  <input
                    aria-label={label + " " + letter}
                    type="number"
                    step={unit === "€" ? ".01" : "1"}
                    min="0"
                    max={max}
                    placeholder={
                      key === "custom"
                        ? t.rent === null
                          ? "Necesario"
                          : String(t.rent)
                        : "0"
                    }
                    value={j[key] ?? ""}
                    onChange={(e) =>
                      patch(n, {
                        [key]:
                          key === "custom" && !e.target.value
                            ? null
                            : Math.min(
                                max,
                                Math.max(
                                  0,
                                  unit === "€"
                                    ? money(+e.target.value)
                                    : Math.trunc(+e.target.value),
                                ),
                              ),
                      })
                    }
                  />
                  <span>{unit}</span>
                </div>
              </label>
            );
          }
          return (
            <article key={letter}>
              <small>Oferta {letter}</small>
              <button
                className="editCity"
                aria-label={t.name + " · Cambiar municipio " + letter}
                onClick={() => change(edit === n ? -1 : n)}
              >
                {t.name}
                <Pencil />
              </button>
              {edit === n && (
                <SearchBox
                  find={find}
                  pick={(p) => {
                    patch(n, { id: p.id, custom: null });
                    change(-1);
                  }}
                />
              )}
              <div className="fields">
                {field("pay", "Neto mensual")}
                {field("custom", "Alquiler")}
                {field("travel", "Transporte")}
                {field("extra", "Otros gastos")}
              </div>
              <small>
                {j.custom !== null
                  ? "Alquiler personalizado"
                  : rent === null
                    ? "Introduce el alquiler para comparar"
                    : origin(t) + " · " + euro(rent)}
              </small>
              <details className="workDetail">
                <summary>Mudanza y desplazamientos</summary>
                {field("setup", "Gastos iniciales")}
                {field("days", "Días presenciales al mes", "días", 31)}
                {field("minutes", "Ida y vuelta al trabajo", "min", 1440)}
                <small>
                  Incluye los gastos de instalación que no recuperarás. Excluye
                  la fianza.
                </small>
              </details>
              {balances[n] !== null ? (
                <>
                  <div className="costBar" aria-hidden="true">
                    {[rent!, j.travel + j.extra, Math.max(0, balances[n]!)].map(
                      (v, i) => (
                        <span
                          key={i}
                          style={{ width: (100 * v) / scale + "%" }}
                        />
                      ),
                    )}
                  </div>
                  <div className="between">
                    <small>Saldo mensual</small>
                    <b>{euro(balances[n]!)}</b>
                  </div>
                  <div className="between">
                    <small>Saldo del primer año</small>
                    <b>{euro(annual[n]!.annual)}</b>
                  </div>
                  {!!annual[n]!.hours && (
                    <small>
                      {annual[n]!.hours.toLocaleString("es-ES")} h de viaje al
                      año
                    </small>
                  )}
                </>
              ) : (
                <p>Falta el salario o el alquiler.</p>
              )}
            </article>
          );
        })}
      </div>
      <div className="costKey">
        <span>
          <i />
          Alquiler
        </span>
        <span>
          <i />
          Otros costes
        </span>
        <span>
          <i />
          Disponible
        </span>
      </div>
      {diff !== null && (
        <div className="summary" aria-live="polite">
          {diff > 0 ? (
            <>
              <small>
                Mayor saldo mensual · Oferta {winner === 0 ? "A" : "B"} en{" "}
                {lookup[jobs[winner].id].name}
              </small>
              <strong>+{euro(diff * 12)} al año sin mudanza</strong>
              <div>
                {euro(diff)} más cada mes. Para igualarla, la oferta{" "}
                {other === 0 ? "A" : "B"} tendría que pagar{" "}
                {euro(jobs[other].pay + diff)} netos al mes.
              </div>
            </>
          ) : (
            <b>Ambas ofertas dejan el mismo saldo.</b>
          )}
          {gap !== null && jobs.some((j) => j.setup) && (
            <p>
              Con los gastos iniciales,{" "}
              {gap === 0 ? (
                "las dos ofertas empatan el primer año."
              ) : (
                <>
                  la oferta <b>{gap > 0 ? "A" : "B"}</b> deja{" "}
                  {euro(Math.abs(gap))} más el primer año.
                </>
              )}
            </p>
          )}
          {annual[0] && annual[1] && annual[0].hours !== annual[1].hours && (
            <p>
              La oferta {annual[0].hours < annual[1].hours ? "A" : "B"} ahorra{" "}
              {money(
                Math.abs(annual[0].hours - annual[1].hours),
              ).toLocaleString("es-ES")}{" "}
              horas de viaje al año con los días indicados.
            </p>
          )}
        </div>
      )}
      <div className="actions">
        <button
          className="primary"
          disabled={diff === null}
          onClick={() =>
            jobPoster(
              jobs.map((j, i) => ({
                ...j,
                name: lookup[j.id].name,
                rent: j.custom ?? lookup[j.id].rent!,
                net: balances[i]!,
              })),
              size,
              jobs.some((j) => j.custom !== null),
              jobs.some(
                (j) =>
                  j.custom === null &&
                  (lookup[j.id].proxy || j.id.length === 2),
              ),
            )
          }
        >
          <Download />
          Descargar ofertas en PNG
        </button>
        <button
          className="outline"
          onClick={() => {
            update(examples);
            change(-1);
          }}
        >
          <RotateCcw />
          Restaurar ejemplos
        </button>
      </div>
      <small>
        La imagen incluye sueldos y gastos mensuales. Excluye la mudanza y las
        horas de viaje. Revísala antes de compartirla.
      </small>
      <small>
        El alquiler usa el modo activo del mapa hasta que escribas otro importe.
        Los datos se mantienen solo durante esta sesión.
      </small>
    </>
  );
}
