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
  const label = origin(place);
  const fixedOffer = ref.kind === "offer" && !place.proxy;
  return (
    <div className="rentNote">
      {place.proxy && (
        <small className="provenance">
          Sin precio municipal. Usamos {place.province}.
        </small>
      )}
      <small>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label + " · Ver fuente en otra pestaña"}
          >
            {label}
          </a>
        ) : (
          label
        )}
        {ref.kind === "offer" && <> · {euro(ref.unit)}/m²</>}
        {ref.kind === "projection" && (
          <span>
            Base 2024{size ? " para " + size + " m²" : ""} de {euro(ref.base)} ·{" "}
            {place.province} {ref.change > 0 ? "+" : ""}
            {fmt(ref.change)} %
          </span>
        )}
        {ref.kind === "deposit" && (
          <> · {fmt(place.deposit25!.count)} contratos</>
        )}
        {fixedOffer && place.deposit25?.value && (
          <span>
            Contratos de 2025 · {euro(place.deposit25.value)}/mes de media
          </span>
        )}
      </small>
      {(ref.kind === "offer" || !!place.m2 || size > 0) && (
        <label>
          Superficie
          <select
            aria-label="Superficie del mapa"
            value={size}
            onChange={(e) => resize(Number(e.target.value))}
          >
            <option value="0">
              {fixedOffer ||
              (place.proxy && !place.deposit25?.value && !place.incasol)
                ? standardArea + " m² · auto"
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
