import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowUpRight, House } from "lucide-react";
import type { Place } from "./finance";
import { housingLinks, type Operation } from "./portals";
import "./portal-links.css";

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
  const label = operation === "alquiler" ? "Alquiler" : "Venta";
  if (!links.length) return null;
  return (
    <section className="portalPanel" aria-label="Buscar vivienda">
      <div className="portalTitle">
        <House aria-hidden="true" />
        Pisos y casas
      </div>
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
        {label} en {provincial && "la provincia de "}
        <strong>{name}</strong>
      </div>
      <div className="portalSites">
        {links.map(({ name: brand, href }) => (
          <a
            key={brand}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label={`Ver en ${brand} · ${operation} en ${area} (nueva pestaña)`}
          >
            {brand}
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
      <small>
        {operation === "compra" && "El presupuesto se calcula para alquiler. "}
        Los anuncios se abren en otra pestaña.
      </small>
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
