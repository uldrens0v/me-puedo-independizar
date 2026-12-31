import { territory } from "./territory";
import { unitText } from "./rents";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { List, Search, X, Bookmark, MapPin, ChevronLeft } from "lucide-react";
import { type Place, type Budget, labels, colors, euro } from "./finance";

export function Badge({ place, b }: { place: Place; b: Budget }) {
  const i = b.level(place.rent);
  return (
    <span className="badge">
      <i style={{ background: colors[i] }} />
      {labels[i]}
    </span>
  );
}
export function Favorite({
  p,
  ids,
  toggle,
}: {
  p: Place;
  ids: string[];
  toggle: (id: string) => void;
}) {
  const saved = ids.includes(p.id);
  return (
    <button
      className="icon"
      aria-label={(saved ? "Quitar de guardados " : "Guardar ") + p.name}
      aria-pressed={saved}
      onClick={() => toggle(p.id)}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Modal({
  title,
  back,
  close,
  children,
  variant = "",
}: {
  title: string;
  back?: () => void;
  close: () => void;
  children: ReactNode;
  variant?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={"dialog " + variant}
      aria-label={title}
      ref={ref}
      onCancel={(event) => {
        // A dialog in a portal can still have another React dialog as parent.
        event.stopPropagation();
        close();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="modalHead between">
        <h2>
          {back && (
            <button aria-label="Volver" onClick={back}>
              <ChevronLeft />
            </button>
          )}
          {title}
        </h2>
        <button className="icon" aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export type Finder = (term: string) => Place[];
export function SearchBox({
  find,
  pick,
  label,
  omit = [],
  directory,
}: {
  find: Finder;
  pick: (p: Place) => void;
  label?: string;
  omit?: string[];
  directory?: () => void;
}) {
  const [term, set] = useState(""),
    [active, highlight] = useState(0);
  const matches = find(term).filter((t) => !omit.includes(t.id));
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    set("");
    highlight(0);
  };
  function choose(t: Place) {
    clear();
    pick(t);
  }
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) clear();
      }}
    >
      <Search />
      <input
        ref={input}
        placeholder={
          label ?? (directory ? "Buscar provincia o municipio" : "Buscar zona…")
        }
        aria-label={label ?? "Buscar provincia o municipio"}
        autoComplete="off"
        value={term}
        role="combobox"
        aria-expanded={!!term}
        aria-controls={listId}
        aria-activedescendant={
          term && matches[active] ? listId + "-" + active : undefined
        }
        onChange={(e) => {
          set(e.target.value);
          highlight(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && term) {
            e.preventDefault();
            e.stopPropagation();
            clear();
          }
          if (e.key === "Enter" && matches[active]) {
            e.preventDefault();
            choose(matches[active]);
          }
          if (["ArrowDown", "ArrowUp"].includes(e.key) && matches.length) {
            e.preventDefault();
            const n =
              (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
              matches.length;
            highlight(n);
            document
              .getElementById(listId + "-" + n)
              ?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      {directory && !term && (
        <button
          className="openDirectory"
          title="Directorio de provincias y municipios"
          aria-label="Directorio de provincias y municipios"
          onClick={directory}
        >
          <List />
        </button>
      )}
      {term && (
        <button
          aria-label="Borrar búsqueda"
          onClick={() => {
            clear();
            input.current?.focus();
          }}
        >
          <X />
        </button>
      )}
      <div
        className="results"
        id={listId}
        role="listbox"
        aria-label="Provincias y municipios"
        hidden={!term}
      >
        {term &&
          matches.map((t, i) => (
            <button
              type="button"
              tabIndex={-1}
              role="option"
              aria-selected={i === active}
              id={listId + "-" + i}
              key={t.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(t)}
            >
              <MapPin />
              <span>
                {t.name}
                <small>
                  {t.id.length === 2 ? territory(t) : t.province} · {t.id}
                  {t.proxy ? " · Ref. provincial" : ""}
                </small>
              </span>
              <small className="searchRent">
                {t.rent ? euro(t.rent) : "Sin precio"}
                {t.unitRent && <b>{unitText(t)}</b>}
              </small>
            </button>
          ))}
        {term && !matches.length && <p>No hay resultados disponibles</p>}
      </div>
    </div>
  );
}
export function Slider({
  title,
  n,
  set,
  min,
  max,
  step = 1,
  unit,
}: {
  title: string;
  n: number;
  set: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
}) {
  const label = (v: number) => v.toLocaleString("de-DE") + " " + unit;
  return (
    <div className="slider">
      <input
        aria-label={title}
        aria-valuetext={label(n)}
        type="range"
        min={min}
        max={max}
        step={step}
        value={n}
        style={{
          background:
            "linear-gradient(to right,var(--accent) " +
            ((n - min) * 100) / (max - min) +
            "%,var(--line) 0)",
        }}
        onChange={(e) => set(+e.target.value)}
      />
      <small>{label(min)}</small>
      <small>{label(max)}</small>
    </div>
  );
}
