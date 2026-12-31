import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { euro, money } from "./finance";
import { type Forecast } from "./moving";
import { firstYear, type EventLine } from "./firstYear";
import "./firstYear.css";
export function FirstYear({ m, saved }: { m: Forecast; saved: number }) {
  const [events, setEvents] = useState<EventLine[]>([]);
  const [start, begin] = useState(() => new Date().getMonth());
  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(2026, i, 1).toLocaleDateString("es-ES", { month: "long" }),
  );
  const name = (n: number) => months[(n - 1 + start) % 12];
  const report = firstYear(m, saved, events);
  const max = Math.max(1, ...report.rows.map((r) => Math.abs(r.cash)));
  function change(i: number, d: Partial<EventLine>) {
    setEvents(events.map((e, j) => (j === i ? { ...e, ...d } : e)));
  }
  function csv() {
    const amount = (n: number) => n.toFixed(2).replace(".", ",");
    const data = [
      "Mes;Extra neto;Variación de caja;Disponible al cierre",
      "Firma;0;" + amount(-m.entry) + ";" + amount(report.signing),
      ...report.rows.map((r) =>
        [name(r.month), amount(r.extra), amount(r.flow), amount(r.cash)].join(
          ";",
        ),
      ),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + data.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    a.download = "Primer-año.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <div className="yearFlow">
      <label>
        Mes de entrada
        <select value={start} onChange={(e) => begin(+e.target.value)}>
          {months.map((month, i) => (
            <option value={i} key={month}>
              {month}
            </option>
          ))}
        </select>
      </label>
      <p>
        Al firmar pagas {euro(m.entry)}. Incluye el primer alquiler, las
        garantías y la mudanza. Después de cada nómina apartamos el ahorro
        previsto.
      </p>
      {events.map((line, i) => (
        <div className="eventLine" key={i}>
          <label>
            Tipo
            <select
              aria-label={"Tipo de movimiento " + (i + 1)}
              value={line.income ? "in" : "out"}
              onChange={(e) => change(i, { income: e.target.value === "in" })}
            >
              <option value="out">Gasto</option>
              <option value="in">Ingreso</option>
            </select>
          </label>
          <label>
            Mes
            <select
              aria-label={"Mes del movimiento " + (i + 1)}
              value={line.month}
              onChange={(e) => change(i, { month: +e.target.value })}
            >
              {report.rows.map((r) => (
                <option key={r.month} value={r.month}>
                  {name(r.month)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Importe (€)
            <input
              type="number"
              step=".01"
              min="0"
              max="999999"
              inputMode="decimal"
              aria-label={"Importe del movimiento " + (i + 1)}
              value={line.amount || ""}
              placeholder="0"
              onChange={(e) =>
                change(i, {
                  amount: money(Math.max(0, Math.min(999999, +e.target.value))),
                })
              }
            />
          </label>
          <button
            type="button"
            aria-label={"Eliminar movimiento " + (i + 1)}
            onClick={() => setEvents(events.filter((_, idx) => idx !== i))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="outline"
        disabled={events.length >= 12}
        onClick={() =>
          setEvents([...events, { month: 1, income: false, amount: 0 }])
        }
      >
        <Plus />
        Añadir ingreso o gasto puntual
      </button>
      <small>
        Ejemplos de pagos únicos son el seguro del coche o una paga extra. Evita
        duplicar importes incluidos en el presupuesto mensual. Estos movimientos
        solo se usan mientras el calendario esté abierto.
      </small>
      <div role="status" className="yearCall">
        <strong>
          {report.need
            ? "Necesitarías " + euro(report.need) + " más de inicio"
            : "Cubres la firma y los doce cierres de mes"}
        </strong>
        {report.firstNegative !== null ? (
          <span>
            Primer saldo negativo{" "}
            {report.firstNegative === 0
              ? "al firmar"
              : "en " + name(report.firstNegative)}
            .
          </span>
        ) : (
          <span>Al final del año quedarían {euro(report.final)} libres.</span>
        )}
      </div>
      <table>
        <caption>Dinero disponible tras apartar el ahorro</caption>
        <thead>
          <tr>
            <th>Mes</th>
            <th>Variación</th>
            <th>Saldo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Firma</th>
            <td>{euro(-m.entry)}</td>
            <td>{euro(report.signing)}</td>
          </tr>
          {report.rows.map((r) => (
            <tr key={r.month}>
              <th scope="row">{name(r.month)}</th>
              <td>{euro(r.flow)}</td>
              <td className={r.cash < 0 ? "under" : ""}>
                {euro(r.cash)}
                <i
                  aria-hidden="true"
                  style={{ width: (100 * Math.abs(r.cash)) / max + "%" }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        El primer mes ya está pagado al firmar. El calendario revisa el saldo al
        cierre de cada mes. No refleja el orden de los cobros dentro del mes ni
        devuelve la fianza.
      </small>
      <button type="button" className="outline" onClick={csv}>
        <Download />
        Descargar calendario CSV
      </button>
      <small>El archivo incluye tus importes.</small>
    </div>
  );
}
