import { defineConfig } from "vite";

// Las URL de previsualización incluyen un prefijo con el identificador de la compilación.
function siteUrl(deployment: string | undefined) {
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
  define: {
    "import.meta.env.SITE_URL": JSON.stringify(
      siteUrl(process.env.CF_PAGES_URL),
    ),
  },
});
