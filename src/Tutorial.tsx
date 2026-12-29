import { ArrowRight, ArrowLeft, Compass } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./tutorial.css";

export const tourPages = [
  [
    "Explorar",
    "Ver el mapa",
    "Toca una zona para ver el alquiler. El verde indica que entra en tu presupuesto y el rayado señala una referencia provincial.",
  ],
  [
    "Ranking",
    "Ver el ranking",
    "Filtra por provincia o activa «Solo asequibles» para encontrar municipios dentro de tu límite.",
  ],
  [
    "Comparar",
    "Comparar zonas",
    "Busca hasta tres zonas para comparar el alquiler y el dinero que te quedaría cada mes.",
  ],
  [
    "Ofertas",
    "Ver ofertas de empleo",
    "Prueba dos ofertas de trabajo. Cambia el sueldo y la ciudad para comparar cuánto te quedaría en cada caso.",
  ],
  [
    "Guardados",
    "Ver guardados",
    "Pulsa el marcador de una ficha para guardar la zona aquí y volver a consultarla.",
  ],
  [
    "Plan de mudanza",
    "Planificar la mudanza",
    "Revisa la fianza, el reparto del alquiler y tus ahorros para saber cuánto dinero necesitas antes de mudarte.",
  ],
] as const;

export function Tutorial({
  children,
  exit,
  next,
  back,
  focus = false,
}: {
  children: ReactNode;
  exit: () => void;
  next?: { label: string; action: () => void };
  back?: () => void;
  focus?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!focus || !panel.current) return;
    const el = panel.current;
    // Wait until the containing native dialog is open before moving focus.
    const id = requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(id);
  }, [focus]);
  return (
    <div
      className="tutorial"
      role="group"
      aria-label="Tutorial"
      ref={panel}
      tabIndex={-1}
      aria-describedby="tourTip"
    >
      <div className="tourHeading">
        <b>
          <Compass aria-hidden="true" />
          Tutorial
        </b>
        <button type="button" onClick={exit}>
          Saltar tutorial
        </button>
      </div>
      <div id="tourTip">{children}</div>
      {next && (
        <div className="tourNav">
          {back && (
            <button
              type="button"
              onClick={back}
              aria-label="Paso anterior del tutorial"
            >
              <ArrowLeft />
            </button>
          )}
          <button type="button" onClick={next.action}>
            {next.label}
            <ArrowRight />
          </button>
        </div>
      )}
    </div>
  );
}

export function MapTour({
  step,
  advance,
  exit,
}: {
  step: number;
  advance: (step: number) => void;
  exit: () => void;
}) {
  const next = tourPages[step + 1];
  return (
    <Tutorial
      focus
      exit={exit}
      back={step ? () => advance(step - 1) : undefined}
      next={{
        label: next?.[1] ?? "Terminar tutorial",
        action: () => advance(step + 1),
      }}
    >
      {tourPages[step][2]}
    </Tutorial>
  );
}
