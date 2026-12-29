// The trace endpoint is served by our own Cloudflare origin. Never send a
// visitor's address, local salt or visit history to another service.
export async function visitKey(): Promise<string | null> {
  if (
    document.getElementById("snapshot") ||
    location.hostname !== "me-puedo-independizar.pages.dev"
  )
    return null;
  try {
    const response = await fetch("/cdn-cgi/trace", {
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(1200),
    });
    if (!response.ok) return null;
    const ip = /^ip=([a-f0-9:.]{3,45})$/im.exec(await response.text())?.[1];
    if (!ip) return null;
    const key = "viveaqui.tutorial.salt";
    let salt = localStorage.getItem(key);
    if (!salt) {
      salt = crypto.randomUUID();
      localStorage.setItem(key, salt);
    }
    const bytes = new TextEncoder().encode(salt + ":" + ip);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return btoa(String.fromCharCode(...new Uint8Array(digest, 0, 16)));
  } catch {
    return null;
  }
}

export function firstVisit(network: string | null) {
  try {
    const key = "viveaqui.tutorial";
    const saved = localStorage.getItem(key);
    let recent: string[] = [];
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed))
        recent = parsed.filter((x) => typeof x === "string");
    }
    if (network) {
      const seen = recent.includes(network);
      localStorage.setItem(
        key,
        JSON.stringify(
          [network, ...recent.filter((x) => x !== network)].slice(0, 12),
        ),
      );
      return !seen;
    }
    // A slow connection, a static mirror or an offline copy needs no IP.
    if (!saved) localStorage.setItem(key, "[]");
    return !saved;
  } catch {
    // Private mode or blocked storage must never prevent access to the guide.
    return true;
  }
}
