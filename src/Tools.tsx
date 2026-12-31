import { FirstYear } from "./FirstYear";
import { RentSplit } from "./RentSplit";
import { forecast, defaultFund, emptyHome } from "./moving";
import { when } from "./moving";
import { useState, useRef, useMemo, type ReactNode } from "react";
import {
  Users,
  UsersRound,
  CalendarRange,
  KeyRound,
  ChartNoAxesCombined,
  ShieldCheck,
  CalendarDays,
  ChartColumn,
  RotateCcw,
  Undo2,
  ArrowRight,
  House,
  BriefcaseBusiness,
  FolderOpen,
  PlayCircle,
  CloudOff,
  EyeOff,
  Eye,
} from "lucide-react";
import { euro, money, fmt, type Plan, type Place } from "./finance";
import { Modal } from "./ui";
import { Observatory } from "./Observatory";
import {
  overview,
  split,
  fairShare,
  forecastYears,
  protection,
  savingsPlan,
  purchase,
  type Household,
} from "./scenarios";
import "./tools.css";

const options = [
  ["Observatorio", ChartColumn, "¿En qué municipios me alcanza?"],
  [
    "Vivir solo o compartir",
    UsersRound,
    "Cuánto te queda si divides el alquiler",
  ],
  [
    "Calendario del primer año",
    CalendarRange,
    "Fianza, imprevistos y saldo mes a mes",
  ],
  ["Vivir en pareja", Users, "Reparto de gastos según los ingresos"],
  [
    "Alquiler a cinco años",
    ChartNoAxesCombined,
    "Cambios en el alquiler y el sueldo",
  ],
  ["Comprar o alquilar", KeyRound, "Hipoteca, gastos y patrimonio"],
  ["Fecha de mudanza", CalendarDays, "Ahorro mensual para llegar a tu meta"],
  ["Si pierdo el trabajo", ShieldCheck, "Cuánto duraría mi reserva"],
] as const;
export type Tool = (typeof options)[number][0];
export function Shortcuts({
  open,
  offers,
  demo,
  load,
  install,
  compact = false,
}: {
  open: (t: Tool) => void;
  offers?: () => void;
  demo?: () => void;
  load?: () => void;
  install?: () => void;
  compact?: boolean;
}) {
  return (
    <section
      className={"labLinks" + (compact ? " labShort" : "")}
      aria-label="Simuladores"
    >
      {options.map(([key, Icon, detail]) => (
        <button key={key} type="button" onClick={() => open(key)}>
          <Icon />
          <span>
            {key}
            {!compact && <small>{detail}</small>}
          </span>
          <ArrowRight />
        </button>
      ))}
      {offers && (
        <button onClick={offers}>
          <BriefcaseBusiness />
          <span>
            Comparar ofertas de trabajo
            <small>Saldo y horas de viaje del primer año</small>
          </span>
          <ArrowRight />
        </button>
      )}
      {demo && (
        <button onClick={demo}>
          <PlayCircle />
          <span>
            Ejemplo de Zaragoza<small>1.800 € netos y 800 € de alquiler</small>
          </span>
          <ArrowRight />
        </button>
      )}
      {load && (
        <button onClick={load}>
          <FolderOpen />
          <span>
            Abrir plan
            <small>Recupera un archivo de la app o la extensión</small>
          </span>
          <ArrowRight />
        </button>
      )}
      {install && (
        <button onClick={install}>
          <CloudOff />
          <span>
            Usar sin conexión<small>Mapa y calculadora sin internet</small>
          </span>
          <ArrowRight />
        </button>
      )}
    </section>
  );
}

