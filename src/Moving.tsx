import type { MoveState } from "./planFile";
import { type ReactNode, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  MapPin,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  type Plan,
  type Place,
  calculate,
  euro,
  fmt,
  money,
  sum,
} from "./finance";
import { origin, territory } from "./territory";
import { SearchBox, type Finder } from "./ui";
import {
  amountByDeadline,
  blankSpending,
  categories,
  spendingTotal,
  type Spending,
  type Home,
  type Fund,
  forecast,
  type Forecast,
  simulate,
  type Shock,
  verdict,
  when,
  emptyHome,
} from "./moving";
import { MapMark } from "./Print";
import "./moving.css";

function Amount({
  label,
  value,
  set,
  placeholder = "0",
  clearable = false,
}: {
  label: string;
  value: number | null;
  set: (n: number) => void;
  placeholder?: string;
  clearable?: boolean;
}) {
  return (
    <label>
      {label}
      <span className="input">
        <input
          type="number"
          aria-label={label}
          inputMode="decimal"
          step="0.01"
          min="0"
          max="999999"
          placeholder={placeholder}
          value={clearable ? (value ?? "") : value || ""}
          onChange={(e) =>
            set(money(Math.max(0, Math.min(999999, Number(e.target.value)))))
          }
        />
        <span>€</span>
      </span>
    </label>
  );
}
export function Expenses({
  plan,
  current,
  apply,
}: {
  plan: Plan;
  current: Spending | null;
  apply: (v: Spending) => void;
}) {
  const [draft, set] = useState(current ?? blankSpending);
  const total = spendingTotal(draft);
  const limit = calculate({ ...plan, expenses: total }).max;
  return (
    <div className="expenses">
      <p>
        Introduce tu parte de los gastos mensuales. El total sustituirá los{" "}
        {euro(plan.expenses)} del presupuesto. El alquiler, el ahorro y los
        gastos familiares de la nómina se cuentan aparte.
      </p>
      <div className="moveFields">
        {categories.map((name, i) => (
          <Amount
            key={name}
            label={name}
            value={draft.monthly[i]}
            set={(n) =>
              set({
                ...draft,
                monthly: draft.monthly.map((x, j) => (i === j ? n : x)),
              })
            }
          />
        ))}
      </div>
      <div className="annual">
        <Amount
          label="Gastos anuales"
          value={draft.annual}
          set={(annual) => set({ ...draft, annual })}
        />
        <small>
          Seguros, revisiones y otros pagos del año. Apartarás{" "}
          {euro(Math.ceil(Math.round(draft.annual * 100) / 12) / 100)} al mes.
        </small>
      </div>
      <div className="moveSummary" aria-live="polite">
        <Line label="Gastos al mes" amount={total} />
        <Line label="Nuevo alquiler máximo" amount={limit} />
      </div>
      {total > 999999 && (
        <p role="alert">El total mensual supera el máximo de 999.999 €.</p>
      )}
      <div className="actions">
        <button
          className="primary"
          disabled={total > 999999}
          onClick={() => apply(draft)}
        >
          Aplicar {euro(total)} al mes <ArrowRight />
        </button>
        <button className="outline" onClick={() => set(blankSpending())}>
          <RotateCcw /> Vaciar
        </button>
      </div>
    </div>
  );
}
function Line({ label, amount }: { label: string; amount: number | string }) {
  return (
    <div className="ledgerLine">
      <span>{label}</span>
      <b>{typeof amount === "number" ? euro(amount) : amount}</b>
    </div>
  );
}
function Choice({
  label,
  value,
  choices,
  set,
}: {
  label: string;
  value: number;
  choices: [number, string][];
  set: (v: number) => void;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(+e.target.value)}
      >
        {choices.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
function Balance({ m, plan }: { m: Forecast; plan: Plan }) {
  const items = [
    ["Tu alquiler", m.ownRent],
    ["Gastos", m.costs],
    ["Ahorro objetivo", plan.save],
    ["Margen", Math.max(0, m.balance)],
  ] as const;
  const total = items.reduce((s, [, v]) => s + v, 0);
  return (
    <section className="moveBalance">
      <div aria-live="polite">
        <div className="moveStatus">
          {m.within ? <Check /> : <CircleAlert />}
          {verdict(m)}
        </div>
        <strong className={m.balance < 0 ? "negative" : ""}>
          {euro(m.balance)}
        </strong>
        <small>Saldo al mes tras gastos y ahorro</small>
      </div>
      <div className="stackBar" aria-hidden="true">
        {items.map(([name, v], i) => (
          <i
            key={name}
            className={"slice" + i}
            style={{ width: (100 * v) / total + "%" }}
          />
        ))}
      </div>
      <div className="moveCostKey">
        {items.map(([name, v], i) => (
          <div key={name}>
            <i className={"slice" + i} />
            {name}
            <b>{euro(v)}</b>
          </div>
        ))}
      </div>
      <Line label="Esfuerzo de alquiler" amount={m.effort} />
      <Line label="Alquiler máximo con estos gastos" amount={m.limit} />
      {!m.within && (
        <p className="moveAdvice">
          {m.beforeSaving < 0
            ? "Te faltan " + euro(-m.beforeSaving) + " al mes antes de ahorrar."
            : m.balance < 0
              ? "Podrías ahorrar hasta " + euro(m.beforeSaving) + " al mes."
              : "Tu parte del alquiler supera el límite en " +
                euro(m.gap) +
                "."}{" "}
          Para cumplir todos tus objetivos necesitas {euro(m.needed)} netos al
          mes en el hogar.
        </p>
      )}
    </section>
  );
}
function Target({ m, fund }: { m: Forecast; fund: Fund }) {
  return (
    <section className="target">
      <h3>Dinero para la mudanza</h3>
      <Line label="Primer mes" amount={m.ownRent} />
      <Line label="Fianza y garantías" amount={m.deposit} />
      <Line
        label="Mudanza y equipamiento"
        amount={money(m.entry - m.ownRent - m.deposit)}
      />
      <div className="entryTotal">
        <Line label="Total de entrada" amount={m.entry} />
      </div>
      <Line
        label={
          "Reserva · " + fund.months + (fund.months === 1 ? " mes" : " meses")
        }
        amount={m.reserve}
      />
      <div className="targetTotal">
        <Line label="Total necesario" amount={m.target} />
      </div>
      <div
        className="fundTrack"
        role="progressbar"
        aria-label="Objetivo de mudanza cubierto"
        aria-valuenow={Math.floor(100 * m.progress)}
      >
        <i style={{ width: 100 * m.progress + "%" }} />
      </div>
      <div aria-live="polite">
        <div className="between">
          <small>{euro(fund.saved)} disponibles</small>
          <b>{Math.floor(m.progress * 100)} %</b>
        </div>
        <p>
          {!m.deficit ? (
            "Ya tienes el dinero para la entrada y la reserva."
          ) : (
            <>
              Te faltan <b>{euro(m.deficit)}</b>.{" "}
              {m.wait === null ? (
                "Indica cuánto puedes ahorrar cada mes para calcular una fecha."
              ) : (
                <>
                  Con ese ritmo de ahorro llegarías en <b>{when(m.wait)}</b> (
                  {fmt(m.wait)} {m.wait === 1 ? "mes" : "meses"}).
                </>
              )}
            </>
          )}
        </p>
      </div>
    </section>
  );
}
function Deadline({
  m,
  fund,
  plan,
  apply,
}: {
  m: Forecast;
  fund: Fund;
  plan: Plan;
  apply: (value: number) => void;
}) {
  const [months, setMonths] = useState(12);
  const needed = amountByDeadline(m.deficit, months);
  const diff = money(needed - (fund.monthly ?? plan.save));
  if (!m.deficit) return null;
  const savings = fund.monthly ?? plan.save;
  const projected = money(fund.saved + months * savings);
  const ceiling = Math.max(projected, m.target);
  const bars = Math.min(months, 12);
  return (
    <section className="deadline">
      <div className="between">
        <label htmlFor="goalMonths">Quiero mudarme en</label>
        <select
          id="goalMonths"
          value={months}
          onChange={(e) => setMonths(+e.target.value)}
        >
          {[1, 2, 3, 6, 9, 12, 18, 24, 36, 48, 60].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "mes" : "meses"}
            </option>
          ))}
        </select>
      </div>
      <div
        className="projection"
        role="img"
        aria-label={
          "Con tu ritmo actual pasarías de " +
          euro(fund.saved) +
          " a " +
          euro(projected) +
          ". Objetivo de " +
          euro(m.target) +
          "."
        }
      >
        <div className="between">
          <small>Hoy · {euro(fund.saved)}</small>
          <small>
            {when(months)} · {euro(projected)}
          </small>
        </div>
        <div className="projectBars">
          {Array.from({ length: bars + 1 }, (_, i) => {
            const n = Math.round((i * months) / bars);
            const value = money(fund.saved + savings * n);
            return (
              <i
                key={i}
                title={(n ? when(n) : "Hoy") + " · " + euro(value)}
                style={{ height: (100 * value) / ceiling + "%" }}
              />
            );
          })}
          <span style={{ bottom: (100 * m.target) / ceiling + "%" }} />
        </div>
        <small>Objetivo · {euro(m.target)}</small>
      </div>
      <p aria-live="polite">
        Necesitas ahorrar <b>{euro(needed)} al mes</b>.{" "}
        {needed > sum(plan)
          ? "La cantidad supera tus ingresos actuales."
          : diff > 0
            ? "Son " + euro(diff) + " más al mes de lo previsto."
            : "Con tu ritmo actual llegarías a tiempo."}
      </p>
      {diff > 0 && needed <= Math.min(sum(plan), 999999) && (
        <button className="link" onClick={() => apply(needed)}>
          Usar este ahorro antes de la mudanza <ChevronRight />
        </button>
      )}
    </section>
  );
}
function Stress({
  plan,
  home,
  reference,
  m,
}: {
  plan: Plan;
  home: Home;
  reference: number | null;
  m: Forecast;
}) {
  const shocks: [Shock, string][] = [
    ["rent", "Alquiler +10 %"],
    ["income", "Ingresos −10 %"],
    ["bills", "Gastos +100 €"],
  ];
  if (plan.pair && plan.other > 0)
    shocks.push(["other", "Sin segundo ingreso"]);
  const tests = shocks.map(([key, label]) => ({
    key,
    label,
    test: simulate(plan, home, reference, key)!,
  }));
  const scale = Math.max(
    1,
    Math.abs(m.balance),
    ...tests.map(({ test }) => Math.abs(test.balance)),
  );
  return (
    <section className="stress">
      <h3>Si cambia tu situación</h3>
      <small>
        Saldo mensual tras ahorrar. Cada cambio se calcula por separado.
      </small>
      {tests.map(({ key, label, test }) => {
        return (
          <div className="stressItem" key={key}>
            <span>{label}</span>
            <span className="rangeTrack" aria-hidden="true">
              <i
                style={{
                  width:
                    Math.min(50, (50 * Math.abs(test.balance)) / scale) + "%",
                }}
                className={test.balance < 0 ? "loss" : ""}
              />
            </span>
            <b className={test.balance < 0 ? "negative" : ""}>
              {euro(test.balance)}
            </b>
          </div>
        );
      })}
    </section>
  );
}
type Props = {
  files: ReactNode;
  plan: Plan;
  state: MoveState;
  update: (s: MoveState) => void;
  find: Finder;
  lookup: Record<string, Place>;
  size: number;
  editExpenses: () => void;
  editPlan: () => void;
};
function source(t: Place | undefined, size: number) {
  return t?.rent
    ? origin(t) +
        (size || t.reference?.kind === "offer"
          ? " · " + (size || 70) + " m²"
          : "") +
        " · " +
        euro(t.rent)
    : "Sin precio de referencia";
}
function summaryName(t: Place | undefined) {
  return t ? t.name + " · " + territory(t) : "Sin ubicación";
}
function Snapshot({
  home: h,
  place: t,
  plan,
  fund,
  size,
  m,
}: {
  home: Home;
  place?: Place;
  plan: Plan;
  fund: Fund;
  size: number;
  m: Forecast;
}) {
  return (
    <article className="movePrint">
      <div className="brand">
        <MapMark />
        ¿Me puedo independizar?
      </div>
      <h2>Plan de mudanza · {t?.name || "Mi vivienda"}</h2>
      <p>
        {new Date().toLocaleDateString("es-ES")} ·{" "}
        {t ? territory(t) + " " + t.id + " · " : ""}
        {h.price
          ? "Alquiler indicado por ti · " + euro(h.price)
          : source(t, size)}{" "}
        · {h.parts} {h.parts === 1 ? "parte" : "partes"}
      </p>
      <h3>{verdict(m)}</h3>
      <Line label="Ingreso neto del hogar al mes" amount={m.income} />
      <Line label="Tu parte del alquiler" amount={m.ownRent} />
      <Line
        label="Gastos mensuales, incluidos los familiares y extras"
        amount={m.costs}
      />
      <Line label="Ahorro objetivo" amount={plan.save} />
      <Line label="Saldo mensual tras ahorrar" amount={m.balance} />
      <Line
        label={"Alquiler máximo · límite del " + plan.limit + " %"}
        amount={m.limit}
      />
      <Line label="Ingresos netos necesarios" amount={m.needed} />
      <Target m={m} fund={fund} />
      <Line
        label="Ahorro mensual previo a la mudanza"
        amount={fund.monthly ?? plan.save}
      />
      <Line label="Gasto del primer año sin fianza" amount={m.year} />
      <Stress plan={plan} home={h} reference={t?.rent ?? null} m={m} />
      <p>
        Simulación orientativa a precios constantes. Usamos ofertas y fianzas de
        2025 o estimaciones con base de 2024. Ceuta conserva el dato de 2024.
        Confirma los importes del contrato antes de firmar.
      </p>
    </article>
  );
}
export function Moving({
  files,
  plan,
  state,
  update,
  find,
  lookup,
  size,
  editExpenses,
  editPlan,
}: Props) {
  const { home: h, fund: f, list } = state;
  const t = lookup[h.code],
    ref = t?.rent ?? null;
  const m = forecast(plan, h, ref, f);
  const patch = (data: Partial<Home>) =>
    update({ ...state, home: { ...h, ...data } });
  const fund = (data: Partial<Fund>) =>
    update({ ...state, fund: { ...f, ...data } });
  const comparisons = list.map((home) => {
    const place = lookup[home.code];
    return {
      home,
      place,
      result: forecast(plan, home, place?.rent ?? null, f),
    };
  });
  const years = comparisons.flatMap(({ result }) =>
    result ? [result.year] : [],
  );
  const duplicate = list.some((x) =>
    (Object.keys(h) as (keyof Home)[]).every((k) => x[k] === h[k]),
  );
  return (
    <>
      <div className="moving">
        <div className="planStrip">
          <div>
            <small>Ingresos netos</small>
            <b>{euro(sum(plan))}</b>
          </div>
          <button onClick={editExpenses}>
            <span>
              <small>Gastos del hogar</small>
              <b>{euro(plan.expenses + (plan.familyCosts ?? 0))}</b>
            </span>
            <Pencil />
          </button>
          <div>
            <small>Ahorro objetivo</small>
            <b>{euro(plan.save)}</b>
          </div>
          <button onClick={editPlan}>
            Editar presupuesto <ChevronRight />
          </button>
        </div>
        {list.length > 0 && (
          <button
            className="link goCompare"
            onClick={(e) =>
              e.currentTarget
                .closest("dialog")
                ?.querySelector(".shortlist")
                ?.scrollIntoView()
            }
          >
            Ver comparación de viviendas ({list.length}) <ChevronRight />
          </button>
        )}
        <div className="moveGrid">
          <div>
            <h3>La vivienda</h3>
            {t ? (
              <button
                className="editPlace"
                title="Cambiar zona"
                onClick={() => patch({ code: "" })}
              >
                <MapPin />
                <span>
                  {summaryName(t)}
                  <small>{source(t, size)}</small>
                </span>
                <Pencil />
              </button>
            ) : (
              <SearchBox
                find={find}
                pick={(place) => patch({ code: place.id })}
              />
            )}
            <div className="moveFields">
              <Amount
                label="Alquiler del piso"
                value={h.price}
                placeholder={ref ? fmt(ref) : "Ej. 750"}
                set={(price) => patch({ price: price || null })}
              />
              <Choice
                label="Reparto del alquiler"
                value={h.parts}
                set={(parts) => patch({ parts })}
                choices={[
                  [1, "Pago todo"],
                  [2, "Entre 2"],
                  [3, "Entre 3"],
                  [4, "Entre 4"],
                  [5, "Entre 5"],
                  [6, "Entre 6"],
                ]}
              />
            </div>
            {h.price !== null && ref !== null && (
              <button className="link" onClick={() => patch({ price: null })}>
                Usar referencia de {euro(ref)}
              </button>
            )}
            <small>
              {h.parts > 1
                ? "Solo se reparten el alquiler y las garantías. Indica tu parte del resto de gastos."
                : "Puedes escribir el precio de un anuncio o usar la referencia de la zona."}{" "}
              {plan.pair &&
                "Los dos ingresos se cuentan juntos. Si pagáis todo entre ambos, elige «Pago todo»."}
            </small>
            <div className="moveFields">
              <Choice
                label="Fianza y garantías"
                value={h.deposit}
                set={(deposit) => patch({ deposit })}
                choices={[
                  [0, "Sin fianza"],
                  [1, "1 mes"],
                  [2, "2 meses"],
                  [3, "3 meses"],
                ]}
              />
              <Amount
                label="Mudanza y muebles"
                value={h.setup}
                set={(setup) => patch({ setup })}
              />
            </div>
            <Amount
              label="Otros gastos mensuales de este piso"
              value={h.extra}
              set={(extra) => patch({ extra })}
            />
            <small>
              Por ejemplo, transporte o suministros que aún no estén en tu
              presupuesto.
            </small>
            {m && (
              <button
                className="moveJump"
                onClick={(e) =>
                  e.currentTarget
                    .closest(".moveGrid")
                    ?.querySelector(".moveResults")
                    ?.scrollIntoView()
                }
              >
                Ver saldo y entrada · {euro(m.balance)}/mes <ChevronRight />
              </button>
            )}
            <h3>Antes de mudarte</h3>
            <div className="moveFields">
              <Amount
                label="Ahorros disponibles"
                value={f.saved}
                set={(saved) => fund({ saved })}
              />
              <Amount
                label="Ahorro mensual actual"
                value={f.monthly}
                placeholder={fmt(plan.save)}
                clearable
                set={(monthly) => fund({ monthly })}
              />
            </div>
            <small>
              {f.monthly === null ? (
                "Se usa el objetivo de ahorro del presupuesto. Puedes cambiarlo para esta etapa."
              ) : (
                <button
                  className="link"
                  onClick={() => fund({ monthly: null })}
                >
                  Usar el objetivo de {euro(plan.save)} al mes
                </button>
              )}
            </small>
            <Choice
              label="Fondo de emergencia"
              value={f.months}
              set={(months) => fund({ months })}
              choices={[0, 1, 2, 3, 4, 5, 6, 9, 12].map((n) => [
                n,
                n
                  ? n + (n === 1 ? " mes" : " meses") + " de alquiler y gastos"
                  : "Sin reserva",
              ])}
            />
            {m && (
              <Deadline
                m={m}
                fund={f}
                plan={plan}
                apply={(monthly) => fund({ monthly })}
              />
            )}
            <button
              className="link"
              onClick={() => update({ ...state, home: emptyHome })}
            >
              <RotateCcw />
              Nueva vivienda
            </button>
          </div>
          <div className="moveResults">
            {m ? (
              <>
                <Balance m={m} plan={plan} />
                <Target m={m} fund={f} />
                <Stress plan={plan} home={h} reference={ref} m={m} />
                <div className="actions">
                  <button
                    className="primary"
                    disabled={duplicate || list.length >= 3}
                    onClick={(e) => {
                      const dialog = e.currentTarget.closest("dialog");
                      update({ ...state, list: [...list, h] });
                      requestAnimationFrame(() =>
                        dialog
                          ?.querySelector(".shortlist")
                          ?.scrollIntoView({ block: "nearest" }),
                      );
                    }}
                  >
                    <Plus />
                    {duplicate
                      ? "Añadida"
                      : list.length >= 3
                        ? "Lista completa"
                        : "Comparar piso"}
                  </button>
                  <button className="outline" onClick={() => window.print()}>
                    <Printer />
                    Imprimir / PDF
                  </button>
                </div>
              </>
            ) : (
              <div className="moveEmpty">
                <MapPin />
                <h3>
                  {t ? "Falta el precio del alquiler" : "¿Dónde quieres vivir?"}
                </h3>
                <p>
                  Busca una zona o escribe el precio del anuncio para calcular
                  cuánto necesitas y cuándo podrías reunirlo.
                </p>
                <Line
                  label="Tu límite de alquiler al mes"
                  amount={calculate(plan).max}
                />
              </div>
            )}
          </div>
        </div>
        {!!list.length && (
          <section className="shortlist">
            <h3>Comparar viviendas · {list.length} de 3</h3>
            <small>
              Selecciona una para recuperar sus condiciones. Los cálculos se
              actualizan con tu presupuesto, la reserva y las referencias
              activas del mapa.
            </small>
            {years.length > 1 && (
              <p className="yearDiff">
                Diferencia entre el mayor y el menor gasto del primer año{" "}
                <b>{euro(Math.max(...years) - Math.min(...years))}</b>
              </p>
            )}
            {comparisons.map(({ home, place, result: a }, i) => {
              return (
                <div key={i} className="savedHome">
                  <button
                    onClick={(e) => {
                      update({ ...state, home });
                      e.currentTarget.closest("dialog")?.scrollTo(0, 0);
                    }}
                  >
                    <span>
                      {summaryName(place)}
                      <small>
                        {home.price
                          ? "Anuncio · " + euro(home.price)
                          : source(place, size)}{" "}
                        ·{" "}
                        {home.parts === 1
                          ? "Pago todo"
                          : home.parts + " partes"}
                      </small>
                    </span>
                    <span>
                      <small>Saldo mensual</small>
                      {a ? euro(a.balance) : "—"}
                      {a && (
                        <small>
                          {a.within ? "Dentro del límite" : "Fuera del límite"}
                        </small>
                      )}
                    </span>
                    <span>
                      <small>Gasto del primer año</small>
                      {a ? euro(a.year) : "—"}
                    </span>
                    <span>
                      <small>Entrada y reserva</small>
                      {a ? euro(a.target) : "—"}
                    </span>
                    <span>
                      <small>Objetivo</small>
                      {a ? when(a.wait) : "—"}
                    </span>
                  </button>
                  <button
                    className="icon"
                    aria-label={"Quitar vivienda " + (i + 1)}
                    onClick={() =>
                      update({
                        ...state,
                        list: list.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              );
            })}
            <small>
              El gasto del primer año incluye 12 meses de alquiler y gastos más
              la mudanza. Excluye la fianza, el ahorro y la reserva.
            </small>
          </section>
        )}
        {files}
        <small className="moveNote">
          Los datos del plan se borran al recargar la página. El PDF incluye tus
          cifras personales. Las estimaciones suponen precios e ingresos
          constantes.
        </small>
      </div>
      {m && (
        <Snapshot home={h} place={t} plan={plan} fund={f} m={m} size={size} />
      )}
    </>
  );
}
