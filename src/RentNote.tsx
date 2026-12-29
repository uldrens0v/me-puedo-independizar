import { euro, fmt, type Place } from "./finance";
import { standardArea } from "./rents";
import { origin } from "./territory";
import "./rent-note.css";

export function RentNote({
  place,
  size,
  resize,
}: {
  place: Place;
  size: number;
  resize: (area: number) => void;
}) {
  const ref = place.reference;
  if (!ref || place.rent == null) return null;
  const url =
    ref.kind === "deposit"
      ? "https://analisi.transparenciacatalunya.cat/d/qww9-bvhh"
      : ref.kind === "historical"
        ? null
        : "https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/" +
          ref.path +
          "/historico/";
  return (
    <div className="rentNote">
      <small>
        {origin(place)}
        {ref.kind === "offer" && (
          <>
            {" "}
            · {euro(ref.unit)}/m² × {ref.area} m²
          </>
        )}
        {ref.kind === "projection" && (
          <>
            {" "}
            · {euro(ref.base)} en 2024{size ? " para " + size + " m²" : ""}.
            Aplicamos la variación de los anuncios de {place.province} (
            {ref.change > 0 ? "+" : ""}
            {fmt(ref.change)} %). Falta un precio local comparable de 2025.
          </>
        )}
        {ref.kind === "deposit" && (
          <> · {fmt(place.deposit25!.count)} viviendas con fianza.</>
        )}
        {ref.kind === "historical" && <> · Sin referencia de 2025.</>}
        {place.proxy && (
          <>
            {" "}
            · Usamos la provincia de {place.province} por falta de datos
            locales.
          </>
        )}
        {ref.kind === "offer" && !place.proxy && place.deposit25?.value && (
          <>
            {" "}
            · Media de contratos de 2025 en {place.name} de{" "}
            {euro(place.deposit25.value)}/mes.
          </>
        )}
        {url && (
          <>
            {" "}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ver fuente en otra pestaña"
            >
              Ver fuente
            </a>
          </>
        )}
      </small>
      {(ref.kind === "offer" || !!place.m2 || size > 0) && (
        <label>
          Superficie del mapa
          <select value={size} onChange={(e) => resize(Number(e.target.value))}>
            <option value="0">
              {ref.kind === "offer" && !place.proxy
                ? standardArea + " m² · por defecto"
                : "Automática"}
            </option>
            {Array.from({ length: 25 }, (_, i) => 30 + i * 5).map((n) => (
              <option key={n} value={n}>
                {n} m²
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
