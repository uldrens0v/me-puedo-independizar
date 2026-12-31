export function supported(link: string) {
  try {
    const u = new URL(link);
    return (
      u.protocol === "https:" &&
      /^(www\.)?(idealista\.com|fotocasa\.es|pisos\.com|habitaclia\.com|yaencontre\.com)$/.test(
        u.hostname,
      )
    );
  } catch {
    return false;
  }
}

// Executed in the browser's isolated world. Self-contained, with a second
// origin check to handle a navigation between tab selection and injection.
export function readListing(): number | null {
  if (
    location.protocol !== "https:" ||
    !/^(www\.)?(idealista\.com|fotocasa\.es|pisos\.com|habitaclia\.com|yaencontre\.com)$/.test(
      location.hostname,
    )
  )
    return null;
  const heading = document.querySelector<HTMLElement>("h1")?.innerText ?? "";
  if (
    !heading ||
    /\b(venta|comprar|hipoteca|resultados|anuncios|pisos|casas|viviendas|inmuebles|habitaciones en alquiler)\b/i.test(
      heading,
    )
  )
    return null;
  const candidates = new Set<number>();
  const nodes = document.querySelectorAll<HTMLElement>(
    'h1, .info-data-price, .re-DetailHeader-price, .price, .price__value, [itemprop="price"], [class*="Price"], [class*="precio"], [data-testid*="price"]',
  );
  for (const el of Array.from(nodes).slice(0, 80)) {
    if (
      !el.getClientRects().length ||
      el.closest("aside, [hidden], del, s, footer, [aria-hidden=true]")
    )
      continue;
    const text = el.innerText.replace(/\s+/g, " ").trim();
    if (text.length > 180) continue;
    const match = text.match(
      /(?:^|[^\d.,])(\d{1,3}(?:[. ]\d{3})+|\d{1,5})(,\d{1,2})?\s*€\s*(?:\/\s*(?:mes|month)|al mes|mensuales)\b/i,
    );
    if (!match || /hipoteca|cuota|garaje|comunidad|desde|antes/i.test(text))
      continue;
    const amount = Number(
      match[1].replace(/[. ]/g, "") + (match[2] ?? "").replace(",", "."),
    );
    if (amount >= 30 && amount <= 25000) candidates.add(amount);
  }
  return candidates.size === 1 ? [...candidates][0] : null;
}
