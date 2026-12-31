import { useMemo, useState } from "react";
import { MapPinned, ChevronRight } from "lucide-react";
import {
  groupedByProvince,
  territory,
  origin,
  matchesPlace,
} from "./territory";
import { type Data, type Place, type Budget, euro, fmt, norm } from "./finance";
import { Badge } from "./ui";
import { unitText } from "./rents";

export type DirectoryState = { id: string; query: string; limit: number };
type Props = {
  data: Data;
  b: Budget;
  initial: DirectoryState;
  select: (p: Place, state: DirectoryState) => void;
  locate: (p: Place) => void;
};
export function Directory({ data, b, initial, select, locate }: Props) {
  const [id, setId] = useState(initial.id);
  const [query, search] = useState(initial.query);
  const [limit, more] = useState(initial.limit);
  const groups = useMemo(() => groupedByProvince(data), [data]);
  const provinces = useMemo(
    () =>
      [...data.provinces].sort((a, b) => a.name.localeCompare(b.name, "es")),
    [data],
  );
  const parent = provinces.find((p) => p.id === id);
  const list = groups.get(id) ?? [];
  const rows = list.filter((t) => matchesPlace(t, norm(query)));
  function change(code: string) {
    setId(code);
    search("");
    more(40);
  }
  return (
    <section className="directory">
      <label>
        Provincia o ciudad autónoma
        <select value={id} onChange={(e) => change(e.target.value)}>
          <option value="">Toda España</option>
          {provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.id}
            </option>
          ))}
        </select>
      </label>
      {!parent ? (
        <>
          <p>
            50 provincias y 2 ciudades autónomas · {fmt(data.towns.length)}{" "}
            municipios del padrón de 2024
          </p>
          {provinces.map((p) => (
            <button
              className="alternative"
              key={p.id}
              onClick={() => change(p.id)}
            >
              <span>
                {p.name}
                <small>
                  {territory(p)} · {groups.get(p.id)!.length}{" "}
                  {groups.get(p.id)!.length === 1 ? "municipio" : "municipios"}
                  {" · " + unitText(p)}
                </small>
              </span>
              <b>{euro(p.rent!)}</b>
              <ChevronRight />
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="actions">
            <button
              className="primary"
              onClick={() => select(parent, { id, query, limit })}
            >
              Ficha de {parent.name}
            </button>
            <button className="outline" onClick={() => locate(parent)}>
              <MapPinned />
              Ver en mapa
            </button>
          </div>
          <label>
            Municipio o código INE
            <input
              type="search"
              value={query}
              placeholder={"Buscar en " + parent.name}
              onChange={(e) => {
                search(e.target.value);
                more(40);
              }}
            />
          </label>
          <p role="status">
            {rows.length} de {list.length} municipios ·{" "}
            {list.filter((t) => t.rent !== null && !t.proxy).length} con precio
            local
          </p>
          {rows.slice(0, limit).map((t) => (
            <button
              className="alternative"
              key={t.id}
              onClick={() => select(t, { id, query, limit })}
            >
              <span>
                {t.name}
                <small>
                  {t.id} · {origin(t)}
                </small>
                <small>{unitText(t)}</small>
              </span>
              <Badge place={t} b={b} />
              <b>{t.rent ? euro(t.rent) : "—"}</b>
              <ChevronRight />
            </button>
          ))}
          {rows.length > limit && (
            <button className="link" onClick={() => more(limit + 40)}>
              Ver más municipios
            </button>
          )}
        </>
      )}
    </section>
  );
}
