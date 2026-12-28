# Publicación de la web

[Aplicación](https://me-puedo-independizar.pages.dev/) · [Ejecuciones](https://github.com/uldrens0v/me-puedo-independizar/actions) · [Flujo de trabajo](../.github/workflows/pages.yml)

Este proyecto sirve una web estática. Vite compila con `--base=./` para resolver el JavaScript, las fuentes y `map.json` desde la carpeta que contiene `index.html`. La aplicación funciona en la raíz de Cloudflare Pages y también bajo el prefijo `/me-puedo-independizar/`. No necesita claves de API, base de datos ni cuentas de usuario.

## Cloudflare Pages con GitHub

1. Abre [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) y elige **Create application → Continue to Pages** (o **Get started**) → **Import an existing Git repository**.
2. En GitHub, autoriza únicamente el repositorio `uldrens0v/me-puedo-independizar`.
3. El proyecto usa el nombre `me-puedo-independizar`, rama `main`, preset **None**, comando `npm run build` y salida `dist`. Deja la raíz del proyecto por defecto y pulsa **Save and Deploy**.
4. Comprueba el enlace de producción que muestre Cloudflare. Al conectar GitHub, cada envío a `main` inicia una compilación en Cloudflare independiente de GitHub Actions.

Cloudflare proporciona `CF_PAGES_URL` en la compilación. Vite obtiene el dominio público del proyecto y elimina el prefijo temporal de los despliegues de prueba para generar la URL canónica y los enlaces de Open Graph. Para comprobar una publicación, sustituye el dominio de ejemplo por el asignado.

```sh
CF_PAGES_URL=https://me-puedo-independizar.pages.dev npm run build
python3 scripts/check-site.py https://me-puedo-independizar.pages.dev/
```

[Documentación de la integración con Git](https://developers.cloudflare.com/pages/get-started/git-integration/)

## GitHub Pages

- En **Settings → Pages → Build and deployment**, la fuente es **GitHub Actions**.
- La rama de desarrollo y publicación es `main`. Los cambios propuestos mediante una pull request ejecutan las pruebas sin desplegar.
- El trabajo de compilación solo puede leer el contenido. El de publicación recibe permisos de escritura en Pages y de emisión de identidad de corta duración.
- Se publica únicamente `dist/`. Los escenarios personales, las capturas de las pruebas, el repositorio y las dependencias de desarrollo quedan fuera.
- El dominio de la página personal se administra en su propio repositorio. Este proyecto no añade un archivo `CNAME`. La dirección [uldrens0v.github.io/me-puedo-independizar/](https://uldrens0v.github.io/me-puedo-independizar/) redirige al dominio de la cuenta. Comparte directamente el enlace HTTPS de arriba. Si el primer salto de Pages usa HTTP, la página cambia a HTTPS en el navegador. Esto no sustituye la protección de la primera petición.

## Publicar una actualización

Instala las dependencias de navegador siguiendo el [README](../README.md). Antes de integrar un cambio en `main`, ejecuta

```sh
npm ci
npm run coverage
npm run offline
npm run e2e
```

Tras cada envío a `main`, la automatización compila, prueba y publica los archivos de esa versión. También se puede repetir desde **Actions → Pruebas y publicación → Run workflow**.

## Verificar la publicación

Para comprobar el acceso público utiliza una ventana privada, pulsa **Ir al mapa**, busca `50297` y abre **Planificar mudanza**. Comprueba el mapa, el selector de profesión y la carga del precio de referencia. El script de verificación descarga los archivos sin credenciales y los compara byte a byte con `dist/`. Usa la URL HTTPS final con la barra de cierre y el mismo commit que se desplegó.

```sh
python3 scripts/check-site.py https://me-puedo-independizar.pages.dev/
```

Si hay una redirección, utiliza la URL HTTPS de destino. Si aparece un 404, comprueba la fuente elegida en Pages, la última ejecución correcta y la ubicación del archivo `index.html`. Si se carga el documento pero falta el mapa, comprueba que `map.json` se sirva junto a él. Una caché desactualizada puede devolver un HTML anterior durante unos minutos.

Para volver a una versión anterior, crea una reversión del cambio problemático en una rama de trabajo y revísala antes de integrarla en `main`. El mismo flujo volverá a publicar el proyecto sin reescribir el historial.

## Cambiar de propietario o de ruta

Actualiza los enlaces absolutos en la documentación y la URL predeterminada de Cloudflare Pages en [vite.config.ts](../vite.config.ts). Antes de reutilizar el proyecto, revisa [las fuentes y sus condiciones](../INVESTIGACION.md).
