import { useMemo } from "react";
import { localSample, euro, fmt, type Place, type Budget } from "./finance";
export function RentalEvidence({
  p,
  towns,
  b,
  size,
  select,
}: {
  p: Place;
  towns: Place[];
  b: Budget;
  size: number;
  select: (p: Place) => void;
}) {
  const sample = useMemo(
    () => (p.proxy || p.rent === null ? localSample(p, towns) : null),
    [p, towns],
  );
  const deposit = p.deposit25 ?? p.deposit;
  return (
    <>
      {deposit && (
        <div className="rentSource">
          <b>Fianzas de alquiler · INCASÒL {p.deposit25 ? 2025 : 2024}</b>
          <p>
            {deposit.value
              ? `Media de ${euro(deposit.value)} al mes`
              : `Tramo publicado sin media exacta. ${deposit.band} al mes`}{" "}
            · {fmt(deposit.count)} viviendas.
          </p>
          <small>
            {p.reference?.kind === "deposit"
              ? "Usamos esta media anual para calcular el presupuesto."
              : "Dato complementario de contratos con fianza. La superficie y el tipo de vivienda pueden variar."}
          </small>
        </div>
      )}
      {sample?.value != null && (
        <section className="rentSource">
          <b>Alquileres cercanos · {euro(sample.value)} al mes</b>
          <p>
            Mediana de los {sample.rows.length} municipios más próximos con
            estimaciones con base SERPAVI en la misma provincia, hasta 30 km en
            línea recta
            {size ? " para " + size + " m²" : ""}. Es una orientación para la
            zona.
          </p>
          <strong>
            {sample.value > b.max
              ? `Supera el límite en ${euro(sample.value - b.max)}`
              : `Dentro del límite con ${euro(b.max - sample.value)} de margen`}
          </strong>
          {sample.rows.map(({ t, km }) => (
            <button className="row" key={t.id} onClick={() => select(t)}>
              <span>
                {t.name} · {fmt(Math.round(km))} km
              </span>
              <b>{euro(t.rent!)}</b>
            </button>
          ))}
        </section>
      )}
    </>
  );
}
