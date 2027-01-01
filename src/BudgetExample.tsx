import { useState } from "react";
import { ArrowRight, UserRound, UsersRound } from "lucide-react";
import { euro } from "./finance";
import { FloorPlan } from "./FloorPlan";
import { Modal } from "./ui";
import "./budget-example.css";

const salary = 1800;
const rent = 800;
const expenses = 500;
const savings = 200;

export function BudgetExample({
  close,
  tryDemo,
}: {
  close: () => void;
  tryDemo: () => void;
}) {
  const [shared, setShared] = useState(false);
  const ownRent = shared ? rent / 2 : rent;
  const balance = salary - ownRent - expenses - savings;

  return (
    <Modal title="Un piso en Zaragoza" close={close} variant="exampleDialog">
      <div className="exampleHome">
        <FloorPlan area={45} />
        <div>
          <h3>{euro(rent)} de alquiler al mes</h3>
          <p>
            Prueba a repartir el alquiler sin cambiar tus gastos ni tu ahorro.
          </p>
        </div>
      </div>
      <div className="exampleChoice" role="group" aria-label="Cómo vivirías">
        <button
          type="button"
          aria-pressed={!shared}
          onClick={() => setShared(false)}
        >
          <UserRound aria-hidden="true" />
          Vivir solo
        </button>
        <button
          type="button"
          aria-pressed={shared}
          onClick={() => setShared(true)}
        >
          <UsersRound aria-hidden="true" />
          Compartir entre dos
        </button>
      </div>
      <dl className="exampleBudget">
        <div>
          <dt>Sueldo neto</dt>
          <dd>{euro(salary)}</dd>
        </div>
        <div>
          <dt>Tu parte del alquiler</dt>
          <dd>−{euro(ownRent)}</dd>
        </div>
        <div>
          <dt>Otros gastos</dt>
          <dd>−{euro(expenses)}</dd>
        </div>
        <div>
          <dt>Ahorro</dt>
          <dd>−{euro(savings)}</dd>
        </div>
      </dl>
      <div className="exampleBalance" role="status" aria-atomic="true">
        Te quedan <strong>{euro(balance)}</strong> al mes
      </div>
      <button type="button" className="gPrimary" onClick={tryDemo}>
        Probar con estas cifras <ArrowRight aria-hidden="true" />
      </button>
    </Modal>
  );
}
