# ¿Me puedo independizar?

[![Pruebas y publicación](https://github.com/uldrens0v/me-puedo-independizar/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/uldrens0v/me-puedo-independizar/actions/workflows/pages.yml)

Calcula cuánto puedes pagar de alquiler en España, compara municipios y estima cuánto tardarías en reunir el dinero para mudarte. La aplicación funciona en el navegador, sin cuentas, base de datos ni claves de API.

**[Abrir la aplicación](https://me-puedo-independizar.pages.dev/)** · [Directorio de alquileres](https://me-puedo-independizar.pages.dev/alquiler/) · [Fuentes](#alcance-de-los-datos) · [Desarrollo local](#desarrollo-local)

## ¿Qué piso te puedes permitir con 750 € al mes?

Con la oferta de diciembre de 2025, ese presupuesto equivale aproximadamente a **33 m² en Madrid, 47 m² en Valencia o 71 m² en Burgos**. En la portada, pulsa **¿Cuántos m² puedes alquilar?**, elige otras zonas y ajusta la superficie que buscas. Los planos son ilustrativos y mantienen la misma escala. La imagen para compartir incluye el límite de alquiler y omite la nómina.

![Comparación de Madrid, Valencia y Burgos con un presupuesto de 750 euros](public/compartir.png)

En **¿Compensa vivir más lejos?** puedes sustituir los precios de referencia por dos anuncios reales. Imagina que pagas 900 € y vas andando al trabajo. Otro piso cuesta 750 €, pero cada día presencial suma 6 € y una hora extra de viaje.

| Días presenciales al mes | Ahorro con el segundo piso | Tiempo extra de viaje |
| ---: | ---: | ---: |
| 8 | 102 € | 8 h |
| 20 | 30 € | 20 h |
| 25 | 0 € | 25 h |

## Cómo usarla

1. Busca un municipio o provincia. Elige el alquiler de referencia o introduce el precio de un anuncio.
2. Selecciona una de las 195 profesiones o introduce tu sueldo. Puedes indicar que no trabajas y añadir ayudas o ingresos de otras personas.
3. Ajusta tus gastos y el ahorro objetivo. El resultado estima cuánto te queda al mes y qué sueldo necesitarías.
4. Abre **Buscar vivienda** para consultar alquileres o ventas en Idealista, Fotocasa, Pisos.com, Habitaclia y yaencontre. La disponibilidad de anuncios depende de cada portal.

En **Ver ejemplo** puedes alternar entre vivir solo y compartir un piso de 800 € en Zaragoza. Con 1.800 € netos, 500 € de gastos y 200 € de ahorro, te quedan 300 € al mes si vives solo y 700 € si pagas la mitad del alquiler. **Probar con estas cifras** abre una simulación editable.

## Herramientas

- **Observatorio** con filtros por provincia, población y tipo de fuente. Exporta una tarjeta vertical de 1.080 × 1.350 o la muestra completa en CSV. La tarjeta enseña el límite de alquiler, que puede dar pistas sobre los ingresos.
- **Simuladores** para repartir gastos entre dos personas, proyectar cinco años, comparar hipoteca y alquiler, planificar la fecha de mudanza y estimar la duración de los ahorros al perder un sueldo.
- **Ofertas de empleo** con coste inicial y horas de viaje. Permite distinguir qué trabajo deja más al mes y cuál deja más durante el primer año.
- **Directorio web** en `/alquiler/` con 52 fichas territoriales y 8.132 enlaces a la calculadora. Un enlace como `/#zona=50297` selecciona Zaragoza sin codificar datos de la persona.
- **Uso sin conexión** mediante la instalación web o un HTML autónomo. La extensión opcional para Chromium permite pasar el precio de un anuncio a la app mediante un archivo local.
- **Calendario del primer año** con doce saldos mensuales, gastos e ingresos puntuales y exportación a CSV.
- **Accesibilidad** con opciones de lectura, contraste, teclado y tramas para distinguir zonas del mapa.

## Alcance de los datos

El mapa incluye las 50 provincias, Ceuta, Melilla y los **8.132 municipios** del padrón de 2024. Las referencias nuevas corresponden a **2025**. El filtro **Solo datos locales de 2025** permite consultar las 797 localidades con oferta o contratos de ese año en modo automático.

| Fuente del cálculo inicial | Municipios |
| --- | ---: |
| Oferta publicada por Idealista en diciembre de 2025 para 70 m² | 276 |
| Media de fianzas de INCASÒL de 2025 donde falta la oferta | 521 |
| Estimación con base municipal de 2024 y variación provincial de la oferta | 1.863 |
| Referencia de 2024 en Ceuta | 1 |
| Solo referencia provincial, señalada con rayado | 5.471 |

Los importes de oferta se obtienen multiplicando el precio por m² por la superficie elegida. En Barcelona capital, 20,10 €/m² × 70 m² dan 1.407 € al mes. El precio de un anuncio concreto puede variar. El contador de asequibilidad excluye el rayado y admite estimaciones con base local.

### Mapa del alquiler por m²

En **Explorar → Municipios → €/m²** se puede filtrar el mapa por tramos de precio mensual por metro cuadrado. El buscador, las fichas, el comparador y el CSV también incluyen esta medida. Al introducir la superficie de un anuncio, la ficha y el plan de mudanza calculan la diferencia con la referencia para esa misma superficie.

Hay **2.555 municipios con base local por m²**. En 276 se usa la oferta de diciembre de 2025, en 2.278 se aplica la variación provincial al precio por m² de SERPAVI 2024 y en Ceuta se mantiene el dato histórico. Los otros 5.577 muestran la referencia provincial con rayado o quedan en gris al desactivar la sustitución. Hay 106 municipios con alquiler mensual local y sin referencia propia por superficie. Los contratos sin metros publicados solo aportan un precio mensual.

[Salarios](src/salaries.json) · [Informe de alquiler de Idealista](https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/report/2025/) · [Cobertura, URL y huellas de los ficheros](public/coverage.json) · [Atribuciones](public/NOTICE.txt)

## Desarrollo local

Para descargar el proyecto desde GitHub

```sh
git clone https://github.com/uldrens0v/me-puedo-independizar.git
cd me-puedo-independizar
```

Se ha probado con Node.js 24, npm y Python 3.12. Desde la raíz del código ejecuta

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite. El repositorio incluye los datos procesados. Para crear una copia portátil, ejecuta `npm run offline` y abre `MePuedoIndependizar.html` con el navegador. También puedes iniciar `python3 localhost.py` para servir esa copia en la interfaz local. Si el puerto 3000 está ocupado, el lanzador escoge otro puerto libre.

| Comando | Resultado |
| --- | --- |
| `npm test` | Pruebas unitarias de presupuesto, nómina, territorio, portales, mudanza y archivos |
| `npm run coverage` | Cobertura de los siete módulos de cálculo e importación con umbral del 90 % de líneas |
| `npm run build` | Comprobación de tipos y web estática en `dist/` con rutas relativas |
| `npm run extension` | Extensión Manifest V3 en `dist-extension/` |
| `npm run offline` | Web estática y HTML autónomo con datos y fuentes integrados |
| `npm run e2e` | Recorridos de navegador y comprobaciones de accesibilidad con axe-core |
| `npm run data` | Regeneración opcional del mapa. Descarga y valida las fuentes fijadas |
| `node scripts/validate-rents.mjs` | Comparación de las referencias provincial y de municipios próximos |
| `python3 scripts/salary-table.py` | Regeneración de la tabla de salarios |

Para las pruebas de navegador en Linux o macOS

```sh
python3 -m venv .cache/venv
. .cache/venv/bin/activate
python3 -m pip install playwright==1.62.0
python3 -m playwright install chromium
npm run offline
npm run e2e
```

Con Chromium instalado en el sistema puedes usar `CHROMIUM=/usr/bin/chromium npm run e2e`. Las capturas se escriben en `.cache/`.

### Extensión y despliegue

Ejecuta `npm run extension` y carga la carpeta `dist-extension/` desde el modo de desarrollador de Chromium. La extensión lee el alquiler de la pestaña activa cuando lo solicitas. Revisa el importe antes de exportar un plan para la app.

Cloudflare Pages compila la rama `main` con `npm run build` y sirve `dist/`. La variable opcional `PUBLIC_SITE_URL` permite especificar un dominio HTTPS propio. Los iconos de instalación se generan durante la compilación.

## Arquitectura

```mermaid
flowchart LR
  A[INE, Idealista, SERPAVI e INCASÒL] --> B[Python · cruce por código INE]
  C[GISCO y Natural Earth] --> B
  B --> D[TopoJSON y D3 · geometría SVG]
  D --> E[map.json]
  E --> F[React y TypeScript]
  G[Salarios y modelo de nómina] --> F
  F --> H[Presupuesto, ranking y mudanza]
  H --> I[PDF, PNG, CSV y JSON locales]
```

| Código | Responsabilidad |
| --- | --- |
| [Guide.tsx](src/Guide.tsx), [Postcards.tsx](src/Postcards.tsx) y [JobIcon.tsx](src/JobIcon.tsx) | Guía inicial, ilustraciones de destinos e iconos de profesiones |
| [rents.ts](src/rents.ts) y [oferta-2025.csv](scripts/oferta-2025.csv) | Precios de oferta, tamaño, fianzas y proyecciones por municipio |
| [finance.ts](src/finance.ts) y [payroll.ts](src/payroll.ts) | Límites en céntimos, esfuerzo, ingresos mínimos y retención estimada |
| [territory.ts](src/territory.ts) y [Atlas.tsx](src/Atlas.tsx) | Búsqueda por alias, cobertura y representación de polígonos |
| [firstYear.ts](src/firstYear.ts) y [FirstYear.tsx](src/FirstYear.tsx) | Flujo de caja al firmar y durante los doce meses siguientes |
| [SpaceCompare.tsx](src/SpaceCompare.tsx) y [commute.ts](src/commute.ts) | Superficies comparables, transporte y umbral de ahorro |
| [moving.ts](src/moving.ts) y [planFile.ts](src/planFile.ts) | Entrada, gastos, ahorro, escenarios y validación de planes |
| [data.py](scripts/data.py) y [map.mjs](scripts/map.mjs) | Descargas verificadas, cruce de fuentes y simplificación geométrica |
| [PortalLinks.tsx](src/PortalLinks.tsx) y [portals.ts](src/portals.ts) | Búsqueda de anuncios por municipio o provincia y tipo de operación |
| [offline.py](scripts/offline.py) | Empaquetado de la versión sin conexión |

## Privacidad y reutilización

Los cálculos se realizan en el dispositivo. Cloudflare Pages y la copia de GitHub Pages reciben las solicitudes de archivos estáticos al visitar la dirección correspondiente. El perfil fiscal, los salarios y los anuncios escritos en el formulario se mantienen en memoria. El navegador puede guardar las opciones de lectura, el tema, los códigos favoritos y el historial local del tutorial. En Cloudflare, el [tutorial](src/visit.ts) distingue redes mediante una huella calculada en el dispositivo y no guarda la IP completa. El JSON del plan incluye importes, ubicaciones y enlaces de anuncios sin cifrar. Revisa también los informes y las capturas antes de compartirlos.

Proyecto de demostración sin uso comercial. Los cálculos son orientativos. Los datos y las dependencias mantienen sus propias condiciones de uso. La cartografía administrativa requiere atribución a © EuroGeographics. La extracción secundaria de alquileres no declara una licencia propia. El repositorio no concede una licencia general sobre datos de terceros.
