import { euro, money, type Plan } from "./finance";
import { emptyHome, simulate } from "./moving";
import "./rentSplit.css";

export function RentSplit({
  plan,
  rent,
  parts,
  change,
}: {
  plan: Plan;
  rent: number;
  parts: number;
  change: (n: number) => void;
}) {
  const solo = simulate(plan, emptyHome, rent);
  const shared = simulate(plan, { ...emptyHome, parts }, rent);
  if (!solo || !shared) return <p>Indica el precio total del piso.</p>;
  const scale = Math.max(1, Math.abs(solo.balance), Math.abs(shared.balance));
  const difference = money(solo.ownRent - shared.ownRent);
  return (
    <div className="rentSplit">
      <fieldset>
        <legend>¿En cuántas partes dividís el alquiler?</legend>
        <div>
          {[2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={parts === n}
              onClick={() => change(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="splitChart" role="status">
        <h3>Saldo al mes tras ahorrar</h3>
        {[solo, shared].map((r, i) => (
          <div className="splitRow" key={i}>
            <div>
              <span>{i ? "Entre " + parts : "Sin compartir"}</span>
              <b>{euro(r.balance)}</b>
            </div>
            <div className="splitTrack">
              <span
                style={{ width: (100 * Math.abs(r.balance)) / scale + "%" }}
                className={r.balance < 0 ? "shortfall" : i ? "shared" : ""}
              />
            </div>
            <small>
              Alquiler de {euro(r.ownRent)}
              {r.income > 0 ? " · " + r.effort + " del neto" : ""}
            </small>
          </div>
        ))}
        <div className="splitGain">
          <strong>{euro(difference)} más al mes</strong>
          <span>{euro(12 * difference)} al año</span>
        </div>
      </div>
      <small>
        Solo repartimos el alquiler.{" "}
        {plan.pair ? "Los dos ingresos ya están incluidos en tu parte." : ""}{" "}
        {shared.within
          ? "Tu parte entra en el límite."
          : "Tu parte supera el límite del presupuesto."}
      </small>
    </div>
  );
}
