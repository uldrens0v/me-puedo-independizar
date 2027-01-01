import { BudgetExample } from "./BudgetExample";
import { SpaceCompare } from "./SpaceCompare";
import { ShareZone } from "./ShareZone";
import { Install } from "./Install";
import { Modal } from "./ui";
import { Tools, Shortcuts, type Tool } from "./Tools";
import { Access } from "./Access";
import { Actions, Verdict } from "./Result";
import { Tutorial } from "./Tutorial";
import { RentNote } from "./RentNote";
import { PortalLinks } from "./PortalLinks";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Calculator,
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
  Compass,
  BriefcaseBusiness,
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
import { matchesPlace, territory } from "./territory";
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
const steps = ["Destino", "Alquiler", "Trabajo", "Hogar", "Resultado"];
const starts = ["destinations", "rent", "work", "family", "result"] as const;
type Stage =
  "destinations" | "towns" | "rent" | "work" | "pay" | "family" | "result";
const order = {
  destinations: 0,
  towns: 0,
  rent: 1,
  work: 2,
  pay: 2,
  family: 3,
  result: 4,
};
type Props = {
  data: Data;
  find: Finder;
  plan: Plan;
  profile: PayProfile;
  dark: boolean;
  toggleTheme: () => void;
  leave: () => void;
  offers: () => void;
  files: ReactNode;
  tutorial: boolean;
  hasHome: boolean;
  setTutorial: (enabled: boolean) => void;
  apply: (
    p: PayProfile,
    budget: Plan,
    place: Place,
    target: "map" | "detail" | "near" | "moving",
    price: number | null,
    replaceHome: boolean,
    parts?: number,
  ) => void;
  size: number;
  resize: (area: number) => void;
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
      <small>La suma sustituirá el total anterior.</small>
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
  offers,
  files,
  tutorial,
  hasHome,
  setTutorial,
  apply,
  size,
  resize,
}: Props) {
  const [extra, panel] = useState<"file" | "install" | "example" | null>(null);
  const [demo, showDemo] = useState(false);
  function tryDemo() {
    panel(null);
    showDemo(true);
    openTool("Vivir solo o compartir");
  }
  const [tool, openTool] = useState<Tool | null>(null);
  const [entry] = useState(() => {
    const id = /^#zona=(\d{2}|\d{5})$/.exec(location.hash)?.[1];
    return id
      ? (id.length === 2 ? provinces : towns).find((t) => t.id === id)
      : undefined;
  });
  const [stage, setStage] = useState<Stage>(entry ? "rent" : "destinations");
  const [replaceHome, setReplaceHome] = useState(!hasHome);
  const [editing, setEditing] = useState<{
    price: string;
    custom: boolean;
    size: number;
    placeId?: string;
    fromBoard: boolean;
  } | null>(null);
  const [custom, setCustom] = useState(!!entry && entry.rent === null);
  const [price, setPrice] = useState("");
  const [unemployed, setUnemployed] = useState(false);
  const [tip, setTip] = useState(0);
  const [region, setRegion] = useState("");
  const [placeId, select] = useState<string | undefined>(entry?.id);
  const place = placeId
    ? (placeId.length === 2 ? provinces : towns).find((t) => t.id === placeId)
    : undefined;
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
    if (
      entry &&
      location.hash === "#zona=" + entry.id &&
      /^https?:$/.test(location.protocol)
    ) {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
    }
    setTip(0);
    setEditing(
      stage === "result" && next === "rent"
        ? { price, custom, size, placeId, fromBoard }
        : null,
    );
    setStage(next);
    search("");
    limit(12);
  }
  function choose(t: Place) {
    if (t.id !== placeId) {
      setPrice("");
      setCustom(t.rent == null);
    }
    select(t.id);
    board(local);
    change("rent");
    if (t.id !== placeId) setEditing(null);
  }
  function browse(id: string) {
    setRegion(id);
    change("towns");
  }
  function chooseSize(t: Place, target: number) {
    resize(target);
    setPrice("");
    setCustom(!t.unitRent);
    select(t.id);
    board(false);
    change("rent");
  }
  function back() {
    if (editing) {
      setPrice(editing.price);
      setCustom(editing.custom);
      select(editing.placeId);
      board(editing.fromBoard);
      resize(editing.size);
      change("result");
      return;
    }
    const previous: Record<Stage, Stage> = {
      destinations: "destinations",
      towns: "destinations",
      rent: fromBoard ? "towns" : "destinations",
      work: "rent",
      pay: "work",
      family: unemployed ? "work" : "pay",
      result: "family",
    };
    change(previous[stage]);
  }
  function pick(j?: (typeof jobsList)[number]) {
    setUnemployed(false);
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
          <div className={all ? "gGrid gAll" : "gGrid"}>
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
                  <Postcard id={id} />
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
        <div className="workChoices">
          <button className="gManual" onClick={() => pick()}>
            <Pencil />
            Introducir mi sueldo sin elegir profesión
          </button>
          <button
            className="gManual"
            onClick={() => {
              patch({ job: "", mode: "net", gross: "", net: "0" });
              setUnemployed(true);
              change("family");
            }}
          >
            <BriefcaseBusiness />
            No tengo trabajo
          </button>
        </div>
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
    rent: "¿Cuánto pagarías de alquiler?",
    work: "¿En qué trabajas?",
    pay: "¿Cuánto cobras?",
    family: "¿Cómo es tu hogar?",
    result: `Tu presupuesto en ${place?.name}`,
  };
  const subtitle = {
    destinations: "",
    towns: "Elige un municipio",
    rent: place && territory(place) + " · " + place.name,
    work: "Sueldos brutos anuales en España",
    pay: job ? "" : "Sin sueldo, indica 0 en neto mensual.",
    family: "Datos opcionales",
    result: place
      ? territory(place) + (place.id.length === 5 ? " · " + place.province : "")
      : "",
  };
  const ownRent = custom ? money(Number(price)) : null;
  const rent = ownRent ?? place?.rent;
  const tips: Record<Stage, string> = {
    destinations:
      "Busca tu municipio o elige una provincia en el tablero. Después podrás probar un alquiler y ver anuncios en esa zona.",
    towns: island
      ? "Elige un municipio de la isla para consultar su alquiler."
      : "Elige un municipio o consulta el precio de toda la zona.",
    rent:
      place?.rent == null
        ? "Puedes escribir el precio de un anuncio o seguir sin precio para calcular tu límite."
        : "Usa el precio de la zona o escribe lo que pagarías al mes por el piso que has visto.",
    work: "Elige una profesión para usar la media, escribe tu sueldo o continúa sin trabajo.",
    pay: "Si conoces tu nómina, pulsa «Neto mensual». Con el bruto anual calcularemos cuánto te queda después de impuestos.",
    family: unemployed
      ? "Contamos 0 € de sueldo. Añade el paro u otras ayudas si las recibes y revisa los gastos de ejemplo."
      : "Revisa los gastos y el ahorro de ejemplo. Añade solo los ingresos y ayudas que recibes cada mes.",
    result:
      "Reservamos hasta el " +
      budget.limit +
      " % de tus ingresos para el alquiler, siempre que puedas cubrir los gastos y el ahorro.",
  };
  function finish(target: "map" | "detail" | "near" | "moving", parts = 1) {
    if (place) apply(p, budget, place, target, ownRent, replaceHome, parts);
  }
  function coach(at: number) {
    if (!tutorial || at !== tip) return null;
    const final = stage === "result";
    return (
      <Tutorial
        key={stage + at}
        exit={() => {
          setTutorial(false);
          setTip(0);
          head.current?.focus();
        }}
        focus={at > 0}
        back={
          at > 0
            ? () => {
                setTip(at - 1);
                if (at === 1) head.current?.focus();
              }
            : undefined
        }
        next={
          final
            ? {
                label: [
                  "Ver anuncios",
                  "Revisar el balance",
                  "Explorar el mapa",
                ][at],
                action: () => (at === 2 ? finish("map") : setTip(at + 1)),
              }
            : undefined
        }
      >
        {at === 0
          ? tips[stage]
          : at === 1
            ? "Elige alquilar o comprar. Cada portal abre los anuncios de la zona en otra pestaña."
            : rent == null
              ? "Cuando tengas el precio de un anuncio, vuelve a Alquiler para ver tu saldo."
              : "El saldo es lo que te queda después de pagar el alquiler, cubrir los gastos y apartar el ahorro."}
      </Tutorial>
    );
  }
  return (
    <div className={"app guide" + (dark ? " dark" : "")}>
      <header>
        <b className="brand">
          <MapMark />
          ¿Me puedo independizar?
        </b>
        <div className="gActions">
          <Access
            hideTips={() => {
              setTutorial(false);
              setTip(0);
            }}
          />
          <button aria-label="Cambiar tema" onClick={toggleTheme}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="gExit"
            onClick={stage === "result" && place ? () => finish("map") : leave}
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
                  <button onClick={() => change(starts[i])}>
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
        <h1
          tabIndex={-1}
          ref={head}
          aria-describedby={tutorial && !tip ? "tourTip" : undefined}
        >
          {titles[stage]}
        </h1>
        {subtitle[stage] && <p className="gLead">{subtitle[stage]}</p>}
        {stage === "destinations" && (
          <div className="introLinks">
            {!tutorial && (
              <button
                className="tourStart"
                onClick={() => {
                  setTutorial(true);
                  head.current?.focus();
                }}
              >
                <Compass />
                Ver tutorial
              </button>
            )}
            <button className="tourStart" onClick={() => panel("example")}>
              <Calculator />
              Ver ejemplo
            </button>
          </div>
        )}
        {coach(0)}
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
            {!local && !q && !all && (
              <SpaceCompare
                launch="front"
                find={find}
                towns={towns}
                size={size}
                choose={chooseSize}
              />
            )}
            {options()}
            {!local && !q && !all && (
              <section className="labSection">
                <h2>Simuladores</h2>
                <Shortcuts
                  open={openTool}
                  offers={offers}
                  demo={tryDemo}
                  load={() => panel("file")}
                  install={() => panel("install")}
                />
              </section>
            )}
          </>
        )}
        {stage === "rent" && place && (
          <form
            className="gForm"
            onSubmit={(e) => {
              e.preventDefault();
              if (!custom || (ownRent && ownRent > 0 && ownRent <= 999999))
                change(editing ? "result" : "work");
            }}
          >
            <section className="gBlock rentChoice">
              <div
                className="gSwitch"
                role="group"
                aria-label="Alquiler mensual"
              >
                <button
                  type="button"
                  aria-pressed={!custom}
                  onClick={() => setCustom(false)}
                >
                  {place.rent == null ? "Sin precio" : "Precio de la zona"}
                </button>
                <button
                  type="button"
                  aria-pressed={custom}
                  onClick={() => setCustom(true)}
                >
                  Mi alquiler
                </button>
              </div>
              {custom ? (
                <>
                  <label>
                    Alquiler mensual (€)
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      max="999999"
                      step=".01"
                      required
                      placeholder="Ej. 750"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </label>
                  {place.rent != null && (
                    <small>
                      Referencia de la zona · {euro(place.rent)}/mes
                    </small>
                  )}
                </>
              ) : (
                <>
                  <h2 aria-live="polite">
                    {place.rent == null
                      ? "Sin referencia en esta zona"
                      : euro(place.rent) + " al mes"}
                  </h2>
                  <RentNote place={place} size={size} resize={resize} />
                </>
              )}
            </section>
            <ShareZone key={place.id} id={place.id} />
            <div className="gNext rentNext">
              <button className="gPrimary">
                {editing ? "Actualizar resultado" : "Continuar"} <ArrowRight />
              </button>
            </div>
          </form>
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
                {gross ? "Sueldo bruto anual (€)" : "Lo que cobras al mes (€)"}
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
                  Nómina estimada de 2026. Si tributas en Navarra, País Vasco o
                  un régimen especial, usa tu neto real.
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
                <FamilyFields p={p} patch={patch} />
              </Block>
            )}
            <Block title="Ingresos y ayudas al mes" icon={HeartHandshake}>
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
              <small>Incluye solo las ayudas que cobras aparte.</small>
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
              <small>Evita contar gastos dos veces.</small>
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
              {rent == null ? (
                <h2>Sin precio de alquiler</h2>
              ) : (
                <Verdict plan={budget} rent={rent} />
              )}
              <div className="gAmounts" aria-live="polite">
                <div>
                  Límite recomendado<strong>{euro(b.max)}</strong>
                </div>
                <div>
                  {custom ? "Tu alquiler" : "Alquiler de referencia"}
                  <strong>{rent == null ? "Sin datos" : euro(rent)}</strong>
                </div>
              </div>
              {custom ? (
                <small>
                  {place.rent != null && (
                    <>Referencia de la zona · {euro(place.rent)}/mes. </>
                  )}
                  El mapa muestra precios de zona.
                </small>
              ) : (
                <RentNote place={place} size={size} resize={resize} />
              )}
              {hasHome && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={replaceHome}
                    onChange={(e) => setReplaceHome(e.target.checked)}
                  />{" "}
                  Sustituir la vivienda actual del plan de mudanza
                </label>
              )}
              <button className="rentEdit" onClick={() => change("rent")}>
                <Pencil />
                Cambiar alquiler
              </button>
            </section>
            <SpaceCompare
              launch="result"
              find={find}
              towns={towns}
              initial={[place]}
              limit={b.max}
              size={size}
              choose={chooseSize}
            />
            <Actions
              plan={budget}
              place={place}
              profile={p}
              rent={rent ?? null}
              provinces={provinces}
              launch={finish}
              protectedHome={!replaceHome}
            />
            {coach(1)}
            <PortalLinks key={place.id} place={place} />
            {coach(2)}
            <Block icon={Calculator} title="Simula otros escenarios">
              <Shortcuts open={openTool} compact />
            </Block>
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
                      <dt>Alquiler{b.income > 0 && " · " + b.effort(rent)}</dt>
                      <dd>−{euro(rent)}</dd>
                    </div>
                    <div>
                      <dt>
                        {b.balance(rent) < 0
                          ? "Saldo tras gastos y ahorro"
                          : "Dinero que te queda"}
                      </dt>
                      <dd>{euro(b.balance(rent))}</dd>
                    </div>
                  </>
                )}
              </dl>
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
              <button className="gMore" onClick={() => finish("detail")}>
                <MapPin />
                Ver ficha
              </button>
              <button className="gPrimary" onClick={() => finish("map")}>
                Aplicar al mapa <ArrowRight />
              </button>
            </div>
          </div>
        )}
        {import.meta.env.PROD &&
          !document.getElementById("snapshot") &&
          stage === "destinations" && (
            <a className="provinceIndex" href="./alquiler/">
              Consultar los datos de alquiler por provincia
            </a>
          )}
        <footer>
          <ShieldCheck aria-hidden="true" />
          Tus datos se quedan en este dispositivo.
        </footer>
      </main>
      {extra === "example" && (
        <BudgetExample close={() => panel(null)} tryDemo={tryDemo} />
      )}
      {extra === "file" && (
        <Modal title="Abrir plan" variant="labDialog" close={() => panel(null)}>
          {files}
        </Modal>
      )}
      {extra === "install" && <Install close={() => panel(null)} />}
      {tool && (
        <Tools
          initial={tool}
          plan={
            demo
              ? {
                  salary: 1800,
                  pair: false,
                  other: 0,
                  expenses: 500,
                  save: 200,
                  limit: 30,
                }
              : stage === "result"
                ? budget
                : plan
          }
          saved={demo ? 3100 : 0}
          example={stage !== "result"}
          place={
            demo
              ? towns.find((t) => t.id === "50297")
              : stage === "result"
                ? place
                : undefined
          }
          towns={towns}
          provinces={provinces}
          size={size}
          rent={demo ? 800 : stage === "result" ? rent : null}
          close={() => {
            openTool(null);
            showDemo(false);
          }}
          choose={(t) => {
            openTool(null);
            showDemo(false);
            choose(t);
          }}
        />
      )}
    </div>
  );
}
