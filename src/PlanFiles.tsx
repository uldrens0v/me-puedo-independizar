import { useRef, useState } from "react";
import { Download, FolderOpen } from "lucide-react";
import { decodePlan, encodePlan, type SnapshotData } from "./planFile";
import { euro, sum } from "./finance";
export function PlanFiles({
  current,
  places,
  restore,
}: {
  current: SnapshotData;
  places: Record<string, unknown>;
  restore: (s: SnapshotData) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<SnapshotData | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  function save() {
    const url = URL.createObjectURL(
      new Blob([encodePlan(current)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "Mi-plan-de-mudanza.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function load(file: File) {
    setLoading(true);
    setMessage("");
    setPending(null);
    try {
      if (file.size > 32768) throw new Error();
      setPending(decodePlan(await file.text(), places));
    } catch {
      setMessage(
        "Archivo incompatible. Selecciona un plan JSON descargado desde esta app. Tus datos siguen intactos.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="planFiles">
      <div className="actions">
        <button className="outline" onClick={save}>
          <Download />
          Guardar plan
        </button>
        <button
          className="outline"
          onClick={() => input.current?.click()}
          disabled={loading}
        >
          <FolderOpen />
          Abrir plan
        </button>
        <input
          aria-label="Archivo del plan"
          type="file"
          accept=".json,application/json"
          hidden
          ref={input}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }}
        />
      </div>
      <small>
        El archivo JSON guarda en tu dispositivo los importes, el desglose y las
        viviendas, incluidos los enlaces de anuncios. Excluye la profesión y los
        datos fiscales. Contiene información económica sin cifrar.
      </small>
      {message && <p role="status">{message}</p>}
      {pending && (
        <section className="summary">
          <b>
            {euro(sum(pending.plan))} netos al mes · {pending.move.list.length}{" "}
            viviendas en la lista
          </b>
          <p>
            Al abrirlo sustituirás el presupuesto, las opciones de alquiler y el
            plan actuales. La calculadora de nómina volverá al modo de sueldo
            neto.
          </p>
          <div className="actions">
            <button
              className="primary"
              onClick={() => {
                restore(pending);
                setPending(null);
                setMessage("Plan recuperado.");
                input.current?.closest("dialog")?.scrollTo(0, 0);
              }}
            >
              Restaurar plan
            </button>
            <button className="outline" onClick={() => setPending(null)}>
              Cancelar
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
