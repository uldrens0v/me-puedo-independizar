import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Modal } from "./ui";
import captions from "./recorrido.srt?raw";
import "./video.css";
const chapters = [
  [0, "El piso de Zaragoza"],
  [9, "Gastos y ahorro"],
  [13.8, "Saldo y esfuerzo"],
  [23.1, "Compartir entre dos"],
  [30.64, "Buscar en Idealista"],
] as const;
const transcript = captions
  .trim()
  .split(/\r?\n\r?\n/)
  .map((entry) => entry.split(/\r?\n/).slice(2).join(" "))
  .join(" ");
export function Video({
  close,
  tryDemo,
}: {
  close: () => void;
  tryDemo: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const [failed, fail] = useState(false);
  const [ready, setReady] = useState(false);
  const [at, time] = useState(0);
  useEffect(() => {
    const el = player.current!;
    const ac = new AbortController();
    let src = "";
    const embedded = document.getElementById("videoData")?.textContent;
    async function load() {
      try {
        if (embedded) {
          el.src = embedded;
          return;
        }
        const res = await fetch("./ejemplo-zaragoza.mp4", {
          signal: ac.signal,
        });
        if (!res.ok) throw Error();
        const data = await res.blob();
        if (ac.signal.aborted) return;
        src = URL.createObjectURL(data);
        el.src = src;
      } catch {
        if (!ac.signal.aborted) fail(true);
      }
    }
    void load();
    return () => {
      ac.abort();
      el.pause();
      if (src) URL.revokeObjectURL(src);
    };
  }, []);
  function jump(sec: number) {
    const v = player.current;
    if (!v) return;
    v.currentTime = sec;
    void v.play().catch(() => v.focus());
  }
  return (
    <Modal title="Un piso en Zaragoza" close={close} variant="watchDialog">
      <div className="watchGrid">
        <div hidden={failed}>
          <video
            ref={player}
            controls
            playsInline
            aria-label="Ejemplo de Zaragoza, con subtítulos en español"
            onLoadedMetadata={() => setReady(true)}
            onError={() => fail(true)}
            onTimeUpdate={(e) => time(e.currentTarget.currentTime)}
          />
        </div>
        {failed && (
          <p role="status">
            No se ha podido reproducir el vídeo. Puedes leer la transcripción y
            probar el ejemplo.
          </p>
        )}
        <div className="watchText">
          <h3>¿Te alcanza con 1.800 € al mes?</h3>
          <p>Un piso de 800 €, otros 500 € de gastos y 200 € de ahorro.</p>
          <button className="gPrimary" onClick={tryDemo}>
            Probar con estas cifras <ArrowRight />
          </button>
          {!failed && (
            <div
              role="group"
              className="chapters"
              aria-label="Capítulos del vídeo"
            >
              {chapters.map(([sec, label], i) => (
                <button
                  type="button"
                  key={label}
                  disabled={!ready}
                  aria-current={
                    at >= sec && at < (chapters[i + 1]?.[0] ?? Infinity)
                      ? "step"
                      : undefined
                  }
                  onClick={() => jump(sec)}
                >
                  <span>0:{String(Math.floor(sec)).padStart(2, "0")}</span>
                  {label}
                </button>
              ))}
            </div>
          )}
          <details className="workDetail">
            <summary>Transcripción</summary>
            <p>{transcript}</p>
          </details>
        </div>
      </div>
    </Modal>
  );
}
