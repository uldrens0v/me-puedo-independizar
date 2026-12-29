import { PortalLinks } from "./PortalLinks";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Moon,
  Sun,
  Search,
  X,
  Pencil,
  ShieldCheck,
  Wallet,
  HeartHandshake,
  House,
  Users,
  type LucideIcon,
} from "lucide-react";
import { MapMark } from "./Print";
import { Postcard } from "./Postcards";
import { JobIcon } from "./JobIcon";
import {
  calculate,
  euro,
  money,
  norm,
  type Data,
  type Place,
  type Plan,
} from "./finance";
import { matchesPlace, origin, territory } from "./territory";
import { FamilyFields, jobsList, salaryEstimate, sectors } from "./Salary";
import type { PayProfile } from "./payroll";
import type { Finder } from "./ui";
import "./guide.css";

const featured = ["28", "08", "46", "41", "29", "48", "gc", "50"];
const islandCodes = new Set(
  "35001 35002 35005 35006 35008 35009 35011 35012 35013 35016 35019 35020 35021 35022 35023 35025 35026 35027 35031 35032 35033".split(
    " ",
  ),
);
const popular = [
  "profesor",
  "camarero",
  "programador",
  "enfermero",
  "fontanero",
  "mecanico",
  "dependiente",
  "cocinero",
  "electricista",
  "conductor",
  "pescadero",
  "administrativo",
].map((id) => jobsList.find((j) => j.id === id)!);
const steps = ["Destino", "Trabajo", "Hogar", "Resultado"];
type Stage = "destinations" | "towns" | "work" | "pay" | "family" | "result";
const order = {
  destinations: 0,
  towns: 0,
  work: 1,
  pay: 1,
  family: 2,
  result: 3,
};
type Props = {
  data: Data;
  find: Finder;
  plan: Plan;
  profile: PayProfile;
  dark: boolean;
  toggleTheme: () => void;
  leave: () => void;
  apply: (
    p: PayProfile,
    budget: Plan,
    place: Place,
    showDetails: boolean,
  ) => void;
  size: number;
};