function defaults(h: Household, saved: number) {
  return {
    ...h,
    share: 50,
    people: 2,
    calendarParts: 1,
    guarantees: 1,
    reserve: saved,
    benefit: 0,
    duration: 6,
    setup: 0,
    months: 3,
    monthly: -1,
    age: 25,
    targetAge: 28,
    price: 200000,
    down: 20,
    fees: 10,
    interest: 3,
    term: 25,
    upkeep: 125,
    rise: 3,
    appreciation: 0,
    raise: 2,
    inflation: 2,
    years: 10,
  };
}
type Inputs = ReturnType<typeof defaults>;
function Value({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="labValue">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}
function Major({
  label,
  children,
  sub,
}: {
  label: string;
  children: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="labHero" role="status">
      <span>{label}</span>
      <strong>{children}</strong>
      {sub && <span>{sub}</span>}
    </div>
  );
}
type Props = {
  initial: Tool;
  plan: Plan;
  place?: Place;
  rent?: number | null;
  towns: Place[];
  provinces: Place[];
  saved?: number;
  size: number;
  close: () => void;
  choose: (t: Place) => void;
  example?: boolean;
};
export function Tools({
  initial,
  plan,
  place,
  rent,
  towns,
  provinces,
  saved = 0,
  size,
  close,
  choose,
  example = false,
}: Props) {
  const [tab, go] = useState<Tool>(initial);
  const [draft, setDraft] = useState<{
    key: keyof Inputs;
    value: string;
  } | null>(null);
  const preset = useMemo(
    () =>
      defaults(
        {
          first: plan.salary,
          second: plan.pair ? plan.other : 0,
          benefits: plan.benefits ?? 0,
          costs: money(plan.expenses + (plan.familyCosts ?? 0)),
          saving: plan.save,
          rent: rent ?? 800,
          limit: plan.limit,
        },
        saved,
      ),
    [plan, rent, saved],
  );
  const [h, update] = useState(preset);
  const [prior, remember] = useState<Inputs[]>([]);
  const [expanded, expand] = useState(
    () => !window.matchMedia("(max-width: 850px)").matches,
  );
  const monthly = h.monthly === -1 ? h.saving : h.monthly;
  const [privateMode, mask] = useState(false);
  const [mode, setMode] = useState("fair");
  const edits = useRef<Inputs | null>(null);
  function commit(before: Inputs) {
    remember((prev) => [...prev.slice(-19), before]);
  }
  function field(
    key: keyof Inputs,
    label: string,
    max = 999999,
    min = 0,
    whole = false,
  ) {
    return (
      <label>
        {label}
        <input
          type="number"
          step={whole ? 1 : 0.01}
          inputMode={whole ? "numeric" : "decimal"}
          min={min}
          max={max}
          value={
            draft?.key === key
              ? draft.value
              : key === "monthly"
                ? monthly
                : h[key]
          }
          onFocus={() => (edits.current = h)}
          onChange={(e) => {
            const v = e.currentTarget.valueAsNumber;
            setDraft({ key, value: e.target.value });
            const number = Number.isFinite(v)
              ? Math.min(max, Math.max(min, v))
              : min;
            update({ ...h, [key]: whole ? Math.trunc(number) : money(number) });
          }}
          onBlur={(e) => {
            const val = Math.min(
              max,
              Math.max(min, e.currentTarget.value === "" ? min : h[key]),
            );
            if (edits.current && edits.current[key] !== val)
              commit(edits.current);
            setDraft(null);
            edits.current = null;
          }}
        />
      </label>
    );
  }
  const { earnings, budget, balance } = overview(h);
  const projection = forecastYears(h, h.rise, h.raise, h.inflation);
  const trouble = projection.find((y) => y.balance < 0);
  const share =
    mode === "equal" ? 0.5 : mode === "fair" ? fairShare(h) : h.share / 100;
  const parts = split(h, share);
  const emergency = protection(h, h.reserve, h.benefit, h.duration);
  const moving = savingsPlan(
    h,
    h.reserve,
    monthly,
    h.setup,
    h.months,
    h.age,
    h.targetAge,
  );
  const buy = purchase(h, h, h.years);
  const postPurchase = money(
    earnings - h.costs - h.saving - buy.payment - h.upkeep,
  );
  const budgetPlan = {
    salary: h.first,
    pair: h.second > 0,
    other: h.second,
    benefits: h.benefits,
    expenses: h.costs,
    save: h.saving,
    limit: h.limit,
  };
  const calendar = forecast(
    budgetPlan,
    {
      ...emptyHome,
      parts: h.calendarParts,
      deposit: h.guarantees,
      setup: h.setup,
    },
    h.rent,
    defaultFund,
  );
  const isObs = tab === "Observatorio";
  return (
    <Modal title="Simuladores" variant="labDialog" close={close}>
      <div className="labActions labChoose">
        <select
          aria-label="Simulador"
          value={tab}
          onChange={(e) => go(e.target.value as Tool)}
        >
          {options.map(([key]) => (
            <option key={key}>{key}</option>
          ))}
        </select>
        <button
          title="Deshacer cambio"
          aria-label="Deshacer cambio"
          disabled={!prior.length && draft === null}
          onClick={() => {
            if (!prior.length) return;
            update(prior.at(-1)!);
            remember(prior.slice(0, -1));
          }}
        >
          <Undo2 />
        </button>
        <button
          title="Restablecer importes"
          aria-label="Restablecer importes"
          onClick={() => {
            commit(h);
            update(preset);
          }}
        >
          <RotateCcw />
        </button>
        <button
          aria-pressed={privateMode}
          aria-label="Ocultar sueldos"
          title="Ocultar sueldos"
          onClick={() => mask(!privateMode)}
        >
          {privateMode ? <Eye /> : <EyeOff />}
        </button>
      </div>
      <div className="labLayout">
        <div className="labLeft">
          <button
            type="button"
            aria-expanded={expanded}
            className="labEdit"
            onClick={() => expand(!expanded)}
          >
            <House />
            <span>
              Presupuesto{" "}
              {example
                ? place
                  ? "de ejemplo en " + place.name
                  : "de ejemplo"
                : place
                  ? "en " + place.name
                  : "del hogar"}
            </span>
            <strong>{expanded ? "Plegar" : "Editar"}</strong>
          </button>
          {expanded && (
            <>
              {privateMode ? (
                <p>Sueldos y ayudas ocultos. Los resultados siguen visibles.</p>
              ) : (
                <div className="labFields">
                  {field("first", "Tu neto al mes (€)")}
                  {field("second", "Segundo neto (€)")}
                  {field("benefits", "Ayudas del hogar (€)")}
                </div>
              )}
              <div className="labFields">
                {!isObs && field("rent", "Alquiler total (€)")}
                {field("costs", "Otros gastos (€)")}
                {field("saving", "Ahorro al mes (€)")}
                {field("limit", "Límite de alquiler (%)", 100, 1, true)}
              </div>
              {!example && !isObs && rent == null && (
                <small>
                  Alquiler de ejemplo de 800 €. Sustitúyelo por tu referencia.
                </small>
              )}
            </>
          )}
          <Value label="Alquiler máximo">{euro(budget.max)}</Value>
          {!isObs && (
            <Value
              label={
                tab === "Vivir solo o compartir"
                  ? "Saldo sin compartir"
                  : "Saldo mensual"
              }
            >
              {euro(
                tab === "Calendario del primer año" && calendar
                  ? calendar.balance
                  : balance,
              )}
            </Value>
          )}
          {expanded && (
            <p>
              Importes mensuales del hogar. Los cambios solo se usan en esta
              ventana.
            </p>
          )}
        </div>
        <div className="labRight" key={tab}>
          <h3>{tab}</h3>
          {isObs && (
            <Observatory
              towns={towns}
              provinces={provinces}
              size={size}
              cap={budget.max}
              initialZone={place?.id.slice(0, 2) ?? ""}
              choose={choose}
            />
          )}
          {tab === "Vivir solo o compartir" && (
            <>
              <RentSplit
                plan={budgetPlan}
                rent={h.rent}
                parts={h.people}
                change={(people) => {
                  commit(h);
                  update({ ...h, people });
                }}
              />
              <button
                className="outline"
                onClick={() => {
                  commit(h);
                  update({ ...h, calendarParts: h.people });
                  go("Calendario del primer año");
                }}
              >
                Ver el primer año entre {h.people}
                <ArrowRight />
              </button>
            </>
          )}
          {tab === "Calendario del primer año" && (
            <>
              <div className="labFields">
                {field("reserve", "Ahorros al firmar (€)", 9999999)}
                {field("calendarParts", "Personas que pagan", 6, 1, true)}
                {field("guarantees", "Meses de garantía", 6, 0, true)}
                {field("setup", "Tu coste de mudanza (€)")}
              </div>
              {calendar ? (
                <FirstYear m={calendar} saved={h.reserve} />
              ) : (
                <p>Indica el alquiler para ver el calendario.</p>
              )}
            </>
          )}
          {tab === "Vivir en pareja" && (
            <>
              <label>
                Cómo repartir
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="fair">Según los sueldos</option>
                  <option value="equal">A partes iguales</option>
                  <option value="custom">Porcentaje personalizado</option>
                </select>
              </label>
              {mode === "custom" && field("share", "Tu porcentaje (%)", 100)}
              <Major
                label="Tu parte del presupuesto"
                sub={
                  fmt(share * 100) +
                  " % para ti · " +
                  fmt((1 - share) * 100) +
                  " % para la otra persona"
                }
              >
                {euro(parts[0].amount)}
              </Major>
              <p>
                Del alquiler, los gastos y el ahorro restamos las ayudas
                comunes. Un importe negativo indica un excedente a repartir.
              </p>
              {!h.second && (
                <p>Añade un segundo neto si la otra persona cobra un sueldo.</p>
              )}
              {!h.first && !h.second && mode === "fair" && (
                <p>Sin sueldos, usamos mitades.</p>
              )}
              <div className="labMeter">
                <i style={{ width: share * 100 + "%" }} />
              </div>
              {parts.map((p, i) => (
                <div key={i}>
                  <Value label={i ? "Aporta la otra persona" : "Aportas tú"}>
                    {euro(p.amount)}
                  </Value>
                  <Value label={i ? "Su saldo" : "Tu saldo"}>
                    {euro(p.remaining)}
                  </Value>
                </div>
              ))}
              {parts.some((p) => p.remaining < 0) && (
                <p role="status">
                  Con este reparto al menos una persona no cubre su parte.
                </p>
              )}
            </>
          )}
          {tab === "Alquiler a cinco años" && (
            <>
              <div className="labFields">
                {field("rise", "Alquiler anual (%)", 30, -20)}
                {field("raise", "Sueldos anuales (%)", 30, -20)}
                {field("inflation", "Otros gastos (%)", 30, -20)}
              </div>
              <Major
                label="Saldo mensual dentro de cinco años"
                sub={
                  trouble
                    ? trouble.year
                      ? "Primer déficit en el año " + trouble.year
                      : "Ya hay déficit hoy"
                    : "Mantienes el ahorro cada año"
                }
              >
                {euro(projection[5].balance)}
              </Major>
              <table>
                <thead>
                  <tr>
                    <th>Año</th>
                    <th>Alquiler</th>
                    <th>Esfuerzo</th>
                    <th>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {projection.map((y) => (
                    <tr key={y.year}>
                      <th>{y.year || "Hoy"}</th>
                      <td>{euro(y.rent)}</td>
                      <td>{y.effort}</td>
                      <td className={y.balance < 0 ? "negative" : ""}>
                        {euro(y.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Value label="Diferencia acumulada frente al alquiler fijo">
                {euro(projection[5].extra)}
              </Value>
              <p>
                Hipótesis de variación anual compuesta. Ayudas y objetivo de
                ahorro fijos. Comprueba los límites de actualización de tu
                contrato.
              </p>
            </>
          )}
          {tab === "Si pierdo el trabajo" && (
            <>
              <div className="labFields">
                {field("reserve", "Ahorros líquidos (€)", 9999999)}
                {field("benefit", "Nuevo paro neto (€)")}
                {field("duration", "Meses de prestación", 48, 0, true)}
              </div>
              <Major label="Tiempo con los gastos cubiertos">
                {emergency.months === null
                  ? "Sin usar la reserva"
                  : emergency.months + " meses completos"}
              </Major>
              <Value label="Déficit al acabar la prestación">
                {euro(emergency.gap)}/mes
              </Value>
              <Value label="Te falta para cubrir seis meses">
                {euro(emergency.need)}
              </Value>
              <p>
                Retiramos tu primer sueldo y pausamos el ahorro. Mantenemos el
                segundo sueldo y las ayudas. No sumes dos veces el paro. El
                excedente temporal no aumenta la reserva.
              </p>
            </>
          )}
          {tab === "Fecha de mudanza" && (
            <>
              <div className="labFields">
                {field("reserve", "Ya ahorrado (€)", 9999999)}
                {field("monthly", "Ahorro antes de mudarte (€)")}
                {field("setup", "Mudanza y muebles (€)")}
                {field("months", "Meses de reserva", 36, 0, true)}
                {field("age", "Edad actual", 110, 0, true)}
                {field("targetAge", "Edad objetivo", 110, 1, true)}
              </div>
              <Major
                label="Para reunir el dinero de entrada"
                sub={
                  "Objetivo " +
                  euro(moving.goal) +
                  " · Faltan " +
                  euro(moving.gap)
                }
              >
                {moving.wait === 0
                  ? "Ya lo tienes"
                  : moving.wait === null
                    ? "Indica un ahorro mensual"
                    : moving.wait + " meses · " + when(moving.wait)}
              </Major>
              {moving.perMonth == null ? (
                <p>Elige una edad objetivo superior a la actual.</p>
              ) : (
                <Value
                  label={"Ahorro mensual para mudarte a los " + h.targetAge}
                >
                  {euro(moving.perMonth)}
                </Value>
              )}
              <p>
                Primer mes, un mes de fianza, mudanza y una reserva de alquiler
                y gastos. Contamos años completos desde hoy.{" "}
                {balance < 0
                  ? "Revisa el déficit mensual antes de mudarte."
                  : ""}
              </p>
            </>
          )}
          {tab === "Comprar o alquilar" && (
            <>
              <div className="labFields">
                {field("price", "Precio de compra (€)", 9999999, 1)}
                {field("down", "Entrada (%)", 100)}
                {field("fees", "Impuestos y gastos (%)", 40)}
                {field("interest", "TIN fijo (%)", 30)}
                {field("term", "Plazo en años", 50, 1, true)}
                {field("upkeep", "Gasto mensual de propietario (€)")}
                {field("rise", "Subida anual del alquiler (%)", 30, -20)}
                {field("appreciation", "Valor de la casa (% anual)", 30, -20)}
                {field("years", "Años a comparar", 50, 1, true)}
                {field("reserve", "Ahorros líquidos (€)", 9999999)}
              </div>
              <Major
                label={
                  "Coste neto tras " +
                  h.years +
                  (h.years === 1 ? " año" : " años")
                }
                sub={
                  buy.firstCheaper
                    ? "Primer año en que comprar cuesta menos · " +
                      buy.firstCheaper
                    : "La compra no resulta más barata en este plazo."
                }
              >
                {buy.difference === 0
                  ? "Mismo coste"
                  : (buy.difference > 0 ? "Comprar" : "Alquilar") +
                    " cuesta " +
                    euro(Math.abs(buy.difference)) +
                    " menos"}
              </Major>
              <Value label="Entrada e impuestos">{euro(buy.entry)}</Value>
              <Value
                label={
                  h.reserve >= buy.entry
                    ? "Ahorros tras la entrada"
                    : "Falta para la entrada y gastos"
                }
              >
                {euro(Math.abs(h.reserve - buy.entry))}
              </Value>
              <Value label="Cuota fija mensual">{euro(buy.payment)}</Value>
              <Value label="Saldo al mes al comprar">
                {euro(postPurchase)}
              </Value>
              {postPurchase < 0 && (
                <p className="negative">
                  La cuota y los gastos de propiedad dejan un déficit mensual
                  con este objetivo de ahorro.
                </p>
              )}
              <Value label="Alquiler acumulado">{euro(buy.renting)}</Value>
              <Value label="Coste neto de comprar">{euro(buy.cost)}</Value>
              <Value label="Intereses pagados">{euro(buy.interest)}</Value>
              <Value label="Deuda pendiente">{euro(buy.debt)}</Value>
              <Value label="Valor de la vivienda menos deuda">
                {euro(buy.equity)}
              </Value>
              <details className="workDetail">
                <summary>Comparar costes año a año</summary>
                <table>
                  <caption>Coste neto acumulado</caption>
                  <thead>
                    <tr>
                      <th>Año</th>
                      <th>Alquilar</th>
                      <th>Comprar</th>
                      <th>Deuda</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buy.history.map((y) => (
                      <tr key={y.year}>
                        <th scope="row">{y.year}</th>
                        <td>{euro(y.renting)}</td>
                        <td>{euro(y.cost)}</td>
                        <td>{euro(y.debt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <p>
                Hipoteca fija con cuotas constantes. El coste neto suma
                intereses, impuestos, gastos de compra y propiedad, y resta la
                revalorización. La entrada y el principal amortizado forman
                patrimonio. Sin rentabilidad alternativa del ahorro, costes de
                venta ni fiscalidad futura. Ajusta las hipótesis a tu caso.
              </p>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
