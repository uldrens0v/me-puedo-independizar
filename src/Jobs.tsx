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
            key: "pay" | "travel" | "custom" | "extra",
            label: string,
          ) {
            return (
              <label>
                {label}
                <div className="input">
                  <input
                    aria-label={label + " " + letter}
                    type="number"
                    step=".01"
                    min="0"
                    max="999999"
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
                            : Math.min(999999, Math.max(0, +e.target.value)),
                      })
                    }
                  />
                  <span>€</span>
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
              <strong>+{euro(diff * 12)} al año</strong>
              <div>
                {euro(diff)} más cada mes. Para igualarla, la oferta{" "}
                {other === 0 ? "A" : "B"} tendría que pagar{" "}
                {euro(jobs[other].pay + diff)} netos al mes.
              </div>
            </>
          ) : (
            <b>Ambas ofertas dejan el mismo saldo.</b>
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
        La imagen incluye los sueldos y gastos. Revísala antes de compartirla.
      </small>
      <small>
        El alquiler usa el modo activo del mapa hasta que escribas otro importe.
        Los datos se mantienen solo durante esta sesión.
      </small>
    </>
  );
}
