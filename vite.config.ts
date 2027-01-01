import { defineConfig } from "vite";
import { icons } from "./scripts/icons";

// Las URL de previsualización incluyen un prefijo con el identificador de la compilación.
function siteUrl(deployment: string | undefined, custom?: string) {
  if (custom) {
    const url = new URL(custom);
    if (
      url.protocol !== "https:" ||
      url.href !== url.origin + "/" ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(url.host)
    )
      throw new Error("PUBLIC_SITE_URL debe ser un dominio HTTPS sin ruta");
    return url.href;
  }
  if (!deployment) return "https://me-puedo-independizar.pages.dev/";
  const { hostname } = new URL(deployment);
  const project = hostname.match(/(?:^|\.)([a-z0-9-]+\.pages\.dev)$/);
  if (!project)
    throw new Error(
      "CF_PAGES_URL debe identificar un proyecto de Cloudflare Pages",
    );
  return `https://${project[1]}/`;
}

export default defineConfig({
  plugins: [icons("site")],
  define: {
    "import.meta.env.SITE_URL": JSON.stringify(
      siteUrl(process.env.CF_PAGES_URL, process.env.PUBLIC_SITE_URL),
    ),
  },
});
