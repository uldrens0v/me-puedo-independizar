import { useState } from "react";
import {
  ArrowUpRight,
  CircleCheck,
  CircleAlert,
  House,
  MapPinned,
} from "lucide-react";
import { sum, euro, money, type Place, type Plan } from "./finance";
import { emptyHome, simulate } from "./moving";
import type { PayProfile } from "./payroll";
import { grossEstimate, personalTarget } from "./advice";
import regions from "./aidRegions.json";
import "./result.css";

export function Verdict({ plan, rent }: { plan: Plan; rent: number }) {
  const m = simulate(plan, emptyHome, rent)!;
  const verdict =
    m.beforeSaving < 0
      ? "Los ingresos no cubren tus gastos"
      : m.balance < 0
        ? "Puedes pagar el piso, pero ahorrarías menos"
        : !m.within
          ? "Puedes pagarlo, pero superas tu límite"
          : m.balance === 0
            ? "Llegas justo a fin de mes"
            : "Sí, entra en tu presupuesto";
  const Icon = m.within && m.balance > 0 ? CircleCheck : CircleAlert;
  const amounts = [
    ["Alquiler", rent],
    ["Otros gastos", m.costs],
    ["Ahorro previsto", plan.save],
    ["Disponible", Math.max(0, m.balance)],
  ] as const;
  const total = amounts.reduce((sum, [, n]) => sum + n, 0);
  return (
    <div className="verdict">
      <div aria-live="polite">
        <h2>
          <Icon aria-hidden="true" />
          {verdict}
        </h2>
        <div className="figure">
          {m.balance < 0 ? "Te faltan" : "Te quedan"}{" "}
          <strong>{euro(Math.abs(m.balance))}</strong> al mes
        </div>
        <div>
          {m.balance < 0
            ? "Para cubrir los gastos y el ahorro previsto."
            : "Después de pagar los gastos y apartar el ahorro."}
        </div>
      </div>
      {m.beforeSaving < 0 && plan.save > 0 && (
        <div>Incluso sin ahorrar, te faltarían {euro(-m.beforeSaving)}.</div>
      )}
      <div className="costBar" aria-hidden="true">
        {amounts.map(([name, v], i) => (
          <span
            key={name}
            className={"slice" + i}
            style={{ width: (100 * v) / total + "%" }}
          />
        ))}
      </div>
      <div className="costKey">
        {amounts.map(([name, v], i) => (
          <span key={name}>
            <i aria-hidden="true" className={"slice" + i} />
            {name} <b>{euro(v)}</b>
          </span>
        ))}
      </div>
      <div className="rentShare">
        {m.income > 0
          ? "El alquiler supone el " + m.effort + " de tus ingresos."
          : "No has indicado ingresos."}{" "}
        {m.gap > 0
          ? euro(m.gap) + " por encima de tu límite."
          : m.limit === rent
            ? "Justo en tu límite."
            : euro(m.limit - rent) + " de margen hasta tu límite."}
      </div>
    </div>
  );
}

