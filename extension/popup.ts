import { euro } from "../src/finance";
import { forecast, defaultFund, emptyHome, verdict } from "../src/moving";
import { encodePlan } from "../src/planFile";
import { supported, readListing } from "./rent";
declare const chrome: {
  tabs: {
    query: (q: {
      active: true;
      currentWindow: true;
    }) => Promise<{ id?: number; url?: string }[]>;
  };
  scripting: {
    executeScript: (o: {
      target: { tabId: number };
      func: typeof readListing;
    }) => Promise<{ result?: number | null }[]>;
  };
};
const form = document.querySelector("form")!;
const input = (id: string) =>
  document.querySelector<HTMLInputElement>("#" + id)!;
const value = (id: string) => input(id).valueAsNumber;
const save = document.querySelector<HTMLButtonElement>("#save")!;
const detect = document.querySelector<HTMLButtonElement>("#detect")!;
function text(id: string, message: string) {
  document.getElementById(id)!.textContent = message;
}
function snapshot() {
  const plan = {
    salary: value("net"),
    other: 0,
    pair: false,
    expenses: value("expenses"),
    save: value("saving"),
    limit: value("limit"),
  };
  const home = { ...emptyHome, price: value("price"), parts: value("parts") };
  return {
    plan,
    move: { home, fund: defaultFund, list: [] },
    size: 0,
    allAreas: true,
    spending: null,
  };
}
function calculate() {
  save.disabled = !form.checkValidity();
  if (save.disabled) {
    text("status", "Revisa los importes");
    text(
      "details",
      "Indica el precio total, tu sueldo y los gastos de tu parte.",
    );
    return;
  }
  const { plan, move } = snapshot();
  const result = forecast(plan, move.home, null, move.fund)!;
  text("status", verdict(result));
  text(
    "details",
    "Tu parte " +
      euro(result.ownRent) +
      " · " +
      result.effort +
      " del neto. Saldo tras ahorrar " +
      euro(result.balance) +
      ". Primer mes y fianza de un mes " +
      euro(result.entry) +
      ".",
  );
}
form.addEventListener("input", calculate);
form.addEventListener("submit", (e) => e.preventDefault());
detect.onclick = async () => {
  detect.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab?.id || !supported(tab.url ?? "")) {
      text(
        "notice",
        "Usa Idealista, Fotocasa, pisos.com, habitaclia o yaencontre. También puedes escribir el alquiler.",
      );
      return;
    }
    const [entry] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readListing,
    });
    if (!entry?.result) throw new Error();
    input("price").value = String(entry.result);
    text(
      "notice",
      "Precio detectado. Comprueba el importe y si incluye gastos.",
    );
    calculate();
  } catch {
    text(
      "notice",
      "No pude confirmar un único alquiler mensual. Revisa el precio y escríbelo a mano.",
    );
  } finally {
    detect.disabled = false;
  }
};
save.onclick = () => {
  if (!form.reportValidity()) return;
  const url = URL.createObjectURL(
    new Blob([encodePlan(snapshot())], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Alquiler.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
