import { Tools, type Tool } from "./Tools";
import { Access, Preferences, settings } from "./Access";
import { firstVisit, visitKey } from "./visit";
import { MapTour, tourPages } from "./Tutorial";
import { currentRents } from "./rents";
import { HousingSearch } from "./PortalLinks";
import { PlanFiles } from "./PlanFiles";
import type { MoveState } from "./planFile";
import { Moving, Expenses } from "./Moving";
import { defaultFund, emptyHome, spendingTotal, type Spending } from "./moving";
import { Salary, jobsList } from "./Salary";
import { defaultsPay, type PayProfile } from "./payroll";
import { Directory, type DirectoryState } from "./Directory";
import { territorialSearch, withCoverage, territory } from "./territory";
import { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Calculator,
  BriefcaseBusiness,
  Map as MapIcon,
  ChartNoAxesColumn,
  ArrowLeftRight,
  Bookmark,
  Moon,
  Sun,
  CircleHelp,
  House,
  Ruler,
} from "lucide-react";
import { MapMark } from "./Print";
import "./style.css";
import "./views.css";
import "./salary.css";
import { Guide } from "./Guide";
import {
  type Data,
  type Place,
  initial,
  calculate,
  validData,
  fmt,
} from "./finance";
import { Modal, SearchBox, Slider } from "./ui";
import { Jobs, examples } from "./Jobs";
import { Atlas } from "./Atlas";
import { BudgetPanel, Scenario } from "./Budget";
import {
  Comparison,
  Detail,
  Ranking,
  defaults,
  type Context,
} from "./Insights";

const emptyMove: MoveState = { home: emptyHome, fund: defaultFund, list: [] };
type Page =
  | "Plan de mudanza"
  | "Desglosar gastos"
  | "Profesión y sueldo neto"
  | "Ofertas"
  | "Explorar"
  | "Directorio"
  | "Ranking"
  | "Comparar"
  | "Guardados"
  | "Metodología"
  | "Detalle"
  | "Simular una subida salarial"
  | "Tipo de alquiler";
