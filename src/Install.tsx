import { useEffect, useState } from "react";
import { Modal } from "./ui";
export function Install({ close }: { close: () => void }) {
  const local = !!document.getElementById("snapshot");
  const [ready, setReady] = useState(false);
  const installed = window.matchMedia("(display-mode: standalone)").matches;
  useEffect(() => {
    let active = true;
    if (!local && "serviceWorker" in navigator)
      navigator.serviceWorker.ready
        .then(() => {
          if (active) setReady(true);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [local]);
  return (
    <Modal title="Usar sin conexión" close={close} variant="labDialog">
      <h3 role="status">
        {local
          ? "Esta copia ya funciona sin internet"
          : ready
            ? "Mapa y calculadora disponibles sin conexión"
            : "Sin copia local confirmada"}
      </h3>
      {local ? (
        <p>
          Guarda el archivo HTML y ábrelo con el navegador siempre que quieras.
          Incluye los datos municipales.
        </p>
      ) : (
        <>
          <p>
            {ready
              ? "Puedes volver a abrir la app en este navegador. Cierra todas las pestañas de la app y entra con conexión para recibir nuevas versiones."
              : "Para preparar la copia, abre la web con internet en un navegador que permita guardar datos del sitio."}
          </p>
          {installed ? (
            <p>La app ya se está ejecutando en su propia ventana.</p>
          ) : (
            <>
              <h3>Añadir a la pantalla de inicio</h3>
              <p>
                <b>Android y ordenador</b> · En Chrome o Edge, abre el menú y
                selecciona «Instalar aplicación» o «Añadir a pantalla de inicio»
                si está disponible.
              </p>
              <p>
                <b>iPhone y iPad</b> · En Safari, pulsa Compartir y elige
                «Añadir a pantalla de inicio».
              </p>
            </>
          )}
        </>
      )}
      <p>
        Para conservar tus importes, usa «Guardar plan» en el plan de mudanza.
        Los enlaces a portales inmobiliarios requieren conexión.
      </p>
    </Modal>
  );
}
