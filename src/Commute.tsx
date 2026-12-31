import { useId, useState } from "react";
import { ChevronDown, Clock3, Route } from "lucide-react";
import { euro, type Place } from "./finance";
import {
  compareTrips,
  duration,
  emptyJourney,
  fare,
  monthlyTrip,
  rentBasis,
  savingChange,
  whole,
  type Journey,
} from "./commute";
import { territory } from "./territory";
import { unitSource } from "./rents";
import "./commute.css";

function label(p: Place) {
  return (
    p.name +
    " · " +
    (p.id.length === 2 || p.name === p.province ? territory(p) : p.province)
  );
}

function Difference({
  saved,
  extra,
  perHour,
  reference,
  change,
}: ReturnType<typeof compareTrips> & {
  reference: string;
  change: ReturnType<typeof savingChange>;
}) {
  return (
    <div className="tripDelta">
      <small>Frente a {reference}</small>
      <b>
        {saved
          ? euro(Math.abs(saved)) + (saved > 0 ? " menos" : " más")
          : "Mismo coste"}
      </b>
      {" · "}
      {extra
        ? duration(Math.abs(extra)) +
          (extra > 0 ? " más de viaje" : " menos de viaje")
        : "Mismo tiempo"}
      {perHour !== null && (
        <small>
          Ahorras {perHour ? euro(perHour) : "menos de 0,01 €"} por cada hora
          extra de viaje.
        </small>
      )}
      {change && (
        <small className="tripChange">
          {change.saves ? "Empiezas a ahorrar" : "Dejas de ahorrar"} con{" "}
          {change.day === 1
            ? "un día presencial"
            : change.day + " días presenciales"}{" "}
          al mes o más.
        </small>
      )}
    </div>
  );
}

function Entry({
  text,
  value,
  change,
  error,
  disabled,
  decimal,
  hint,
}: {
  text: string;
  value: string;
  change: (v: string) => void;
  error: string | null;
  disabled?: boolean;
  decimal?: boolean;
  hint?: string;
}) {
  const id = useId();
  const invalid = !!error && !disabled;
  return (
    <label>
      {text}
      <input
        inputMode={decimal ? "decimal" : "numeric"}
        value={disabled ? "0" : value}
        disabled={disabled}
        placeholder={hint || "Sin indicar"}
        onChange={(e) => change(e.target.value)}
        aria-invalid={invalid}
        aria-required={!disabled && !hint}
        aria-describedby={invalid ? id : undefined}
      />
      {invalid && <small id={id}>{error}</small>}
    </label>
  );
}

export function Commute({
  places,
  size,
  sized = false,
}: {
  places: Place[];
  size: number;
  sized?: boolean;
}) {
  const [basisId, setBasisId] = useState("");
  const [daysInput, setDaysInput] = useState("20");
  type Inputs = Journey & { listing?: string };
  const [trips, setTrips] = useState<Record<string, Inputs>>({});
  const days = whole(daysInput, 31);
  const rows = places.map((p) => {
    const trip: Inputs = trips[p.id] ?? emptyJourney;
    const rent = trip.listing ? fare(trip.listing) : p.rent;
    return {
      p,
      trip,
      rent,
      rentSource: trip.listing
        ? "Precio del anuncio"
        : sized
          ? unitSource(p) + " · " + size + " m²"
          : rentBasis(p, size),
      result: monthlyTrip(rent, days, trip),
    };
  });
  if (rows.length < 2) return null;

  const base = rows.find(({ p }) => p.id === basisId) ?? rows[0];
  const reference = rows.some(
    ({ p }) => p.id !== base.p.id && p.name === base.p.name,
  )
    ? label(base.p)
    : base.p.name;
  const mixed = rows.some((row) => row.rentSource !== base.rentSource);
  return (
    <details className="commute">
      <summary>
        <Route aria-hidden="true" size={19} />
        ¿Compensa vivir más lejos?
        <ChevronDown aria-hidden="true" size={18} />
      </summary>
      <p>
        Puedes escribir el precio de un anuncio o dejar el alquiler vacío para
        usar la referencia de la zona. Si vas a pie, indica 0 € y los minutos
        que tardas.
      </p>
      <div className="tripSettings">
        <Entry
          text="Días presenciales al mes"
          value={daysInput}
          change={setDaysInput}
          error={days === null ? "De 0 a 31 días enteros." : null}
        />
        <label>
          Zona de referencia
          <select
            value={base.p.id}
            onChange={(e) => setBasisId(e.target.value)}
          >
            {rows.map(({ p }) => (
              <option key={p.id} value={p.id}>
                {label(p)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {mixed && (
        <small>
          Los alquileres usan bases distintas. Revisa la fuente y los metros de
          cada zona.
        </small>
      )}
      {days === 0 && (
        <small>Sin viajes, solo se suman los abonos mensuales.</small>
      )}
      <div className="tripZones">
        {rows.map(({ p, trip, rent, rentSource, result }) => {
          const edit = (values: Partial<Inputs>) =>
            setTrips((current) => ({
              ...current,
              [p.id]: { ...(current[p.id] ?? emptyJourney), ...values },
            }));
          const pass = trip.basis === "pass";
          const price = trip[trip.basis];
          return (
            <fieldset key={p.id}>
              <legend>{label(p)}</legend>
              <Entry
                text="Alquiler al mes (€)"
                decimal
                hint={p.rent == null ? undefined : euro(p.rent)}
                value={trip.listing || ""}
                change={(listing) => edit({ listing })}
                error={
                  trip.listing && rent === null
                    ? "De 0 a 999.999 € con hasta dos decimales."
                    : null
                }
              />
              <small>
                {!trip.listing && p.rent == null
                  ? "Sin referencia. Introduce el alquiler."
                  : rentSource}
              </small>
              <label>
                Transporte
                <select
                  value={trip.basis}
                  onChange={(e) =>
                    edit({
                      basis: e.target.value === "pass" ? "pass" : "daily",
                    })
                  }
                >
                  <option value="pass">Abono mensual</option>
                  <option value="daily">Por día presencial</option>
                </select>
              </label>
              <Entry
                text={pass ? "Coste al mes (€)" : "Ida y vuelta (€)"}
                decimal
                value={price}
                change={(v) => edit({ [trip.basis]: v })}
                disabled={!pass && days === 0}
                error={
                  price && fare(price) === null
                    ? "De 0 a 999.999 € con hasta dos decimales."
                    : null
                }
              />
              <Entry
                text="Ida y vuelta (min/día)"
                disabled={days === 0}
                value={trip.minutes}
                change={(minutes) => edit({ minutes })}
                error={
                  trip.minutes && whole(trip.minutes, 1440) === null
                    ? "De 0 a 1.440 minutos enteros."
                    : null
                }
              />
              <div
                className="tripResult"
                role="status"
                aria-atomic="true"
                aria-label={"Resultado de " + label(p)}
              >
                {result ? (
                  <>
                    <strong>{euro(result.total)} al mes</strong>
                    <small>
                      Incluye {euro(result.transport)} de transporte
                    </small>
                    <span>
                      <Clock3 size={16} aria-hidden="true" />
                      {duration(result.minutes)} de viaje al mes
                    </span>
                    {p.id === base.p.id ? (
                      <small>Zona de referencia</small>
                    ) : base.result ? (
                      <Difference
                        reference={reference}
                        change={savingChange(base, { rent, trip })}
                        {...compareTrips(base.result, result)}
                      />
                    ) : (
                      <small>Completa {reference} para comparar.</small>
                    )}
                  </>
                ) : (
                  <small>Completa los datos para ver el total.</small>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
    </details>
  );
}
