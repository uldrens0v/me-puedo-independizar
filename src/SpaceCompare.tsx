import { useEffect, useRef, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Commute } from "./Commute";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Download,
  Pencil,
  Ruler,
  X,
} from "lucide-react";
import { Modal, SearchBox, type Finder } from "./ui";
import { FloorPlan } from "./FloorPlan";
import { type Place, euro, fmt, money } from "./finance";
import { unitPrice, unitSource } from "./rents";
import { referencePrice } from "./advice";
import { optionsFor, spaceFor } from "./space";
import { areaScale, downloadSpaceCard, zoneName } from "./spaceCard";
import "./space.css";

type Props = {
  towns: Place[];
  find: Finder;
  limit?: number;
  initial?: Place[];
  size: number;
  choose: (p: Place, size: number) => void;
  launch: "front" | "result" | "compare" | "detail";
};

const starters = ["28079", "46250", "09059"];
const sampleRent = 750;

export function SpaceCompare(props: Props) {
  const [open, show] = useState(false);
  const { initial, launch, limit } = props;
  const anchor = initial?.[0];
  const area = anchor && limit != null ? spaceFor(anchor, limit) : null;
  return (
    <>
      <button
        className={"spaceLaunch sl-" + launch}
        type="button"
        onClick={() => show(true)}
      >
        {launch === "front" ? (
          <>
            <span className="spaceMini">
              <FloorPlan area={47} />
            </span>
            <span>
              ¿Cuántos m² puedes alquilar?
              <small>Compara tres zonas con el mismo presupuesto</small>
            </span>
          </>
        ) : (
          <>
            <Ruler aria-hidden="true" />
            <span>
              Comparar metros por presupuesto
              {launch !== "compare" &&
                anchor &&
                area != null &&
                limit != null &&
                limit > 0 && (
                  <small>
                    Con {euro(limit)}/mes ≈ {fmt(area)} m²
                    {anchor.unitRent?.kind === "province"
                      ? " según la provincia"
                      : ""}
                  </small>
                )}
            </span>
          </>
        )}
        <ArrowRight aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <SpaceDialog {...props} close={() => show(false)} />,
          document.querySelector(".app")!,
        )}
    </>
  );
}

