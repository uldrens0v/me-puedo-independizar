import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { Accessibility, List } from "lucide-react";
import { Modal } from "./ui";
import "./access.css";
const options = {
  larger: "Texto más grande",
  contrast: "Alto contraste",
  patterns: "Mapa con tramas para distinguir colores",
  still: "Reducir movimiento",
  skip: "No volver a mostrar el tutorial",
};
type Key = keyof typeof options;
type Settings = Partial<Record<Key, boolean>>;
const key = "viveaqui.access";
export function settings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.fromEntries(
      Object.keys(options)
        .filter((k) => raw?.[k] === true)
        .map((k) => [k, true]),
    );
  } catch {
    return {};
  }
}
const Context = createContext<{ prefs: Settings; toggle: (k: Key) => void }>({
  prefs: {},
  toggle: () => {},
});
export function Preferences({ children }: { children: ReactNode }) {
  const [prefs, set] = useState(settings);
  function toggle(k: Key) {
    const changed = { ...prefs, [k]: !prefs[k] };
    set(changed);
    try {
      localStorage.setItem(key, JSON.stringify(changed));
      if (changed.skip) {
        localStorage.removeItem("viveaqui.tutorial.salt");
        localStorage.removeItem("viveaqui.tutorial");
      }
    } catch {
      /* The preference still works for this session. */
    }
  }
  useLayoutEffect(() => {
    document.documentElement.dataset.read = (Object.keys(options) as Key[])
      .filter((k) => prefs[k])
      .join(" ");
  }, [prefs]);
  return <Context value={{ prefs, toggle }}>{children}</Context>;
}
export const usePatterns = () => !!useContext(Context).prefs.patterns;
export function Access({
  directory,
  hideTips,
}: {
  directory?: () => void;
  hideTips: () => void;
}) {
  const [open, show] = useState(false);
  const { prefs, toggle } = useContext(Context);
  return (
    <>
      <button
        className="accessButton"
        aria-label="Accesibilidad"
        title="Accesibilidad"
        onClick={() => show(true)}
      >
        <Accessibility />
      </button>
      {open && (
        <Modal
          title="Accesibilidad"
          variant="accessDialog"
          close={() => show(false)}
        >
          {(Object.keys(options) as Key[]).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={!!prefs[k]}
                onChange={(e) => {
                  toggle(k);
                  if (k === "skip" && e.target.checked) hideTips();
                }}
              />
              {options[k]}
            </label>
          ))}
          {directory && (
            <button
              className="primary"
              onClick={() => {
                show(false);
                directory();
              }}
            >
              <List />
              Ver el mapa como lista
            </button>
          )}
          <button className="link" onClick={() => show(false)}>
            Listo
          </button>
        </Modal>
      )}
    </>
  );
}
