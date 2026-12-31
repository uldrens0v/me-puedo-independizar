import { usePatterns } from "./Access";
import { origin } from "./territory";
import { unitBand, unitPrice, unitSource, unitText } from "./rents";

import {
  memo,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useMemo,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Plus,
  Minus,
  LocateFixed,
  Maximize,
  Minimize,
  SlidersHorizontal,
  X,
  MapPin,
  ChevronRight,
} from "lucide-react";
import {
  type Data,
  type Place,
  type Budget,
  euro,
  colors,
  labels,
} from "./finance";
import { Badge } from "./ui";

const center = { x: 0, y: 0, k: 1 };
const unitColors = ["#c2e9dc", "#70c5c6", "#4385b9", "#3a3b85", "#cbd3dd"];
const unitLabels = [
  "Menos de 7",
  "7 a 9,99",
  "10 a 14,99",
  "15 o más",
  "Sin datos",
];
const patternedColors = ["#87cfed", "#ffe384", "#eea26d", "#ca92c9", "#d3d5d8"];
type View = typeof center;
type XY = { x: number; y: number };
const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
function locate(p: Place): View {
  const [x0, y0, x1, y1] = p.bounds ?? [0, 0, 0, 0];
  const k = Math.min(
    32,
    Math.max(
      1,
      Math.min(
        385 / Math.max(p.x - x0, x1 - p.x),
        310 / Math.max(p.y - y0, y1 - p.y),
      ),
    ),
  );
  return { x: (500 - p.x) * k, y: (400 - p.y) * k, k };
}
function magnify(view: View, k: number, point = { x: 0, y: 0 }) {
  k = Math.min(32, Math.max(1, k));
  if (k === 1) return center;
  return {
    k,
    x: point.x + ((view.x - point.x) * k) / view.k,
    y: point.y + ((view.y - point.y) * k) / view.k,
  };
}
// Keep thousands of SVG nodes stable during a drag. React owns the geometry,
// and the effect owns the two paint attributes, writing only changes.
const Shapes = memo(function Shapes({
  list,
  b,
  filter,
  byUnit,
}: {
  list: Place[];
  b: Budget;
  filter: number;
  byUnit: boolean;
}) {
  const patterns = usePatterns();
  const layer = useRef<SVGGElement>(null);
  const paths = useMemo(
    () => list.map((p) => <path key={p.id} data-id={p.id} d={p.d} />),
    [list],
  );
  const painted = useMemo(() => new Int8Array(list.length).fill(-1), [list]);
  const elements = useMemo(() => [] as SVGPathElement[], [list]);
  useLayoutEffect(() => {
    if (!elements.length)
      elements.push(...Array.from(layer.current!.querySelectorAll("path")));
    for (let i = 0; i < list.length; i++) {
      const place = list[i];
      const level = byUnit ? unitBand(place) : b.level(place.rent);
      const dim = filter >= 0 && filter !== level;
      const code =
        level + (dim ? 5 : 0) + (patterns ? 10 : 0) + (byUnit ? 20 : 0);
      if (painted[i] === code) continue;
      const proxy = byUnit ? place.unitRent?.kind === "province" : place.proxy;
      elements[i].setAttribute(
        "fill",
        proxy
          ? `url(#ref-${level})`
          : patterns
            ? `url(#shade-${level})`
            : (byUnit ? unitColors : colors)[level],
      );
      elements[i].setAttribute("opacity", dim ? "0.18" : "1");
      painted[i] = code;
    }
  }, [list, b, filter, elements, painted, patterns, byUnit]);
  const province = list[0].id.length === 2;
  return (
    <g
      ref={layer}
      className={province ? "regions" : "towns"}
      fillRule="evenodd"
      stroke="white"
      strokeWidth={province ? 1.55 : 0.23}
    >
      {paths}
    </g>
  );
});
const initialProvinces = new Set(
  "15 33 48 50 08 28 47 06 41 29 30 46 07 10 02 37 23 09".split(" "),
);
const initialCities = new Set(
  "28079 08019 46250 41091 29067 48020 50297 47186 15030 33044 07040 30030 06015".split(
    " ",
  ),
);
function visibleLabels(
  towns: Place[],
  v: View,
  labelSize: number,
  showUnit: boolean,
  pin?: Place,
) {
  const font = labelSize / v.k;
  const width = (p: Place) =>
    Math.max(
      p.name.length,
      showUnit ? (p.unitRent?.kind === "offer" ? 11 : 16) : 7,
    );
  const points: Place[] = [];
  for (const t of towns) {
    const province = t.id.length === 2;
    if (v.k < 1.6 && !(province ? initialProvinces : initialCities).has(t.id))
      continue;
    if (
      t === pin ||
      Math.abs((t.x - 500) * v.k + v.x) > 865 ||
      Math.abs((t.y - 400) * v.k + v.y) > 660
    )
      continue;
    if (
      pin &&
      Math.abs(t.x - pin.x) < font * 6 &&
      Math.abs(t.y - pin.y) < font * 2.7
    )
      continue;
    if (
      points.some(
        (p) =>
          Math.abs(p.y - t.y) < font * 3.2 &&
          Math.abs(p.x - t.x) < font * (1.3 + (width(p) + width(t)) * 0.31),
      )
    )
      continue;
    points.push(t);
    if (points.length >= 45) break;
  }
  return points;
}
type Props = {
  allAreas: boolean;
  setAllAreas: (value: boolean) => void;
  data: Data;
  b: Budget;
  wide: boolean;
  expand: () => void;
  openPanel: () => void;
  select: (p: Place) => void;
  focus?: Place;
  clear: () => void;
  search: ReactNode;
  size: number;
  openSize: () => void;
};
export function Atlas({
  allAreas,
  setAllAreas,
  data,
  b,
  wide,
  expand,
  openPanel,
  select,
  focus,
  clear,
  search,
  size,
  openSize,
}: Props) {
  const patterns = usePatterns();
  const [byUnit, setByUnit] = useState(false);
  const palette = patterns ? patternedColors : byUnit ? unitColors : colors;
  const bands = byUnit ? unitLabels : labels;
  const band = (p: Place) => (byUnit ? unitBand(p) : b.level(p.rent));
  const [municipal, toggle] = useState(false),
    [filter, setFilter] = useState(-1);
  const showUnit = municipal || byUnit;
  const [view, setView] = useState<View>(center),
    [tip, setTip] = useState<(XY & { p: Place }) | null>(null);
  const [labelSize, setLabelSize] = useState(18);
  const ref = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, XY>()),
    touch = useRef<XY | null>(null);
  const lookup = useMemo(
    () => new Map([...data.towns, ...data.provinces].map((t) => [t.id, t])),
    [data],
  );
  const sorted = useMemo(
    () =>
      [...(municipal ? data.towns : data.provinces)].sort(
        (a, b) => b.pop - a.pop,
      ),
    [data, municipal],
  );
  const cities = useMemo(
    () => visibleLabels(sorted, view, labelSize, showUnit, focus),
    [sorted, view, labelSize, showUnit, focus],
  );
  useEffect(() => setTip(null), [data, municipal, byUnit]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const scale = Math.min(width / 1150, height / 1070);
      if (scale > 0) setLabelSize(Math.max(18, Math.min(48, 12.2 / scale)));
    });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (focus) {
      setView(locate(focus));
      toggle(focus.id.length === 5);
      setFilter(-1);
    }
  }, [focus?.id]);
  function point(x: number, y: number) {
    const p = new DOMPoint(x, y).matrixTransform(
      ref.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x - 500, y: p.y - 400 };
  }
  useEffect(() => {
    const svg = ref.current!;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      setTip(null);
      const where = point(e.clientX, e.clientY);
      setView((v) =>
        magnify(v, v.k * Math.exp(-Math.sign(e.deltaY) * 0.18), where),
      );
    }
    svg.addEventListener("wheel", wheel, { passive: false });
    return () => svg.removeEventListener("wheel", wheel);
  }, []);
  function reset() {
    setView(center);
    clear();
    setFilter(-1);
  }
  function at(target: EventTarget | null) {
    return lookup.get(
      (target as SVGElement)?.closest?.("[data-id]")?.getAttribute("data-id") ||
        "",
    );
  }
  function shift(dx: number, dy: number) {
    setView((v) => ({
      ...v,
      x: clamp(v.x + dx, 600 * v.k),
      y: clamp(v.y + dy, 480 * v.k),
    }));
  }
  const zoom = (factor: number) => setView((v) => magnify(v, v.k * factor));
  return (
    <div className="atlas">
      <svg
        ref={ref}
        style={{ "--town-border": Math.min(0.35, 2 / view.k) } as CSSProperties}
        viewBox="-75 -113 1150 1070"
        tabIndex={0}
        role="group"
        aria-label="Mapa de alquiler. Usa las flechas para moverte, más o menos para acercar o alejar e Inicio para centrar."
        onKeyDown={(e) => {
          const step: Record<string, () => void> = {
            ArrowDown: () => shift(0, -65),
            ArrowUp: () => shift(0, 65),
            ArrowLeft: () => shift(65, 0),
            ArrowRight: () => shift(-65, 0),
            "+": () => zoom(1.5),
            "-": () => zoom(1 / 1.5),
            Home: reset,
          };
          if (step[e.key]) {
            e.preventDefault();
            step[e.key]();
          }
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          pointers.current.set(e.pointerId, point(e.clientX, e.clientY));
          touch.current =
            pointers.current.size === 1 ? { x: e.clientX, y: e.clientY } : null;
          ref.current!.setPointerCapture(e.pointerId);
          setTip(null);
        }}
        onPointerMove={(e) => {
          const current = pointers.current,
            last = current.get(e.pointerId);
          if (!last) {
            const p = at(e.target);
            setTip(
              p && e.pointerType === "mouse"
                ? { p, x: e.clientX, y: e.clientY }
                : null,
            );
            return;
          }
          const next = point(e.clientX, e.clientY);
          if (
            touch.current &&
            Math.hypot(
              e.clientX - touch.current.x,
              e.clientY - touch.current.y,
            ) > 5
          )
            touch.current = null;
          if (current.size === 2) {
            const other = Array.from(current.values()).find((v) => v !== last)!;
            const distance = (p: XY) =>
              Math.hypot(p.x - other.x, p.y - other.y);
            const ratio = distance(next) / Math.max(1, distance(last));
            setView((v) => magnify(v, v.k * ratio, other));
          } else shift(next.x - last.x, next.y - last.y);
          current.set(e.pointerId, next);
        }}
        onPointerLeave={() => setTip(null)}
        onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId);
          touch.current = null;
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          const p = at(document.elementFromPoint(e.clientX, e.clientY));
          if (touch.current && p) {
            setTip(null);
            select(p);
          }
          touch.current = null;
        }}
      >
        <defs>
          {patterns &&
            palette.map((color, i) => (
              <pattern
                id={"shade-" + i}
                key={i}
                width={10 / view.k}
                height={10 / view.k}
                patternUnits="userSpaceOnUse"
                viewBox="0 0 10 10"
              >
                <rect width="10" height="10" fill={color} />
                <path
                  d={
                    [
                      "M2 5h6",
                      "M5 2v6",
                      "M2 2l6 6",
                      "M2 2l6 6M2 8l6-6",
                      "M0 5h10M5 0v10",
                    ][i]
                  }
                  stroke="#183451"
                  strokeWidth="1.2"
                />
              </pattern>
            ))}
          {palette.map((color, i) => (
            <pattern
              id={"ref-" + i}
              key={i}
              width={8 / view.k}
              height={8 / view.k}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(35)"
            >
              <rect
                width={8 / view.k}
                height={8 / view.k}
                fill={patterns ? "url(#shade-" + i + ")" : color}
              />
              <rect
                width={2.2 / view.k}
                height={8 / view.k}
                fill="#ffffff"
                opacity=".68"
              />
            </pattern>
          ))}
        </defs>
        <g
          transform={`translate(${500 + view.x} ${400 + view.y}) scale(${view.k}) translate(-500 -400)`}
        >
          {data.land.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="var(--land)"
              stroke="var(--shore)"
              fillRule="evenodd"
            />
          ))}
          <g className="geo">
            <text x="795" y="45">
              FRANCIA
            </text>
            <text transform="translate(85 490) rotate(-82)">PORTUGAL</text>
            <text x="355" y="850">
              MARRUECOS
            </text>
            <text className="sea" x="439" y="7">
              Mar Cantábrico
            </text>
            <text className="sea" x="882" y="590">
              Mar Mediterráneo
            </text>
            <text className="sea" x="-6" y="285" transform="rotate(-75 -6 285)">
              Atlántico
            </text>
          </g>
          <rect
            x="-65"
            y="675"
            width="228"
            height="123"
            rx="10"
            fill="var(--water)"
            stroke="var(--shore)"
            strokeWidth="1.2"
          />
          <text x="50" y="787" className="geo">
            CANARIAS
          </text>
          <Shapes
            list={municipal ? data.towns : data.provinces}
            b={b}
            filter={filter}
            byUnit={byUnit}
          />
          {municipal &&
            data.provinces.map((p) => (
              <path
                key={p.id}
                d={p.d}
                stroke="white"
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.1"
                fill="none"
                pointerEvents="none"
              />
            ))}
          {cities.map((t) => (
            <g
              key={t.id}
              transform={`translate(${t.x} ${t.y}) scale(${1 / view.k})`}
              className={municipal ? "city" : "city provinceLabel"}
              style={{ fontSize: labelSize }}
              opacity={filter >= 0 && band(t) !== filter ? 0.25 : 1}
            >
              {municipal && (
                <circle
                  data-id={t.id}
                  r="4.3"
                  stroke="white"
                  strokeWidth="1.7"
                />
              )}
              <text
                y={municipal ? -10 - labelSize * 1.15 : -3}
                data-id={t.id}
                aria-label={
                  showUnit
                    ? [
                        t.name,
                        t.unitRent && unitPrice(t.unitRent.value),
                        unitSource(t),
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : undefined
                }
              >
                {t.name.split("/")[0]}
                {showUnit ? (
                  <tspan className="mapUnit" x="0" dy="1.15em">
                    {unitText(t)}
                  </tspan>
                ) : (
                  t.rent !== null && (
                    <tspan x="0" dy="1.2em">
                      {euro(Math.round(t.rent))}
                    </tspan>
                  )
                )}
              </text>
            </g>
          ))}
          {focus && (
            <g data-id={focus.id}>
              <path
                d={focus.d}
                fill="none"
                stroke="#14233d"
                strokeWidth={3 / view.k}
                pointerEvents="none"
              />
              <g
                transform={`translate(${focus.x} ${focus.y}) scale(${(labelSize > 25 ? 2 : 1.45) / view.k})`}
              >
                <MapPin
                  x="-14"
                  y="-28"
                  width="28"
                  height="28"
                  color="#fff"
                  fill="#1c55d6"
                  data-id={focus.id}
                />
              </g>
            </g>
          )}
        </g>
      </svg>

      <div className="mapLayers">
        <div className="toggle" role="group" aria-label="Colorear mapa por">
          {["Presupuesto", "€/m²"].map((name, i) => (
            <button
              key={name}
              className={byUnit === !!i ? "selected" : ""}
              aria-pressed={byUnit === !!i}
              title={
                i
                  ? "Alquiler por metro cuadrado al mes"
                  : "Alquiler según tu presupuesto"
              }
              onClick={() => {
                setByUnit(!!i);
                setFilter(-1);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {municipal && (
          <label className="proxySwitch">
            <input
              type="checkbox"
              aria-label="Usar el precio provincial si falta el local"
              checked={allAreas}
              onChange={(e) => {
                setFilter(-1);
                setAllAreas(e.target.checked);
              }}
            />
            <i />
            <span>Usar el precio provincial si falta el local</span>
            <span>Ref. provincial</span>
          </label>
        )}
      </div>
      <div className="tools">
        {search}
        <button className="sizeTag" onClick={openSize}>
          <SlidersHorizontal />
          {size ? size + " m² · Estimación" : "Alquiler de referencia"}
        </button>

        <div className="toggle">
          {["Provincias", "Municipios"].map((s, i) => (
            <button
              key={s}
              aria-pressed={!!i === municipal}
              className={!!i === municipal ? "selected" : ""}
              onClick={() => {
                toggle(!!i);
                setFilter(-1);
                if (municipal !== !!i) clear();
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <button className="mobile primary adjust" onClick={openPanel}>
        <SlidersHorizontal />
        {euro(b.max)} / mes
      </button>
      {focus && (
        <div className="pin">
          <button onClick={() => select(focus)}>
            <MapPin />
            <span>
              {focus.name}
              <small>
                {focus.rent ? euro(focus.rent) + "/mes" : "Sin precio"}
                {focus.unitRent && " · " + unitText(focus)}
              </small>
            </span>
            <ChevronRight />
          </button>
          <button aria-label="Quitar marcador" onClick={reset}>
            <X />
          </button>
        </div>
      )}
      <div className="controls">
        {[Plus, Minus, LocateFixed, wide ? Minimize : Maximize].map(
          (Icon, i) => {
            const text = [
              "Acercar",
              "Alejar",
              "Centrar",
              wide ? "Restaurar mapa" : "Ampliar mapa",
            ][i];
            return (
              <button
                key={i}
                aria-label={text}
                title={text}
                onClick={() =>
                  [() => zoom(1.5), () => zoom(1 / 1.5), reset, expand][i]()
                }
              >
                <Icon />
              </button>
            );
          },
        )}
      </div>
      {filter >= 0 && !focus && (
        <button className="pin" onClick={() => setFilter(-1)}>
          <i style={{ background: palette[filter] }} />
          {bands[filter]}
          {byUnit && filter !== 4 ? " €/m²" : ""} ·{" "}
          {(municipal ? data.towns : data.provinces)
            .filter((t) => band(t) === filter)
            .length.toLocaleString("de-DE")}{" "}
          {municipal ? "municipios" : "provincias"}
          <X />
        </button>
      )}
      <div
        className="legend"
        role="group"
        aria-label={
          byUnit
            ? "Alquiler mensual por metro cuadrado"
            : "Resaltar por accesibilidad"
        }
      >
        {byUnit && <b>€/m²</b>}
        {bands
          .filter((_, i) => (municipal && !allAreas) || i !== 4)
          .map((s, i) => (
            <button
              key={s}
              aria-pressed={filter === i}
              onClick={() => setFilter(filter === i ? -1 : i)}
              title={"Resaltar · " + s}
            >
              <i
                style={{
                  background: palette[i],
                  display: "inline-grid",
                  placeItems: "center",
                  fontStyle: "normal",
                  color: "#172e43",
                  lineHeight: "1",
                }}
              >
                {patterns && (
                  <span aria-hidden="true">
                    {["−", "|", "\\", "×", "+"][i]}
                  </span>
                )}
              </i>
              {s}
            </button>
          ))}
      </div>
      <small className="credit">
        Idealista · INCASÒL · SERPAVI · © EuroGeographics
      </small>
      {tip && (
        <div
          className="tip"
          style={{
            left: tip.x > innerWidth - 300 ? tip.x - 280 : tip.x + 16,
            top: tip.y > innerHeight / 2 ? undefined : tip.y + 16,
            bottom:
              tip.y > innerHeight / 2 ? innerHeight - tip.y + 16 : undefined,
          }}
        >
          <b>{tip.p.name}</b>
          <div className="tipUnit">
            {tip.p.unitRent && unitPrice(tip.p.unitRent.value)}
            <small>{unitSource(tip.p)}</small>
          </div>
          <p>
            {tip.p.rent
              ? euro(tip.p.rent) + "/mes · " + b.effort(tip.p.rent)
              : "Sin precio"}
            {tip.p.reference?.kind === "offer" && (
              <small>Para un piso de {tip.p.reference.area} m²</small>
            )}
            {tip.p.rent &&
              (tip.p.reference?.kind === "deposit" ||
                (tip.p.unitRent?.kind === "province" && !tip.p.proxy) ||
                !tip.p.unitRent) && <small>{origin(tip.p)}</small>}
          </p>
          <Badge place={tip.p} b={b} />
        </div>
      )}
    </div>
  );
}
