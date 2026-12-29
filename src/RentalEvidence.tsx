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
      {deposit &&
        p.reference?.kind !== "deposit" &&
        !(p.reference?.kind === "offer" && p.deposit25?.value && !p.proxy) && (
          <div className="rentSource">
            <b>Fianzas de alquiler · INCASÒL {p.deposit25 ? 2025 : 2024}</b>
            <p>
              {deposit.value
                ? `Media de ${euro(deposit.value)} al mes`
                : `Tramo publicado sin media exacta. ${deposit.band} al mes`}{" "}
              · {fmt(deposit.count)} viviendas.
            </p>
          </div>
        )}
      {sample?.value != null && (
        <section className="rentSource">
          <b>Alquileres cercanos · {euro(sample.value)} al mes</b>
          <p>
            Mediana de {sample.rows.length} municipios a 30 km o menos
            {size ? " para " + size + " m²" : ""}.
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
