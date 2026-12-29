import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowUpRight, House } from "lucide-react";
import type { Place } from "./finance";
import { housingLinks, type Operation } from "./portals";
import idealista from "./brands/idealista.svg?inline";
import fotocasa from "./brands/fotocasa.svg?inline";
import pisos from "./brands/pisos.svg?inline";
import habitaclia from "./brands/habitaclia.svg?inline";
import yaencontre from "./brands/yaencontre.svg?inline";
import "./portal-links.css";

const logos = { idealista, fotocasa, pisos, habitaclia, yaencontre };

const SearchOperation = createContext<
  [Operation, (type: Operation) => void] | null
>(null);

export function HousingSearch({ children }: { children: ReactNode }) {
  const operation = useState<Operation>("alquiler");
  return <SearchOperation value={operation}>{children}</SearchOperation>;
}

export function PortalLinks({ place }: { place: Place }) {
  const [operation, choose] = useContext(SearchOperation)!;
  const [broader, expand] = useState(false);
  const city = ["51", "52"].includes(place.id.slice(0, 2));
  const town = place.id.length === 5 && !city;
  const provincial = !city && (!town || broader);
  const name = town && broader ? place.province : place.name;
  const area = (provincial ? "la provincia de " : "") + name;
  const links = housingLinks(place, operation, provincial);
  const action =
    operation === "alquiler" ? "Ver alquileres" : "Ver viviendas en venta";
  if (!links.length) return null;
  return (
    <section className="portalPanel" aria-label="Buscar vivienda">
      <h2 className="portalTitle">
        <House aria-hidden="true" />
        Buscar vivienda
      </h2>
      <div className="portalChoice" role="group" aria-label="Tipo de operación">
        {(["alquiler", "compra"] as const).map((type) => (
          <button
            type="button"
            key={type}
            onClick={() => choose(type)}
            aria-pressed={operation === type}
          >
            {type === "alquiler" ? "Alquilar" : "Comprar"}
          </button>
        ))}
      </div>
      <div className="portalPlace" role="status">
        {provincial ? "En la provincia de " : "En "}
        <strong>{name}</strong>
      </div>
      <div className="portalSites">
        {links.map(({ id, name: brand, href }) => (
          <a
            key={id}
            data-portal={id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label={`${brand} · ${action.toLowerCase()} en ${area} (nueva pestaña)`}
          >
            <img src={logos[id]} alt={brand} />
            <span className="portalPlain">{brand}</span>
            <span className="portalCTA">{action}</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
      {operation === "compra" && (
        <small>El presupuesto sigue siendo de alquiler.</small>
      )}
      {town && (
        <button
          type="button"
          className="portalBroad"
          onClick={() => expand(!broader)}
        >
          {broader ? "Volver a " + place.name : "Buscar en toda la provincia"}
        </button>
      )}
    </section>
  );
}