function FinderField({
  label,
  value,
  update,
  enter,
}: {
  label: string;
  value: string;
  update: (q: string) => void;
  enter: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="gFind">
      <Search aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        autoComplete="off"
        aria-label={label}
        placeholder={label.replace(
          "provincia, municipio o código INE",
          "provincia o municipio",
        )}
        value={value}
        onChange={(e) => update(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) enter();
        }}
      />
      {value && (
        <button
          aria-label="Borrar búsqueda"
          onClick={() => {
            update("");
            ref.current?.focus();
          }}
        >
          <X />
        </button>
      )}
    </div>
  );
}
function Amount({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        max="999999"
        step=".01"
        placeholder="0"
        value={value || ""}
        onChange={(e) =>
          onChange(money(Math.max(0, Math.min(+e.target.value, 999999))))
        }
      />
    </label>
  );
}
const aidNames = [
  "Ingreso mínimo vital (€)",
  "Complemento de infancia (€)",
  "Ayuda de alquiler (€)",
  "Discapacidad o dependencia (€)",
  "Prestación de desempleo (€)",
  "Otras ayudas (€)",
];
function AidCalculator({
  amounts,
  edit,
  apply,
}: {
  amounts: number[];
  edit: (items: number[]) => void;
  apply: (total: number) => void;
}) {
  const total = money(amounts.reduce((sum, n) => sum + n, 0));
  const box = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={box} className="gAid">
      <summary>Sumar varias ayudas</summary>
      <p>
        Indica lo que recibes al mes. Si el ingreso mínimo vital ya incluye el
        complemento de infancia, cuéntalo una sola vez.
      </p>
      <div className="payFields">
        {aidNames.map((name, i) => (
          <Amount
            key={name}
            label={name}
            value={amounts[i]}
            onChange={(value) =>
              edit(amounts.map((n, k) => (i === k ? value : n)))
            }
          />
        ))}
      </div>
      <small>
        Al aplicar la suma se sustituye el total de ayudas anterior. No se
        comprueba si cumples los requisitos.
      </small>
      {total > 999999 ? (
        <p role="alert">La suma supera el límite de 999.999 € al mes.</p>
      ) : (
        <button
          className="gMore"
          type="button"
          onClick={() => {
            apply(total);
            if (box.current) {
              box.current.open = false;
              box.current.querySelector("summary")?.focus();
            }
          }}
        >
          Usar suma de {euro(total)}
        </button>
      )}
    </details>
  );
}
function Block({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="gBlock">
      <h2>
        <Icon aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}
function reference(j: (typeof jobsList)[number]) {
  return j.annual ? "Media del puesto" : "Media del grupo INE";
}
export function Guide({
  data: { provinces, towns },
  find,
  plan,
  profile,
  dark,
  toggleTheme,
  leave,
  apply,
  size,
}: Props) {
  const [stage, setStage] = useState<Stage>("destinations");
  const [region, setRegion] = useState("");
  const [place, select] = useState<Place>();
  const [query, search] = useState("");
  const [all, showAll] = useState(false);
  const [sector, filter] = useState("");
  const [count, limit] = useState(12);
  const [p, set] = useState(profile);
  const [draft, update] = useState(plan);
  const [aid, editAid] = useState<number[]>(() => aidNames.map(() => 0));
  const [fromBoard, board] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const index = order[stage];
  const patch = (delta: Partial<PayProfile>) => set({ ...p, ...delta });
  const gross = p.mode === "gross";
  const { net, valid: hasSalary, ordinary, pay } = salaryEstimate(p);
  const valid = hasSalary || (!gross && p.net !== "" && Number(p.net) === 0);
  const budget = { ...draft, salary: valid ? net : 0, familyCosts: p.extra };
  const b = calculate(budget);
  const job = jobsList.find((j) => j.id === p.job);
  const area = provinces.find((a) => a.id === region);
  const island = region === "gc";
  const local = stage === "towns";
  const areaName = island ? "Gran Canaria" : area?.name;
  const q = norm(query);
  const grouped = useMemo(
    () =>
      !region
        ? []
        : towns
            .filter((t) =>
              region === "gc" ? islandCodes.has(t.id) : t.id.startsWith(region),
            )
            .sort((a, b) => b.pop - a.pop),
    [towns, region],
  );
  const matches =
    index !== 0
      ? []
      : local
        ? grouped.filter((t) => matchesPlace(t, q))
        : find(query);
  const regions = all
    ? [...provinces]
        .sort((a, b) => a.name.localeCompare(b.name, "es"))
        .map((a) => a.id)
    : featured;
  const jobs =
    stage !== "work"
      ? []
      : sector || q || count > 12
        ? jobsList.filter(
            (j) =>
              (!sector || j.sector === sector) &&
              q.split(/\s+/).every((w) => j.key.includes(w)),
          )
        : popular;
  const islandMatch = !local && q.length >= 3 && "gran canaria".startsWith(q);
  const grid = useRef<HTMLDivElement>(null);
  const firstNew = useRef(-1);
  function showMore(next: number, first = count) {
    firstNew.current = first;
    limit(next);
  }
  useLayoutEffect(() => {
    if (firstNew.current < 0) return;
    (
      grid.current?.children[firstNew.current] as HTMLButtonElement | undefined
    )?.focus();
    firstNew.current = -1;
  }, [count]);
  function change(next: Stage) {
    setStage(next);
    search("");
    limit(12);
  }
  function choose(t: Place) {
    select(t);
    board(local);
    change("work");
  }
  function browse(id: string) {
    setRegion(id);
    change("towns");
  }
  function back() {
    change(
      stage === "result"
        ? "family"
        : stage === "family"
          ? "pay"
          : stage === "pay"
            ? "work"
            : stage === "work" && fromBoard
              ? "towns"
              : "destinations",
    );
  }
  function pick(j?: (typeof jobsList)[number]) {
    if (j && p.job !== j.id)
      patch({ mode: "gross", gross: String(j.ref), net: "", job: j.id });
    if (!j && p.job) patch({ job: "", gross: "", net: "", mode: "net" });
    if (!j && !p.job && !p.gross && !p.net) patch({ mode: "net" });
    change("pay");
  }
  function setQuery(value: string) {
    search(value);
    limit(12);
  }
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    head.current?.focus({ preventScroll: true });
  }, [stage]);
  function options() {
    return (
      <>
        {!local && !q ? (
          <div className={all ? "gGrid compact" : "gGrid"}>
            {regions.map((id) => {
              const a = provinces.find((t) => t.id === id);
              const name =
                (
                  {
                    gc: "Gran Canaria",
                    "46": "Valencia",
                    "48": "Bizkaia",
                  } as Record<string, string>
                )[id] ?? a!.name;
              return (
                <button key={id} onClick={() => browse(id)}>
                  {!all && <Postcard id={id} />}
                  <span className="gCaption">
                    <span>
                      {name}
                      <small>
                        {id === "gc" ? "Isla · Las Palmas" : territory(a!)}
                      </small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div role="status" className="gStatus">
              {!matches.length && !islandMatch
                ? "Sin coincidencias. Prueba otro nombre o código INE."
                : q
                  ? `${matches.length + Number(islandMatch)} resultados`
                  : `${grouped.length} municipios`}
            </div>
            {local && area && !q && (
              <button className="gProvince" onClick={() => choose(area)}>
                <MapIcon /> Usar{" "}
                {territory(area) === "Provincia"
                  ? "toda la provincia"
                  : "toda la ciudad"}{" "}
                <ChevronRight />
              </button>
            )}
            <div ref={grid} className="gGrid compact">
              {islandMatch && (
                <button onClick={() => browse("gc")}>
                  <span className="gCaption">
                    <span>
                      Gran Canaria<small>Isla · Las Palmas</small>
                    </span>
                    <ChevronRight />
                  </span>
                </button>
              )}
              {matches.slice(0, count).map((t) => (
                <button key={t.id} onClick={() => choose(t)}>
                  <span className="gCaption">
                    <span>
                      {t.name}
                      <small>
                        {local
                          ? "INE " + t.id
                          : territory(t) +
                            (t.id.length === 5
                              ? " · " + t.province + " · " + t.id
                              : "")}
                      </small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
            {matches.length > count && (
              <button className="gMore" onClick={() => showMore(count + 24)}>
                Ver más municipios
              </button>
            )}
          </>
        )}
        {!local && !q && (
          <button
            className="gMore"
            aria-expanded={all}
            onClick={() => {
              showAll(!all);
              window.scrollTo(0, 0);
              head.current?.focus({ preventScroll: true });
            }}
          >
            <LayoutGrid />
            {all ? "Ver destinos destacados" : "Ver todas las provincias"}
          </button>
        )}
      </>
    );
  }
  function jobBoard() {
    return (
      <>
        <div className="gFilter">
          <FinderField
            label="Buscar profesión"
            value={query}
            update={setQuery}
            enter={() => jobs[0] && pick(jobs[0])}
          />
          <select
            aria-label="Sector profesional"
            value={sector}
            onChange={(e) => {
              filter(e.target.value);
              setQuery("");
            }}
          >
            <option value="">Todos los sectores</option>
            {sectors.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button className="gManual" onClick={() => pick()}>
          <Pencil />
          Introducir mi sueldo sin elegir profesión
        </button>
        <div role="status" className="gStatus">
          {(sector || q) &&
            (jobs.length
              ? jobs.length + " resultados"
              : "No hay coincidencias. Puedes introducir tu sueldo directamente.")}
        </div>
        <div ref={grid} className="gGrid gJobs">
          {jobs.slice(0, count).map((j) => (
            <button key={j.id} onClick={() => pick(j)}>
              <JobIcon job={j} />
              <span>
                {j.name}
                <strong>{euro(j.ref)}/año</strong>
                <small>{reference(j)}</small>
              </span>
            </button>
          ))}
        </div>
        {jobs.length > count ? (
          <button className="gMore" onClick={() => showMore(count + 24)}>
            Ver más profesiones
          </button>
        ) : !q && !sector && count === 12 ? (
          <button className="gMore" onClick={() => showMore(24, 0)}>
            Ver las {jobsList.length} profesiones
          </button>
        ) : null}
      </>
    );
  }
  const titles: Record<Stage, ReactNode> = {
    destinations: (
      <>
        ¿Dónde quieres{" "}
        <span>
          vivir
          <svg
            aria-hidden="true"
            viewBox="0 0 124 12"
            preserveAspectRatio="none"
          >
            <path
              fill="currentColor"
              d="M1 8Q53-5 119 4Q126 6 120 8Q54 5 4 12Q0 12 1 8Z"
            />
          </svg>
        </span>
        ?
      </>
    ),
    towns: areaName,
    work: "¿En qué trabajas?",
    pay: "¿Cuánto cobras?",
    family: "¿Cómo es tu hogar?",
    result: `Tu presupuesto en ${place?.name}`,
  };
  const subtitle = {
    destinations:
      "Elige una zona para calcular cuánto podrías pagar de alquiler.",
    towns: island
      ? "Elige un municipio de la isla."
      : "Elige un municipio o usa la referencia de toda la zona.",
    work: "Elige una profesión para ver su sueldo bruto medio en España. Podrás ajustarlo después.",
    pay: job
      ? "Usa la referencia de tu profesión o escribe el importe de tu nómina."
      : "Elige el tipo de sueldo. Si solo recibes ayudas, pon 0 en neto mensual.",
    family:
      "Estas preguntas son opcionales. Puedes dejar los valores de ejemplo y ajustarlos después.",
    result: place
      ? territory(place) + (place.id.length === 5 ? " · " + place.province : "")
      : "",
  };
  const rent = place?.rent;
  return (
    <div className={"app guide" + (dark ? " dark" : "")}>
      <header>
        <b className="brand">
          <MapMark />
          ¿Me puedo independizar?
        </b>
        <div className="gActions">
          <button aria-label="Cambiar tema" onClick={toggleTheme}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="gExit"
            onClick={
              stage === "result" && place
                ? () => apply(p, budget, place, false)
                : leave
            }
            aria-label="Ir al mapa"
            title={
              stage === "result"
                ? "Aplicar al mapa"
                : "Ir al mapa sin aplicar los cambios"
            }
          >
            <MapIcon />
            <span>Ir al mapa</span>
          </button>
        </div>
      </header>
      <main>
        <div className="gProgress">
          {stage !== "destinations" && (
            <button className="gBack" aria-label="Atrás" onClick={back}>
              <ArrowLeft />
              <span>Atrás</span>
            </button>
          )}
          <ol aria-label="Progreso">
            {steps.map((s, i) => (
              <li
                key={s}
                aria-current={i === index ? "step" : undefined}
                className={i <= index ? "reached" : ""}
              >
                {i < index ? (
                  <button
                    onClick={() =>
                      change((["destinations", "work", "family"] as const)[i])
                    }
                  >
                    <i>
                      <Check />
                    </i>
                    {s}
                  </button>
                ) : (
                  <span>
                    <i>{i + 1}</i>
                    {s}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        <h1 tabIndex={-1} ref={head}>
          {titles[stage]}
        </h1>
        <p className="gLead">{subtitle[stage]}</p>
        {index === 0 && (
          <>
            <FinderField
              label={
                local
                  ? "Buscar municipio o código INE"
                  : "Buscar provincia, municipio o código INE"
              }
              value={query}
              update={setQuery}
              enter={() => {
                if (q === "gran canaria" && islandMatch) browse("gc");
                else if (q && matches[0]) choose(matches[0]);
              }}
            />
            {options()}
          </>
        )}
        {stage === "work" && jobBoard()}
        {stage === "pay" && (
          <form
            className="gForm"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) change("family");
            }}
          >
            <Block title={job?.name ?? "Tu sueldo"} icon={Wallet}>
              {job && (
                <div className="gJob">
                  <JobIcon job={job} />
                  <div>
                    <strong>{euro(job.ref)} brutos al año</strong>
                    <small>
                      {reference(job)} ·{" "}
                      {job.annual ? "Indeed España" : "INE 2024"}
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ mode: "gross", gross: String(job.ref) })
                    }
                  >
                    Usar media
                  </button>
                </div>
              )}
              <div className="gSwitch">
                {(["gross", "net"] as const).map((mode) => (
                  <button
                    type="button"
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
                  required
                  type="number"
                  inputMode="decimal"
                  min={gross ? ".01" : "0"}
                  max={gross ? 1000000 : 999999}
                  step=".01"
                  placeholder={gross ? "Ej. 28000" : "Ej. 1800"}
                  value={p[p.mode]}
                  onChange={(e) => patch({ [p.mode]: e.target.value })}
                />
              </label>
              <small>
                {gross
                  ? "Incluye todas las pagas antes de impuestos."
                  : "Divide lo que recibes al año entre 12, incluidas las pagas extra."}
              </small>
              {gross && (
                <p>
                  Estimación de nómina de 2026 para el régimen general en
                  territorio común. Si tributas en Navarra o País Vasco, o
                  tienes un régimen especial, usa tu neto real.
                </p>
              )}
              {p[p.mode] && !valid && (
                <p role="alert">
                  Revisa la cantidad o introduce tu sueldo neto mensual.
                </p>
              )}
            </Block>
            <div className="gNext">
              <span role="status">
                {valid && (
                  <>
                    {gross ? "Neto estimado" : "Neto mensual"}{" "}
                    <b>{euro(net)}</b>
                    {ordinary ? " sin extras" : ""}
                  </>
                )}
              </span>
              <button className="gPrimary" disabled={!valid}>
                Continuar <ArrowRight />
              </button>
            </div>
          </form>
        )}
        {stage === "family" && (
          <form
            className="gForm"
            onSubmit={(e) => {
              e.preventDefault();
              change("result");
            }}
          >
            {gross && (
              <Block title="Familia y discapacidad" icon={Users}>
                <p>
                  Estos datos afectan a la retención de IRPF. Si prefieres
                  omitirlos, deja los valores iniciales.
                </p>
                <FamilyFields p={p} patch={patch} />
              </Block>
            )}
            <Block title="Ingresos y ayudas al mes" icon={HeartHandshake}>
              {!gross && (
                <p>
                  Con el sueldo neto ya indicado, no necesitamos datos de hijos
                  ni discapacidad para calcular impuestos.
                </p>
              )}
              <div className="payFields">
                <Amount
                  label="Segundo ingreso neto (€)"
                  value={draft.pair ? draft.other : 0}
                  onChange={(other) =>
                    update({ ...draft, other, pair: other > 0 })
                  }
                />
                <Amount
                  label="Ayudas mensuales (€)"
                  value={draft.benefits ?? 0}
                  onChange={(benefits) => update({ ...draft, benefits })}
                />
              </div>
              <small>
                Suma solo ayudas que ya cobras y que no estén incluidas en tus
                ingresos, como el ingreso mínimo vital, el complemento de ayuda
                para la infancia o una ayuda al alquiler.
              </small>
              <AidCalculator
                amounts={aid}
                edit={editAid}
                apply={(benefits) => update({ ...draft, benefits })}
              />
            </Block>
            <Block title="Gastos y ahorro al mes" icon={House}>
              <div className="payFields">
                <Amount
                  label="Gastos sin alquiler (€)"
                  value={draft.expenses}
                  onChange={(expenses) => update({ ...draft, expenses })}
                />
                <Amount
                  label="Ahorro objetivo (€)"
                  value={draft.save}
                  onChange={(save) => update({ ...draft, save })}
                />
              </div>
              <Amount
                label="Gastos familiares adicionales (€)"
                value={p.extra}
                onChange={(extra) => patch({ extra })}
              />
              <small>
                Incluye aquí solo los gastos que no hayas contado arriba.
              </small>
            </Block>
            <div className="gNext">
              <span role="status">
                Ingresos del hogar <b>{euro(b.income)}/mes</b>
              </span>
              <button className="gPrimary">
                Ver resultado <ArrowRight />
              </button>
            </div>
          </form>
        )}
        {stage === "result" && place && (
          <div className="gForm">
            <section className="gAnswer">
              <h2>
                {rent == null
                  ? "Falta una referencia de alquiler"
                  : b.level(rent) === 0
                    ? "El alquiler encaja en tu presupuesto"
                    : "El alquiler supera tu límite"}
              </h2>
              <div className="gAmounts">
                <div>
                  Tu alquiler máximo<strong>{euro(b.max)}</strong>
                </div>
                <div>
                  Alquiler de referencia
                  <strong>{rent == null ? "Sin datos" : euro(rent)}</strong>
                </div>
              </div>
              {rent != null && (
                <p>
                  {rent > b.max
                    ? `Supera tu máximo en ${euro(rent - b.max)} al mes.`
                    : `Queda un margen de ${euro(b.max - rent)} hasta tu límite.`}{" "}
                  {b.income > 0 && (
                    <>El alquiler supone el {b.effort(rent)} de los ingresos.</>
                  )}
                </p>
              )}
              <small>
                {origin(place)} · {size ? size + " m² · " : ""}Datos de 2024.
                {place.proxy
                  ? " Usamos el dato de la provincia porque falta el municipal."
                  : ""}{" "}
                Comprueba el precio de los anuncios actuales.
              </small>
            </section>
            <PortalLinks key={place.id} place={place} />
            <Block title="Balance mensual" icon={Wallet}>
              <dl>
                <div>
                  <dt>
                    {gross ? "Sueldo neto estimado" : "Sueldo neto"}
                    {ordinary ? " sin extras" : ""}
                  </dt>
                  <dd>{euro(net)}</dd>
                </div>
                {draft.pair && (
                  <div>
                    <dt>Segundo ingreso</dt>
                    <dd>{euro(draft.other)}</dd>
                  </div>
                )}
                {!!draft.benefits && (
                  <div>
                    <dt>Ayudas</dt>
                    <dd>{euro(draft.benefits)}</dd>
                  </div>
                )}
                <div>
                  <dt>Gastos sin alquiler</dt>
                  <dd>−{euro(draft.expenses + p.extra)}</dd>
                </div>
                <div>
                  <dt>Ahorro</dt>
                  <dd>−{euro(draft.save)}</dd>
                </div>
                {rent != null && (
                  <>
                    <div>
                      <dt>Alquiler</dt>
                      <dd>−{euro(rent)}</dd>
                    </div>
                    <div>
                      <dt>Saldo tras ahorrar</dt>
                      <dd>{euro(b.balance(rent))}</dd>
                    </div>
                  </>
                )}
              </dl>
              <small>
                El máximo es el menor entre el {draft.limit} % de tus ingresos y
                lo que queda tras gastos y ahorro, con un mínimo de 0 €.
              </small>
              {pay && (
                <small>
                  IRPF estimado del {pay.rate.toLocaleString("es-ES")} %.{" "}
                  {ordinary
                    ? "Nómina ordinaria."
                    : "Neto anual dividido entre 12."}
                </small>
              )}
            </Block>
            <div className="gNext">
              <button
                className="gMore"
                onClick={() => apply(p, budget, place, true)}
              >
                <MapPin />
                Ver ficha
              </button>
              <button
                className="gPrimary"
                onClick={() => apply(p, budget, place, false)}
              >
                Aplicar al mapa <ArrowRight />
              </button>
            </div>
          </div>
        )}
        <footer>
          <ShieldCheck aria-hidden="true" />
          Tus respuestas se procesan solo en este dispositivo.
        </footer>
      </main>
    </div>
  );
}
