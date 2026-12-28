import { money } from "./finance";

// AEAT, algoritmo 2026, pp. 22–33. Rendimientos regulares de un pagador.
// Orden PJC/297/2026, arts. 3, 4, 17 y 18 y cotización por desempleo.
export const defaultsPay = {
  job: "",
  mode: "gross" as "gross" | "net",
  gross: "",
  net: "",
  children: 0,
  toddlers: 0,
  full: false,
  family: "general",
  disability: "none",
  extra: 0,
  payCount: 12,
  ordinaryOnly: false,
  contract: "permanent",
  age: 0,
  minimum: 1424.4,
  cityTax: false,
};
export type PayProfile = typeof defaultsPay;

function scale(n: number) {
  const thresholds = [
    [300000, 125901.5, 0.47],
    [60000, 17901.5, 0.45],
    [35200, 8725.5, 0.37],
    [20200, 4225.5, 0.3],
    [12450, 2365.5, 0.24],
    [0, 0, 0.19],
  ];
  const [base, due, rate] = thresholds.find(([floor]) => n >= floor)!;
  return money(due + (n - base) * rate);
}

export function payroll(p: PayProfile) {
  const gross = money(Number(p.gross));
  if (!(gross > 0 && gross <= 1000000)) return null;
  const n = p.children;
  const family = n === 0 && p.family === "single" ? "general" : p.family;
  const disabled = p.disability !== "none";
  const severe = p.disability === "high";
  const help = severe || p.disability === "assisted";
  const unemployment = p.contract !== "permanent" && !disabled ? 0.016 : 0.0155;
  const base = Math.min(Math.max(gross, p.minimum * 12), 5101.2 * 12);
  const solidarity = (edge: number, top: number, rate: number) =>
    Math.max(0, Math.min(gross, top * 12) - edge * 12) * rate;
  const contribution = money(
    base * (0.047 + unemployment + 0.001 + 0.0015) +
      solidarity(5101.2, 5611.32, 0.0019) +
      solidarity(5611.32, 7651.8, 0.0021) +
      solidarity(7651.8, Infinity, 0.0024),
  );
  const rnt = money(Math.max(0, gross - contribution));
  const reduction = money(
    rnt <= 14852
      ? 7302
      : rnt <= 17673.52
        ? 7302 - 1.75 * (rnt - 14852)
        : rnt < 19747.5
          ? 2364.34 - 1.14 * (rnt - 17673.52)
          : 0,
  );
  const taxable = money(
    Math.max(
      0,
      rnt -
        2000 -
        reduction -
        (help ? 7750 : disabled ? 3500 : 0) -
        (n > 2 ? 600 : 0),
    ),
  );
  const children =
    ([0, 2400, 5100, 9100][Math.min(n, 3)] +
      Math.max(0, n - 3) * 4500 +
      2800 * Math.min(n, p.toddlers)) *
    (p.full || family === "single" ? 1 : 0.5);
  const minimum =
    5550 +
    children +
    (p.age === 2 ? 2550 : p.age === 1 ? 1150 : 0) +
    (severe ? 9000 : disabled ? 3000 : 0) +
    (help ? 3000 : 0);
  const exempt = (
    family === "single"
      ? [0, 17644, 18694]
      : family === "spouse"
        ? [17197, 18130, 19262]
        : [15876, 16342, 16867]
  )[Math.min(n, 2)];
  let tax = Math.max(0, scale(taxable) - scale(minimum));
  if (gross <= 35200)
    tax = Math.min(tax, Math.max(0, money((gross - exempt) * 0.43)));
  const rate = Math.max(
    p.contract === "short" ? (p.cityTax ? 0.8 : 2) : 0,
    Math.floor((tax * (p.cityTax ? 4000 : 10000)) / gross + 1e-8) / 100,
  );
  const withheld = money((gross * rate) / 100);
  const annual = money(gross - contribution - withheld);
  const monthly = money(annual / 12);
  const payment = (gross * (1 - rate / 100)) / p.payCount;
  return {
    gross,
    contribution,
    withheld,
    rate,
    annual,
    monthly,
    ordinary: money(payment - contribution / 12),
    bonus: money(payment),
    taxable,
    minimum,
  };
}