const tabs = [
  ["Explorar", MapIcon],
  ["Ranking", ChartNoAxesColumn],
  ["Comparar", ArrowLeftRight],
  ["Ofertas", BriefcaseBusiness],
  ["Guardados", Bookmark],
] as const;
function stored(key: string) {
  try {
    return localStorage.getItem("viveaqui." + key);
  } catch {
    return null;
  }
}
function persist(key: string, value: string) {
  try {
    localStorage.setItem("viveaqui." + key, value);
    return true;
  } catch {
    return false;
  }
}
function readSaved() {
  try {
    const values = JSON.parse(stored("favorites") || "[]");
    return Array.isArray(values)
      ? values.filter((id) => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}
function App({ raw, first }: { raw: Data; first: boolean }) {
  const [tutorial, setTutorial] = useState(first);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [originalSize, setOriginalSize] = useState(0);
  const [tool, openTool] = useState<Tool | null>(null);
  const [guided, setGuided] = useState(true);
  const [move, setMove] = useState<MoveState>(emptyMove);
  const [spending, setSpending] = useState<Spending | null>(null);
  const [allAreas, setAllAreas] = useState(true);
  const [directories, setDirectories] = useState<DirectoryState[]>([]);
  const [profile, setProfile] = useState<PayProfile>(defaultsPay);
  const [jobs, setJobs] = useState(examples);
  const [plan, update] = useState(initial),
    [size, setSize] = useState(0),
    [area, setArea] = useState(70);
  const [dark, setDark] = useState(() => stored("theme") === "dark"),
    [wide, expand] = useState(false),
    [panel, showPanel] = useState(false);
  const [history, navigate] = useState<Page[]>([]),
    [detail, show] = useState<string[]>([]),
    [marker, mark] = useState("");
  const [ids, save] = useState<string[]>(() =>
    readSaved().filter((id) =>
      [...raw.towns, ...raw.provinces].some((t) => t.id === id),
    ),
  );
  const [local, setLocal] = useState(true),
    [compared, setCompared] = useState<string[]>([]);
  const [filters, updateFilters] = useState(defaults);
  function resize(value: number) {
    setSize(value);
    setArea(value || 70);
  }
  const data = useMemo(
    () => withCoverage(currentRents(raw, size), allAreas),
    [raw, size, allAreas],
  );
  const { towns, provinces } = data;
  const get = useMemo(
    () => Object.fromEntries([...towns, ...provinces].map((t) => [t.id, t])),
    [data],
  );
  const priced = useMemo(
    () => towns.filter((t) => t.rent !== null && !t.proxy),
    [towns],
  );
  const find = useMemo(
    () => territorialSearch([...towns, ...provinces]),
    [data],
  );
  const b = useMemo(() => calculate(plan), [plan]);
  const page = history.at(-1) ?? "Explorar",
    chosen = get[detail.at(-1) ?? ""];
  function go(p: Page = "Explorar") {
    setTourStep(null);
    navigate(p === "Explorar" ? [] : [p]);
    show([]);
    setDirectories([]);
    showPanel(false);
  }
  function advance(step: number) {
    const target = tourPages[step];
    go(target?.[0]);
    if (target) setTourStep(step);
  }
  useEffect(() => {
    if (tourStep !== null && (page !== tourPages[tourStep][0] || panel))
      setTourStep(null);
  }, [page, panel, tourStep]);
  const tour =
    tourStep !== null && page === tourPages[tourStep][0] && !panel ? (
      <MapTour
        key={tourStep}
        step={tourStep}
        advance={advance}
        exit={() => setTourStep(null)}
      />
    ) : null;
  function select(t: Place) {
    show([...detail, t.id]);
    navigate([...history, "Detalle"]);
  }
  function back() {
    if (page === "Detalle") show(detail.slice(0, -1));
    if (page === "Directorio") setDirectories(directories.slice(0, -1));
    navigate(history.slice(0, -1));
  }
  function toggle(id: string) {
    const updated = ids.includes(id)
      ? ids.filter((i) => i !== id)
      : [...ids, id];
    save(updated);
    setLocal(persist("favorites", JSON.stringify(updated)));
  }
  function directory(id = "") {
    setDirectories([...directories, { id, query: "", limit: 40 }]);
    navigate([...history, "Directorio"]);
  }
  function locate(t: Place) {
    mark(t.id);
    go();
  }
  function openMoving(place?: Place, price?: number, sqm?: number) {
    if (place)
      setMove({
        ...move,
        home: { ...emptyHome, code: place.id, price: price ?? null, sqm },
      });
    navigate([...history, "Plan de mudanza"]);
    showPanel(false);
  }
  function expenses() {
    navigate([...history, "Desglosar gastos"]);
  }
  const ctx: Context = {
    openMoving,
    radius: (p) => {
      updateFilters({
        ...defaults,
        center: p.id,
        order: "near",
        localOnly: true,
        expanded: true,
      });
      go("Ranking");
    },
    provinces,
    directory,
    find,
    towns,
    b,
    size,
    resize,
    select,
    locate,
    ids,
    toggle,
    compared: compared.map((id) => get[id]),
    compare: (places) => {
      setCompared(places.map((t) => t.id));
      go("Comparar");
    },
  };
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !document.querySelector("dialog[open]") &&
        page === "Explorar" &&
        !tool
      ) {
        showPanel(false);
        expand(false);
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [page, tool]);
  function toggleTheme() {
    persist("theme", dark ? "light" : "dark");
    setDark(!dark);
  }
  const files = (
    <PlanFiles
      current={{ move, plan, spending, allAreas, size }}
      places={get}
      restore={(snapshot) => {
        setGuided(false);
        setTutorial(false);
        setSpending(snapshot.spending);
        update(snapshot.plan);
        setProfile({
          ...defaultsPay,
          mode: "net",
          net: String(snapshot.plan.salary),
          extra: snapshot.plan.familyCosts ?? 0,
        });
        setSize(snapshot.size);
        setArea(snapshot.size || 70);
        setAllAreas(snapshot.allAreas);
        setMove(snapshot.move);
        navigate(["Plan de mudanza"]);
        show([]);
        setDirectories([]);
      }}
    />
  );
  if (guided)
    return (
      <Guide
        files={files}
        data={data}
        resize={resize}
        find={find}
        profile={profile}
        plan={plan}
        size={size}
        dark={dark}
        toggleTheme={toggleTheme}
        hasHome={move.home !== emptyHome}
        tutorial={tutorial}
        setTutorial={setTutorial}
        offers={() => {
          setTutorial(false);
          setGuided(false);
          go("Ofertas");
        }}
        leave={() => {
          resize(originalSize);
          setTutorial(false);
          setGuided(false);
        }}
        apply={(p, budget, place, target, price, replaceHome, parts = 1) => {
          setProfile(p);
          if (budget.expenses !== plan.expenses) setSpending(null);
          update(budget);
          mark(place.id);
          if (replaceHome)
            setMove({
              ...move,
              home: { ...emptyHome, code: place.id, price, parts },
            });
          if (tutorial && target === "map") advance(0);
          setTutorial(false);
          setGuided(false);
          if (target === "detail") select(place);
          if (target === "moving") go("Plan de mudanza");
          if (target === "near") {
            const town = place.id.length === 5;
            updateFilters({
              ...defaults,
              localOnly: true,
              affordable: true,
              expanded: true,
              center: town ? place.id : "",
              province: town ? "" : place.name,
              order: town ? "near" : "low",
            });
            go("Ranking");
          }
        }}
      />
    );
  return (
    <div
      className={
        "app " +
        (dark ? "dark " : "") +
        (wide ? "wide " : "") +
        (panel ? "open" : "")
      }
    >
      <header>
        <button
          className="brand"
          title="Volver a la guía"
          aria-label="Volver a la guía de ¿Me puedo independizar?"
          onClick={() => {
            go();
            expand(false);
            setOriginalSize(size);
            setGuided(true);
          }}
        >
          <MapMark />
          ¿Me puedo independizar?
        </button>
        <nav aria-label="Navegación principal">
          {tabs.map(([title, Icon]) => (
            <button
              key={title}
              className={title === page ? "active" : ""}
              onClick={() => {
                updateFilters(defaults);
                go(title);
              }}
            >
              <Icon />
              {title}
              {title === "Comparar" && !!compared.length && (
                <sup>{compared.length}</sup>
              )}
              {title === "Guardados" && !!ids.length && <sup>{ids.length}</sup>}
            </button>
          ))}
        </nav>
        <div className="headActions">
          <Access
            directory={() => directory()}
            hideTips={() => setTourStep(null)}
          />
          <button
            className="mobile payShortcut"
            title="Calcular sueldo neto"
            aria-label="Calcular sueldo neto"
            onClick={() => go("Profesión y sueldo neto")}
          >
            <Calculator />
          </button>
          <button
            aria-label="Metodología"
            title="Metodología"
            onClick={() => go("Metodología")}
          >
            <CircleHelp />
            <span>Metodología</span>
          </button>
          <button
            aria-label="Cambiar tema"
            className="theme"
            onClick={toggleTheme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      {page === "Explorar" && tour}
      <main>
        <BudgetPanel
          plan={plan}
          update={(next) => {
            if (next === initial) {
              setProfile(defaultsPay);
              setSpending(null);
              setMove(emptyMove);
            } else if (next.expenses !== plan.expenses) setSpending(null);
            else if (next.salary !== plan.salary)
              setProfile({
                ...profile,
                job: "",
                mode: "net",
                net: String(next.salary),
                gross: "",
              });
            update(next);
          }}
          expenses={expenses}
          itemized={!!spending}
          ordinary={
            profile.mode === "gross" &&
            profile.payCount === 14 &&
            profile.ordinaryOnly
          }
          tools={() => openTool("Observatorio")}
          moving={() => openMoving()}
          profession={jobsList.find((j) => j.id === profile.job)?.name}
          openSalary={() => go("Profesión y sueldo neto")}
          b={b}
          priced={priced}
          size={size}
          close={() => showPanel(false)}
          methods={() => go("Metodología")}
          ranking={() => {
            updateFilters({ ...defaults, affordable: true, localOnly: true });
            go("Ranking");
          }}
          simulate={() => go("Simular una subida salarial")}
        />
        <Atlas
          allAreas={allAreas}
          setAllAreas={setAllAreas}
          data={data}
          b={b}
          wide={wide}
          expand={() => expand(!wide)}
          openPanel={() => showPanel(true)}
          select={select}
          focus={get[marker]}
          clear={() => mark("")}
          search={
            page === "Explorar" ? (
              <SearchBox
                find={find}
                pick={select}
                directory={() => directory()}
              />
            ) : null
          }
          size={size}
          openSize={() => go("Tipo de alquiler")}
        />
      </main>
      {tool && (
        <Tools
          initial={tool}
          plan={plan}
          saved={move.fund.saved}
          place={get[move.home.code || marker]}
          rent={move.home.price ?? get[move.home.code || marker]?.rent}
          towns={towns}
          provinces={provinces}
          size={size}
          close={() => openTool(null)}
          choose={(t) => {
            openTool(null);
            select(t);
          }}
        />
      )}
      {page !== "Explorar" && (
        <Modal
          key={page + history.length}
          title={
            page === "Ofertas"
              ? "Comparar ofertas de trabajo"
              : page === "Detalle"
                ? territory(chosen)
                : page
          }
          close={() => go()}
          back={history.length > 1 ? back : undefined}
          variant={
            page === "Plan de mudanza"
              ? "moveModal"
              : page === "Comparar" ||
                  page === "Ofertas" ||
                  page === "Profesión y sueldo neto"
                ? "compareModal"
                : page === "Detalle"
                  ? "detailModal"
                  : ""
          }
        >
          {tour}
          {!local && (
            <p role="status">
              No se puede guardar en este navegador. La lista solo durará esta
              sesión.
            </p>
          )}
          {page === "Plan de mudanza" && (
            <Moving
              files={files}
              state={move}
              update={setMove}
              plan={plan}
              find={find}
              lookup={get}
              size={size}
              editExpenses={expenses}
              editPlan={() => {
                go();
                expand(false);
                showPanel(window.matchMedia("(max-width: 850px)").matches);
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLInputElement>("aside input")
                    ?.focus(),
                );
              }}
            />
          )}
          {page === "Desglosar gastos" && (
            <Expenses
              plan={plan}
              current={spending}
              apply={(rows) => {
                setSpending(rows);
                update({ ...plan, expenses: spendingTotal(rows) });
                back();
              }}
            />
          )}
          {page === "Profesión y sueldo neto" && (
            <Salary
              profile={profile}
              plan={plan}
              find={find}
              apply={(values, net, place) => {
                setProfile(values);
                update({ ...plan, salary: net, familyCosts: values.extra });
                if (place) {
                  show([place.id]);
                  navigate(["Detalle"]);
                } else go();
              }}
            />
          )}
          {page === "Directorio" && (
            <Directory
              data={data}
              b={b}
              initial={directories.at(-1)!}
              select={(place, state) => {
                setDirectories([...directories.slice(0, -1), state]);
                select(place);
              }}
              locate={locate}
            />
          )}
          {page === "Detalle" && (
            <Detail key={chosen.id} p={chosen} ctx={ctx} />
          )}
          {page === "Ofertas" && (
            <Jobs
              size={size}
              jobs={jobs}
              update={setJobs}
              find={find}
              lookup={get}
            />
          )}
          {page === "Comparar" && <Comparison ctx={ctx} />}
          {(page === "Ranking" || page === "Guardados") && (
            <Ranking
              ctx={ctx}
              f={filters}
              update={updateFilters}
              saved={page === "Guardados"}
              provinces={provinces}
            />
          )}
          {page === "Simular una subida salarial" && (
            <Scenario
              plan={plan}
              priced={priced}
              apply={(salary) => {
                setProfile({
                  ...profile,
                  job: "",
                  mode: "net",
                  net: String(salary),
                  gross: "",
                });
                update({ ...plan, salary });
                go();
              }}
            />
          )}
          {page === "Tipo de alquiler" && (
            <>
              <p>
                Elige qué precios se utilizan en el mapa, el ranking y las
                comparaciones.
              </p>
              <button
                className="choice"
                aria-pressed={!size}
                onClick={() => {
                  setSize(0);
                  go();
                }}
              >
                <House />
                <span>
                  Alquiler de referencia
                  <small>
                    Oferta para 70 m² cuando existe. En otras zonas usamos
                    contratos o estimaciones identificadas en la ficha.
                  </small>
                </span>
              </button>
              <div className="summary">
                <div className="between">
                  <h3>
                    <Ruler /> Estimar por superficie
                  </h3>
                  <strong>{area} m²</strong>
                </div>
                <Slider
                  title="Superficie del piso"
                  n={area}
                  set={setArea}
                  min={30}
                  max={150}
                  step={5}
                  unit="m²"
                />
                <p>
                  Usamos la oferta de diciembre de 2025 o una estimación con el
                  precio por m² de 2024 y la variación provincial. Se excluyen
                  las medias de contratos sin superficie.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    setSize(area);
                    go();
                  }}
                >
                  Aplicar {area} m²
                </button>
              </div>
            </>
          )}
          {page === "Metodología" && (
            <>
              <h3>Cómo estimamos el alquiler en 2025</h3>
              <p>
                Usamos el precio anunciado por m² de diciembre de 2025 del{" "}
                <a
                  href="https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/report/2025/"
                  target="_blank"
                  rel="noreferrer"
                >
                  informe de Idealista
                </a>{" "}
                y de sus series municipales. Lo multiplicamos por 70 m² o por la
                superficie que elijas. Es un precio de oferta. El contrato puede
                cerrarse por otro importe.
              </p>
              <p>
                En Cataluña, si falta el precio anunciado y no has fijado una
                superficie, usamos la media mensual de contratos con fianza de
                enero a diciembre de 2025 de{" "}
                <a
                  href="https://analisi.transparenciacatalunya.cat/d/qww9-bvhh"
                  target="_blank"
                  rel="noreferrer"
                >
                  INCASÒL
                </a>
                . Un tramo sin media exacta solo se muestra como información.
              </p>
              <h3>Alquiler por metro cuadrado</h3>
              <p>
                Elige <b>€/m²</b> para comparar el alquiler mensual de zonas
                distintas. Hay 276 municipios con oferta local, 2.278 con una
                estimación marcada con ≈ y uno con datos de 2024. En los demás,
                «prov.» y las rayas indican la referencia provincial.
              </p>
              <p>
                Las fianzas de INCASÒL no indican los metros del piso. Por eso
                un municipio puede tener una media mensual propia y usar una
                referencia distinta por m².
              </p>
              <h3>Si falta un precio local de 2025</h3>
              <p>
                Si hay una cifra municipal de 2024, estimamos su evolución con
                la variación interanual de la oferta provincial a diciembre de
                2025. El punto de partida es{" "}
                <a
                  href="https://github.com/albaaa1998-ui/Mapa-alquiler-espana/tree/1a8baff9da3dd518236e4e11349eef537ffeb55b"
                  target="_blank"
                  rel="noreferrer"
                >
                  SERPAVI 2024
                </a>{" "}
                o, en su defecto, una media mensual de INCASÒL de 2024. Un
                municipio puede evolucionar de forma distinta a su provincia.
                Ceuta conserva su referencia histórica.
              </p>
              <p>
                El cálculo actual incluye {fmt(priced.length)} de{" "}
                {fmt(towns.length)} municipios con base local, incluidas las
                estimaciones. El rayado indica que usamos el precio de oferta de
                la provincia para la superficie indicada. Puedes desmarcar la
                casilla de referencia provincial para dejar esas zonas en gris.
                El recuento de asequibilidad y la simulación salarial excluyen
                esas sustituciones.
              </p>
              <p>
                Población del{" "}
                <a href="https://www.ine.es/jaxiT3/Tabla.htm?t=29005">
                  padrón del INE de 2024
                </a>
                . Cartografía de{" "}
                <a
                  href="https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units/local-administrative-units"
                  target="_blank"
                  rel="noreferrer"
                >
                  Eurostat GISCO LAU 2024
                </a>
                . © EuroGeographics por los límites administrativos. Uso no
                comercial. Fondo de Natural Earth. Canarias se representa
                desplazada y a otra escala. Las distancias se calculan sobre
                coordenadas geográficas aproximadas entre centroides, sin
                considerar carreteras ni barreras naturales.
              </p>
              <h3>Precios de municipios cercanos</h3>
              <p>
                Si falta el precio local, también mostramos la mediana de tres a
                cinco estimaciones cercanas con base SERPAVI de la misma
                provincia, a un máximo de 30 km. El presupuesto no filtra la
                muestra y el resultado no modifica el mapa.
              </p>
              <h3>Cómo se calcula el presupuesto</h3>
              <p>
                El alquiler máximo es el menor entre el {plan.limit}% de los
                ingresos netos conjuntos y lo que queda tras gastos y ahorro.
                Nunca se muestra un máximo negativo. Si no queda suficiente para
                cubrir el alquiler, se marca en rojo.
              </p>
              <p>
                Verde hasta el {plan.limit}%, amarillo hasta el {plan.limit + 5}
                %, naranja hasta el {plan.limit + 10}% y rojo por encima. El
                esfuerzo es el alquiler dividido entre los ingresos. Los
                ingresos necesarios cubren ambos límites y se redondean al euro
                superior.
              </p>
              <h3>Plan de mudanza</h3>
              <p>
                La entrada suma el primer mes, la fianza, las garantías y la
                mudanza. Añadimos una reserva opcional para cubrir meses
                completos de gastos y alquiler. La fecha solo indica cuándo
                reunirías ese dinero. Comprueba también el saldo mensual. Ajusta
                la fianza a tu contrato.
              </p>
              <p>
                Al compartir se redondea tu parte del alquiler al céntimo
                superior. El resto de los importes son los de tu hogar. Los
                gastos anuales se dividen entre doce y se redondean al céntimo
                superior. Las simulaciones de cambios son supuestos
                independientes.
              </p>
              <h3>Tu privacidad</h3>
              <p>
                El navegador recuerda las preferencias de accesibilidad, el
                tema, los favoritos y si has visto el tutorial. En Cloudflare
                consulta la IP pública en este mismo dominio y guarda hasta doce
                códigos locales para reconocer las redes recientes. La app no
                guarda la IP en claro ni envía tus cálculos. Los informes PDF,
                los archivos de plan y los PNG pueden revelar información sobre
                tu presupuesto. El CSV contiene únicamente datos geográficos y
                de alquiler del conjunto filtrado.
              </p>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(<p role="status">Cargando el mapa…</p>);
async function start() {
  try {
    const embedded = document.getElementById("snapshot");
    const disabled = settings().skip;
    const network = disabled ? null : visitKey();
    const data: Data = embedded
      ? JSON.parse(embedded.textContent!)
      : await (await fetch("./map.json")).json();
    if (!validData(data)) throw new Error("Invalid map data");
    const first = !disabled && firstVisit(await network);
    root.render(
      <HousingSearch>
        <Preferences>
          <App raw={data} first={first} />
        </Preferences>
      </HousingSearch>,
    );
  } catch {
    root.render(
      <button className="primary" onClick={() => location.reload()}>
        No se pudo cargar el mapa. Reintentar
      </button>,
    );
  }
}
start();

if (
  import.meta.env.PROD &&
  !document.getElementById("snapshot") &&
  "serviceWorker" in navigator &&
  window.isSecureContext
) {
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => {
      /* Private browsing may disable application caching. */
    });
}
