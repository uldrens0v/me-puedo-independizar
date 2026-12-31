import { euro, fmt, money, type Place } from "./finance";
import { referencePrice } from "./advice";
import { standardArea, unitPrice, unitSource } from "./rents";
import { origin } from "./territory";
import "./rent-note.css";

export function ListingComparison({
  place,
  price,
  area,
  size,
}: {
  place: Place;
  price: number;
  area: number;
  size: number;
}) {
  const ref = referencePrice(place, area);
  const listing = area ? unitPrice(price / area) + " en el anuncio" : "";
  if (area && !place.unitRent)
    return (
      <div className="listingCompare" role="status">
        {listing}. Sin referencia por m² para comparar.
      </div>
    );
  if (!ref) return null;
  const delta = money(price - ref);
  const surface =
    area || (place.reference?.kind === "offer" ? place.reference.area : size);
  return (
    <div className="listingCompare" role="status">
      <b>
        {delta === 0
          ? "El precio coincide con la referencia"
          : euro(Math.abs(delta)) +
            (delta > 0 ? " por encima" : " por debajo") +
            " de la referencia al mes"}
      </b>
      {area > 0 && place.unitRent && (
        <small>
          {listing} · {unitPrice(place.unitRent.value)} de referencia
        </small>
      )}
      <small>
        {area ? unitSource(place) : origin(place)} · {euro(ref)}
        {surface ? " para " + surface + " m²" : " sin ajustar por superficie"}
      </small>
    </div>
  );
}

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
  if (!ref || place.rent == null) return <small>Sin dato local por m²</small>;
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
  const unit = place.unitRent;
  const separateSource =
    ref.kind === "deposit" || (unit?.kind === "province" && !place.proxy);
  return (
    <div className="rentNote">
      {unit ? (
        <div className="unitLine">
          <b>{unitPrice(unit.value)}</b>
          {separateSource ? (
            <small>{unitSource(place)}</small>
          ) : ref.kind === "offer" ? (
            <small>× {ref.area} m²</small>
          ) : null}
        </div>
      ) : (
        <small>Sin dato local por m²</small>
      )}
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