function SpaceDialog({
  initial = [],
  limit,
  size,
  find,
  towns,
  choose,
  close,
}: Props & { close: () => void }) {
  const [zones, setZones] = useState(() => {
    const places = [...initial];
    for (const id of starters) {
      if (places.length === 3) break;
      const t = towns.find((p) => p.id === id);
      if (t && !places.some((p) => p.id === id)) places.push(t);
    }
    return places;
  });
  const start = limit ?? sampleRent;
  const [raw, setAmount] = useState(String(start));
  const [target, setTarget] = useState(size || 45);
  const [edit, change] = useState<number | null>(null);
  const [anchorIndex, anchorAt] = useState(0);
  const [download, setDownload] = useState<"idle" | "pending" | "error">(
    "idle",
  );
  const board = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const parsed = Number(raw);
  const valid =
    raw !== "" &&
    Number.isFinite(parsed) &&
    parsed >= 0 &&
    parsed <= 9999999 &&
    Math.abs(parsed - money(parsed)) < 1e-8;
  const amount = valid ? money(parsed) : 0;
  const sliderMax = Math.max(2000, Math.ceil(amount / 500) * 500);
  const rows = zones.map((place) => ({
    place,
    area: spaceFor(place, amount),
    cost: place.unitRent ? referencePrice(place, target) : null,
  }));
  const largest = Math.max(...rows.map((r) => r.area ?? 0));
  const anchor = zones[anchorIndex];
  const replaceIndex = anchorIndex === 2 ? 1 : 2;
  const province = anchor.id.length === 2;
  const nearby = useMemo(
    () =>
      optionsFor(
        towns,
        anchor,
        amount,
        target,
        zones.map((t) => t.id),
      ),
    [towns, anchor, amount, target, zones],
  );
  useEffect(() => {
    if (edit !== null) editor.current?.querySelector("input")?.focus();
  }, [edit]);
  function replaceZone(index: number, t: Place) {
    setZones(zones.map((p, i) => (i === index ? t : p)));
    change(null);
    const button = buttons.current[index];
    button?.focus({ preventScroll: true });
    button?.closest(".spaceColumn")?.scrollIntoView({ block: "center" });
  }
  function finishEdit(t?: Place) {
    if (edit === null) return;
    if (t) return replaceZone(edit, t);
    change(null);
    buttons.current[edit]?.focus();
  }
  function apply(place: Place) {
    close();
    choose(place, target);
  }
  async function save() {
    if (!board.current) return;
    setDownload("pending");
    try {
      await downloadSpaceCard(board.current, rows, amount, largest);
      setDownload("idle");
    } catch {
      setDownload("error");
    }
  }
  return (
    <Modal
      title="¿Cuántos m² puedes alquilar?"
      variant="spaceDialog"
      close={close}
    >
      <div className="spaceControls">
        <label className="spaceAmount">
          Alquiler al mes
          <span>
            <input
              aria-label="Alquiler máximo al mes (€)"
              inputMode="decimal"
              type="number"
              step=".01"
              min="0"
              max="9999999"
              value={raw}
              onFocus={(e) => e.target.select()}
              aria-invalid={!valid}
              onChange={(e) => setAmount(e.target.value)}
            />
            €
          </span>
        </label>
        <div className="spaceSlider">
          <input
            type="range"
            aria-label="Ajustar alquiler mensual"
            min="0"
            max={sliderMax}
            step="any"
            value={amount}
            aria-valuetext={euro(amount)}
            onKeyDown={(e) => {
              if (
                ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                setAmount(
                  String(
                    money(
                      Math.min(
                        sliderMax,
                        Math.max(
                          0,
                          amount +
                            (["ArrowUp", "ArrowRight"].includes(e.key)
                              ? 25
                              : -25),
                        ),
                      ),
                    ),
                  ),
                );
              }
            }}
            onChange={(e) =>
              setAmount(String(Math.round(+e.target.value / 5) * 5))
            }
          />
          <div>
            {[450, 750, 1000, 1500].map((n) => (
              <button
                key={n}
                aria-pressed={valid && n === amount}
                onClick={() => setAmount(String(n))}
              >
                {euro(n)}
              </button>
            ))}
          </div>
        </div>
        <label className="spaceTarget">
          Quiero un piso de
          <select value={target} onChange={(e) => setTarget(+e.target.value)}>
            {Array.from({ length: 25 }, (_, i) => 30 + 5 * i).map((v) => (
              <option key={v} value={v}>
                {v} m²
              </option>
            ))}
          </select>
        </label>
      </div>
      {!valid ? (
        <p role="alert">
          Escribe un importe entre 0 y 9.999.999 € con dos decimales como
          máximo.
        </p>
      ) : (
        <div className="spaceHint">
          {limit != null && limit !== amount && (
            <button onClick={() => setAmount(String(limit))}>
              Usar mi límite de {euro(limit)}
            </button>
          )}
          {amount === 0
            ? "Prueba con un importe mayor que cero."
            : "Superficies orientativas a la misma escala. Los planos son ilustrativos."}
        </div>
      )}
      {edit !== null && (
        <div
          ref={editor}
          className="spaceEditor"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
              e.preventDefault();
              finishEdit();
            }
          }}
        >
          <b>Cambiar {zoneName(zones[edit])}</b>
          <SearchBox
            key={edit}
            find={find}
            pick={finishEdit}
            label="Buscar otra zona o código INE"
            omit={zones.map((t) => t.id)}
          />
          <button
            aria-label="Cancelar cambio de zona"
            onClick={() => finishEdit()}
          >
            <X />
          </button>
        </div>
      )}
      <div className="spaceGrid" ref={board}>
        {rows.map(({ place, area, cost }, i) => {
          const gap = cost == null || !valid ? null : money(amount - cost);
          const title = zoneName(place);
          return (
            <section className="spaceColumn" key={i}>
              <button
                type="button"
                className="spacePlace"
                aria-expanded={edit === i}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                aria-label={"Cambiar zona " + (i + 1) + ", " + title}
                onClick={() => (edit === i ? finishEdit() : change(i))}
              >
                <span>{title}</span> <Pencil aria-hidden="true" />
              </button>
              <div className="spaceDrawing">
                {area != null && area > 0 && valid ? (
                  <div style={{ width: 100 * areaScale(area, largest) + "%" }}>
                    <FloorPlan area={area} />
                  </div>
                ) : (
                  <span>{area === null ? "Sin dato por m²" : "—"}</span>
                )}
              </div>
              <div className="spaceFigure">
                <strong>
                  {area !== null && valid ? (
                    <>
                      {fmt(area)} <span>m²</span>
                    </>
                  ) : (
                    "—"
                  )}
                </strong>
                {place.unitRent && <b>{unitPrice(place.unitRent.value)}</b>}
                <small>{unitSource(place)}</small>
              </div>
              <div className="spacePrice">
                {cost !== null && (
                  <>
                    <span>
                      {target} m² por <b>{euro(cost)}/mes</b>
                    </span>
                    {gap != null && (
                      <b className={gap < 0 ? "spaceOver" : "spaceOk"}>
                        {gap >= 0 && <Check aria-hidden="true" />}
                        {gap < 0
                          ? "Faltan " + euro(-gap)
                          : gap === 0
                            ? "Justo en tu límite"
                            : euro(gap) + " de margen"}
                      </b>
                    )}
                  </>
                )}
                <button
                  onClick={() => apply(place)}
                  aria-label={
                    cost == null
                      ? "Ver zona de " + title
                      : "Ver " + target + " m² en " + title
                  }
                >
                  {cost == null ? "Ver zona" : "Ver " + target + " m²"}{" "}
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            </section>
          );
        })}
      </div>
      <div className="spaceSR" role="status">
        {valid &&
          rows
            .map(
              ({ place, area }) =>
                zoneName(place) +
                ", " +
                (area === null ? "sin referencia" : fmt(area) + " m²"),
            )
            .join(". ")}
      </div>
      <div className="spaceBottom">
        <span>
          Estimación según €/m². No garantiza que haya pisos de ese tamaño.
        </span>
        <button
          disabled={!valid || !largest || download === "pending"}
          onClick={save}
        >
          <Download />
          Guardar comparativa en PNG
        </button>
      </div>
      {download === "error" && (
        <p role="alert">
          No se pudo guardar la imagen. Puedes volver a intentarlo.
        </p>
      )}
      <Commute
        places={rows.map(({ place, cost }) => ({ ...place, rent: cost }))}
        size={target}
        sized
      />
      <div className="spaceNear">
        <label>
          {province ? "Alternativas en" : "Alternativas cerca de"}
          <select
            aria-label="Buscar alternativas desde"
            value={anchorIndex}
            onChange={(e) => anchorAt(+e.target.value)}
          >
            {zones.map((p, i) => (
              <option key={p.id} value={i}>
                {zoneName(p)}
              </option>
            ))}
          </select>
        </label>
        {valid && amount > 0 && (
          <>
            <small>
              {target} m² por {euro(amount)} al mes o menos
              {!province && " · Hasta 50 km en línea recta"}
            </small>
            {nearby.length > 0 ? (
              <p>
                Elige una para compararla en lugar de{" "}
                {zoneName(zones[replaceIndex])}.
              </p>
            ) : (
              <p>
                No hay otras zonas con datos locales que encajen. Prueba con
                menos metros o un presupuesto mayor.
              </p>
            )}
            {nearby.map(({ place, km, cost }) => (
              <button
                key={place.id}
                onClick={() => replaceZone(replaceIndex, place)}
              >
                <span>
                  {place.name}
                  <small>
                    {!province && fmt(Math.round(km * 10) / 10) + " km · "}
                    {unitSource(place)}
                  </small>
                </span>
                <b>{euro(cost)}/mes</b>
                <ChevronRight aria-hidden="true" />
              </button>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
