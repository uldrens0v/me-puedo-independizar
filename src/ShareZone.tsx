import { useState } from "react";
import { Link2 } from "lucide-react";
export function ShareZone({ id }: { id: string }) {
  const [state, set] = useState<"idle" | "copied" | "manual">("idle");
  if (
    document.getElementById("snapshot") ||
    !/^https?:$/.test(location.protocol)
  )
    return null;
  const link = new URL(location.pathname, location.origin);
  link.hash = "zona=" + id;
  return (
    <div className="shareZone">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link.href);
            set("copied");
          } catch {
            set("manual");
          }
        }}
      >
        <Link2 aria-hidden="true" />
        Copiar enlace de la zona
      </button>
      <small role="status">
        {state === "copied"
          ? "Enlace copiado. Solo incluye el código de la zona."
          : state === "manual"
            ? "Copia este enlace. Solo contiene el código de la zona."
            : ""}
      </small>
      {state === "manual" && (
        <input
          readOnly
          aria-label="Enlace de la zona"
          value={link.href}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
