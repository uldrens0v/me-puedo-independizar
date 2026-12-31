import { useMemo, useState } from "react";
import {
  Calculator,
  KeyRound,
  ListChecks,
  RotateCcw,
  Plus,
  Minus,
  Info,
  TrendingUp,
  ChevronRight,
} from "lucide-react";
import {
  initial,
  sum,
  calculate,
  fmt,
  euro,
  type Plan,
  type Budget,
  type Place,
} from "./finance";
import { Slider } from "./ui";
type Props = {
  tools: () => void;
  moving: () => void;
  expenses: () => void;
  itemized: boolean;
  ordinary: boolean;
  openSalary: () => void;
  profession?: string;
  plan: Plan;
  update: (p: Plan) => void;
  b: Budget;
  priced: Place[];
  close: () => void;
  methods: () => void;
  ranking: () => void;
  simulate: () => void;
  size: number;
};
function Money({
  label,
  caption,
  n,
  set,
}: {
  label: string;
  caption?: string;
  n: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {caption ?? label}
      <div className="input">
        <input
          aria-label={label}
          type="number"
          step="0.01"
          inputMode="decimal"
          min="0"
          max="999999"
          value={n || ""}
          placeholder="0"
          onChange={(e) =>
            set(
              Math.round(100 * Math.min(999999, Math.max(0, +e.target.value))) /
                100,
            )
          }
        />
        <span>€</span>
      </div>
    </label>
  );
}
export function BudgetPanel({
  tools,
  moving,
  expenses,
  itemized,
  ordinary,
  openSalary,
  profession,
  plan: p,
  update,
  b,
  priced,
  close,
  methods,
  ranking,
  simulate,
  size,
}: Props) {
  const change = (v: Partial<Plan>) => update({ ...p, ...v });
  const { bins, peak, step } = useMemo(() => {
    const bins = Array<number>(40).fill(0);
    const highest = Math.max(1, ...priced.map((t) => t.rent!));
    const step = Math.ceil(highest / (bins.length * 5)) * 5;
    for (const t of priced) bins[Math.ceil(t.rent! / step) - 1]++;
    return { bins, peak: Math.max(1, ...bins), step };
  }, [priced]);
  const affordable = priced.filter((t) => b.level(t.rent) === 0).length;
  const cut = Math.min(100, (100 * b.max) / (step * bins.length));
  return (
    <aside aria-label="Presupuesto">
      <div className="between">
        <h2>Tu presupuesto</h2>
        <button
          title="Restablecer"
          aria-label="Restablecer"
          onClick={() => update(initial)}
        >
          <RotateCcw />
        </button>
        <button className="mobile backToMap" onClick={close}>
          Ver mapa <ChevronRight />
        </button>
      </div>
      <button
        className="salaryOpen"
        aria-label="Profesión y sueldo neto"
        onClick={openSalary}
      >
        <Calculator />
        {profession ? profession + " · Ver nómina" : "Profesión y sueldo neto"}
        <ChevronRight />
      </button>
      <div className="two incomeFields">
        <Money
          label="Ingresos netos mensuales"
          caption="Ingresos netos"
          n={p.salary}
          set={(salary) => change({ salary })}
        />
        <Money
          label="Ayudas mensuales"
          n={p.benefits ?? 0}
          set={(benefits) => change({ benefits })}
        />
      </div>
      {ordinary && (
        <small className="salaryBasis">
          Nómina ordinaria · sin pagas extra
        </small>
      )}
      <Slider
        title="Simular salario"
        n={p.salary}
        set={(salary) => change({ salary })}
        min={0}
        max={Math.max(5000, p.salary)}
        step={1}
        unit="€"
      />
      <div className="incomeActions">
        <button className="link" onClick={() => change({ pair: !p.pair })}>
          {p.pair ? <Minus /> : <Plus />}
          {p.pair ? "Quitar segundo ingreso" : "Añadir segundo ingreso"}
        </button>
        <button
          className="link"
          onClick={simulate}
          aria-label="Simular una subida salarial"
          title="Simular una subida salarial"
        >
          <TrendingUp />
          Subida salarial
        </button>
      </div>
      {p.pair && (
        <Money
          label="Segundo ingreso"
          n={p.other}
          set={(other) => change({ other })}
        />
      )}
      {!sum(p) && <p role="alert">Introduce unos ingresos positivos.</p>}
      <hr />
      <div className="between">
        Límite de alquiler<b className="pill">{p.limit}%</b>
      </div>
      <Slider
        title="Porcentaje máximo"
        n={p.limit}
        set={(limit) => change({ limit })}
        min={10}
        max={60}
        unit="%"
      />
      <div className="two">
        <Money
          label="Gastos sin alquiler"
          n={p.expenses}
          set={(expenses) => change({ expenses })}
        />
        <Money
          label="Ahorro objetivo"
          n={p.save}
          set={(save) => change({ save })}
        />
      </div>
      <button className="link expenseLink" onClick={expenses}>
        <ListChecks />
        {itemized ? "Editar desglose" : "Desglosar gastos"}
      </button>
      {!!p.familyCosts && (
        <button className="link" onClick={openSalary}>
          Gastos familiares adicionales · {euro(p.familyCosts)} <ChevronRight />
        </button>
      )}
      <section className="budget" aria-live="polite">
        <div>Alquiler máximo</div>
        <strong>{euro(b.max)}</strong>
        <span> / mes</span>
      </section>
      {b.available <= 0 ? (
        <p role="alert">No queda presupuesto tras gastos y ahorro.</p>
      ) : (
        b.available === b.max && (
          <p>El ahorro y los gastos limitan tu presupuesto.</p>
        )
      )}
      <button className="scenario" onClick={moving}>
        <KeyRound />
        Plan de mudanza
        <ChevronRight />
      </button>
      <button className="labEntry" onClick={tools}>
        <TrendingUp /> Observatorio y simuladores
      </button>
      <div
        className="rentChart"
        role="img"
        aria-label={`Distribución de alquileres municipales. ${fmt(affordable)} de ${fmt(priced.length)} dentro del presupuesto de ${euro(b.max)}.`}
      >
        <div className="bars">
          {bins.map((n, i) => (
            <span
              key={i}
              style={{
                height: n ? Math.max(3, (100 * n) / peak) + "%" : "0%",
                background: `linear-gradient(to right, var(--accent) ${Math.max(0, Math.min(100, cut * bins.length - 100 * i))}%, var(--bar) 0)`,
              }}
              title={`Más de ${euro(i * step)} y hasta ${euro((i + 1) * step)} · ${n} municipios`}
            />
          ))}
          <span className="cut" style={{ left: cut + "%" }} />
        </div>
        <div className="between">
          <small>0 €</small>
          <small>{euro(step * bins.length)}</small>
        </div>
      </div>
      <button className="coverage" onClick={ranking}>
        <span>
          <b>
            {fmt(affordable)} de {fmt(priced.length)} municipios
          </b>
          <small>
            Asequibles con base local{size ? " · " + size + " m²" : ""}
          </small>
        </span>
        <strong>{fmt((affordable * 100) / priced.length)} %</strong>
        <ChevronRight />
      </button>
      <button className="source" onClick={methods}>
        <Info />
        Alquileres 2025 · Fuentes y método
      </button>
    </aside>
  );
}
export function Scenario({
  plan,
  priced,
  apply,
}: {
  plan: Plan;
  priced: Place[];
  apply: (v: number) => void;
}) {
  const [delta, set] = useState(200);
  const results = useMemo(() => {
    const current = calculate(plan);
    const samples = Array.from({ length: 21 }, (_, i) => {
      const change = i * 50;
      const b = calculate({ ...plan, salary: plan.salary + change });
      const accessible = priced.filter((t) => b.level(t.rent) === 0);
      return { change, b, count: accessible.length };
    });
    return { current, samples };
  }, [plan, priced]);
  const { current, samples } = results;
  const { b, count } = samples[delta / 50];
  const extra = priced
    .filter((t) => current.level(t.rent) !== 0 && b.level(t.rent) === 0)
    .sort((a, z) => z.pop - a.pop);
  return (
    <>
      <p>
        La simulación cambia el sueldo neto mensual y mantiene los gastos y el
        ahorro actuales.
      </p>
      <div className="between">
        <h3>+{euro(delta)} al mes</h3>
        <span>
          {euro(sum(plan))} → {euro(b.income)}
        </span>
      </div>
      <Slider
        title="Aumento mensual"
        n={delta}
        set={set}
        min={0}
        max={1000}
        step={50}
        unit="€"
      />
      <div className="summary">
        <small>Municipios que entrarían en tu presupuesto</small>
        <strong>+{fmt(extra.length)}</strong>
        <small>
          {fmt(count)} asequibles en total · Alquiler máximo de {euro(b.max)}
        </small>
        <div className="histogram">
          {samples.map((s) => (
            <button
              key={s.change}
              aria-label={
                "Subida de " + s.change + " €, " + s.count + " asequibles"
              }
              aria-pressed={delta === s.change}
              title={
                "+" + euro(s.change) + " · " + fmt(s.count) + " municipios"
              }
              style={{
                height: Math.max(4, (100 * s.count) / priced.length) + "%",
              }}
              onClick={() => set(s.change)}
            />
          ))}
        </div>
        <div className="between">
          <small>Hoy</small>
          <small>+1.000 € / mes</small>
        </div>
      </div>
      {extra.length > 0 && (
        <>
          <h3>Nuevas opciones por población</h3>
          {extra.slice(0, 4).map((t) => (
            <div className="row" key={t.id}>
              {t.name}
              <b>{euro(t.rent!)}</b>
            </div>
          ))}
        </>
      )}
      <button
        className="primary"
        disabled={plan.salary + delta > 999999}
        onClick={() => apply(Math.round(100 * (plan.salary + delta)) / 100)}
      >
        Aplicar al mapa
      </button>
    </>
  );
}