function Grants({
  place,
  profile,
  plan,
  provinces,
}: {
  place: Place;
  profile: PayProfile;
  plan: Plan;
  provinces: Place[];
}) {
  const [region, change] = useState(
    regions.find((r) => r.codes.includes(place.id.slice(0, 2)))!,
  );
  const [age, setAge] = useState("");
  const [kids, setKids] = useState(profile.children > 0);
  const [members, setMembers] = useState(
    Math.min(5, 1 + Number(plan.pair) + profile.children),
  );
  const baseline = [0, 733.6, 953.68, 1173.76, 1393.84, 1613.92][members];
  const [disability, setDisability] = useState(profile.disability !== "none");
  const young = Number(age) >= 18 && Number(age) <= 35;
  const link = (url: string, title: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {title}
      <ArrowUpRight aria-label="Nueva pestaña" />
    </a>
  );
  return (
    <details className="grants">
      <summary>Consultar ayudas en {region.name}</summary>
      <svg viewBox="-75 -80 1150 930" aria-hidden="true" className="aidMap">
        {provinces.map((p) => (
          <path
            key={p.id}
            stroke="var(--bg)"
            strokeWidth={2}
            d={p.d}
            fill={region.codes.includes(p.id) ? "var(--accent)" : "var(--bar)"}
            onClick={() => change(regions.find((r) => r.codes.includes(p.id))!)}
          />
        ))}
      </svg>
      <div className="payFields">
        <label>
          Comunidad o ciudad
          <select
            value={region.name}
            onChange={(e) =>
              change(regions.find((r) => r.name === e.target.value)!)
            }
          >
            {regions.map((r) => (
              <option key={r.name}>{r.name}</option>
            ))}
          </select>
        </label>
        <label>
          Edad (opcional)
          <input
            value={age}
            type="number"
            min="0"
            max="120"
            onChange={(e) => setAge(e.target.value)}
          />
        </label>
      </div>
      <label>
        Personas en la unidad de convivencia
        <select value={members} onChange={(e) => setMembers(+e.target.value)}>
          {[1, 2, 3, 4, 5].map((x) => (
            <option key={x} value={x}>
              {x === 5 ? "5 o más" : x}
            </option>
          ))}
        </select>
      </label>
      <div className="prefs">
        <label className="check">
          <input
            type="checkbox"
            checked={kids}
            onChange={(e) => setKids(e.target.checked)}
          />
          Hijos a cargo
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={disability}
            onChange={(e) => setDisability(e.target.checked)}
          />
          Discapacidad
        </label>
      </div>
      <div aria-live="polite">
        {young && (
          <p>
            Busca ayudas de alquiler para jóvenes. Comprueba el límite de edad,
            la renta del hogar y el precio máximo del contrato.
          </p>
        )}
        {disability && (
          <p>
            Consulta los límites específicos para personas con discapacidad y
            las ayudas de adaptación de vivienda.
          </p>
        )}
        {kids && (
          <p>
            Revisa el complemento de ayuda para la infancia, incluso si no
            cobras el ingreso mínimo vital.
          </p>
        )}
        {link(region.url, "Vivienda en " + region.name)}
        {link(
          "https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias",
          "Buscar convocatorias y plazos",
        )}
        <p>
          La renta garantizada básica del ingreso mínimo vital en 2026 para este
          hogar es de <b>{euro(baseline)}/mes</b>, sin complementos. Has
          indicado {euro(sum(plan))}/mes.
        </p>
        <p>
          {sum(plan) <= baseline - 10
            ? "Te conviene comprobar el ingreso mínimo vital."
            : "Los complementos pueden cambiar la referencia."}{" "}
          La Seguridad Social revisa los ingresos computables y el patrimonio.
        </p>
        {link("https://imv.seg-social.es/", "Simular el ingreso mínimo vital")}
        {link(
          "https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/65850d68-8d06-4645-bde7-05374ee42ac7",
          "Cuantías y requisitos de 2026",
        )}
        {plan.salary === 0 &&
          link(
            "https://www.sepe.es/HomeSepe/prestaciones-desempleo.html",
            "Prestaciones por desempleo",
          )}
      </div>
      <small>
        Orientación. Verifica los requisitos, el patrimonio y las fechas en cada
        organismo. Solo sumamos las ayudas que indiques.
      </small>
    </details>
  );
}
type ResultProps = {
  plan: Plan;
  place: Place;
  profile: PayProfile;
  rent: number | null;
  provinces: Place[];
  launch: (page: "moving" | "near") => void;
  protectedHome: boolean;
};
export function Actions({
  plan,
  place,
  profile,
  rent,
  provinces,
  launch,
  protectedHome,
}: ResultProps) {
  const m = simulate(plan, emptyHome, rent);
  const share = simulate(plan, { ...emptyHome, parts: 2 }, rent);
  const required = m ? personalTarget(m.needed, plan) : 0;
  const gross = grossEstimate(required, profile);
  const [parts, setParts] = useState(2);
  const shared = simulate(plan, { ...emptyHome, parts }, rent);
  return (
    <section className="gBlock resultOptions">
      <h2>¿Qué puedes hacer?</h2>
      <button onClick={() => launch("moving")}>
        <House />
        {protectedHome ? "Abrir mi plan de mudanza" : "Analizar un anuncio"}
      </button>
      <button onClick={() => launch("near")}>
        <MapPinned />
        Buscar municipios que puedas pagar
      </button>
      {m && shared && share && (
        <>
          <details>
            <summary>
              Compartir piso · {euro(share.ownRent)} por persona entre dos
            </summary>
            <label>
              ¿En cuántas partes dividís el alquiler?
              <select value={parts} onChange={(e) => setParts(+e.target.value)}>
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <p role="status">
              Tu parte sería de <b>{euro(shared.ownRent)}</b>.{" "}
              {shared.balance < 0 ? "Te faltarían" : "Te quedarían"}{" "}
              {euro(Math.abs(shared.balance))} al mes.
            </p>
            <small>
              Solo repartimos el alquiler.{" "}
              {plan.pair && "El cálculo ya incluye los dos ingresos del hogar."}
            </small>
          </details>
          <details>
            <summary>¿Cuánto tendría que cobrar?</summary>
            <p>
              Tu hogar necesita <b>{euro(m.needed)} netos al mes</b> para
              respetar el límite del {plan.limit} % y mantener el ahorro.
            </p>
            <p>
              Contando el resto de ingresos, tu sueldo tendría que ser de{" "}
              <b>{euro(required)} netos al mes</b>.{" "}
              {required > plan.salary &&
                "Te faltan " + euro(money(required - plan.salary)) + " al mes."}
            </p>
            {gross != null && gross > 0 && (
              <p>
                Equivale a unos <b>{euro(gross)} brutos al año</b>. Estimación
                de nómina en régimen común con tus datos fiscales o los valores
                iniciales.
              </p>
            )}
          </details>
        </>
      )}
      <Grants
        place={place}
        plan={plan}
        profile={profile}
        provinces={provinces}
      />
    </section>
  );
}
