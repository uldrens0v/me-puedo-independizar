# Publicación de la web

[Aplicación](https://me-puedo-independizar.pages.dev/) · [Ejecuciones](https://github.com/uldrens0v/me-puedo-independizar/actions) · [Flujo de trabajo](../.github/workflows/pages.yml)

Este proyecto sirve una web estática. Vite compila con `--base=./` para resolver el JavaScript, las fuentes y `map.json` desde la carpeta que contiene `index.html`. La aplicación funciona en la raíz de Cloudflare Pages y también bajo el prefijo `/me-puedo-independizar/`. No necesita claves de API, base de datos ni cuentas de usuario.

## Conectar un dominio propio a Cloudflare Pages

1. Si tienes GitHub Student, consulta la [oferta de Name.com](https://www.name.com/partner/github-students). Comprueba el precio de la renovación y que el importe del primer año sea el esperado antes de registrar.
2. Para usar un dominio raíz, por ejemplo `mepuedoindependizar.app`, añade el dominio como zona en la misma cuenta de Cloudflare que aloja el proyecto. Elige el plan gratuito. Si el dominio ya tiene web o correo, comprueba los registros DNS existentes antes de cambiar los servidores de nombres en el registrador por los que indica Cloudflare.
3. En **Workers & Pages → me-puedo-independizar → Custom domains → Set up a custom domain**, introduce el dominio y comprueba que esté activo y abra con HTTPS. Consulta la [guía de Cloudflare](https://developers.cloudflare.com/pages/configuration/custom-domains/).
4. En **Settings → Variables and Secrets** del proyecto de Pages, crea la variable de producción `PUBLIC_SITE_URL` con la URL completa, por ejemplo `https://mepuedoindependizar.app/`. Vuelve a compilar. El valor se usa en los enlaces canónicos, la vista previa al compartir, el mapa del sitio y la tarjeta del observatorio. Si la dejas vacía se mantiene la dirección de Pages.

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

## Directorio, PWA y extensión

El comando de compilación genera `dist/alquiler/`, `robots.txt`, `sitemap.xml`, el manifiesto y `sw.js`. Publica el contenido de `dist` completo y conserva las subcarpetas. Configura la URL canónica en Vite antes de compilar para otro dominio. El directorio genera páginas estáticas por código INE con barra final, por ejemplo `/alquiler/50/`.

El trabajador de servicio se registra en la web compilada en HTTPS o localhost. Almacena el HTML principal, la base municipal, los recursos de Vite, el manifiesto, los iconos y avisos. Nunca incluye los archivos del usuario, parámetros personales, la respuesta de red de Cloudflare ni páginas de anuncios. El directorio estático requiere conexión. Una revisión nueva se activa al cerrar las pestañas de la anterior. Para comprobarla, abre la web, espera la confirmación en **Usar sin conexión**, cierra las pestañas y vuelve a entrar.

La extensión se distribuye por separado. El ZIP de la web no contiene la extensión. Consulta [las instrucciones de instalación manual](../extension/LEEME.md).


El vídeo de 44 segundos se sirve desde `ejemplo-zaragoza.mp4`. La web lo pide al abrir el reproductor. El trabajador de servicio guarda una copia después de la descarga si el navegador lo permite. El HTML autónomo lo incluye en sus propios datos. El lector de la transcripción y la simulación siguen disponibles ante un fallo de reproducción.
