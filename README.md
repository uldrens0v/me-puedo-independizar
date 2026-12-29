# ¿Me puedo independizar?

[![Pruebas y publicación](https://github.com/uldrens0v/me-puedo-independizar/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/uldrens0v/me-puedo-independizar/actions/workflows/pages.yml)

Calcula cuánto puedes pagar de alquiler en España, compara municipios y estima cuánto tardarías en reunir el dinero para mudarte. La aplicación funciona en el navegador, sin cuentas, base de datos ni claves de API.

**[Abrir la aplicación](https://me-puedo-independizar.pages.dev/)** · [Guía de uso](GUIA.md) · [Vídeo de 34 segundos](Mudanza.mp4) · [Datos y metodología](INVESTIGACION.md) · [Despliegue](docs/DESPLIEGUE.md)

![Tablero ilustrado para elegir dónde vivir](docs/inicio.png)

El [tutorial de primera visita](GUIA.md#primera-visita) te guía desde el destino hasta los anuncios y el plan de mudanza. Puedes usar [la referencia de la zona](docs/alquiler-movil.png) o introducir un alquiler concreto, elegir entre [195 profesiones](docs/trabajo-movil.png), introducir tu sueldo o continuar sin trabajo. Con **Ir al mapa** puedes abrir directamente el [explorador de alquileres](preview.png).

En **Buscar vivienda** puedes consultar anuncios de alquiler o venta en la zona elegida. Los enlaces a Idealista, Fotocasa, Pisos.com, Habitaclia y yaencontre aparecen debajo del precio de referencia. [Ver la ficha en móvil](docs/portales-movil.png) · [Rutas y cobertura de los portales](docs/PORTALES.md)

El [resultado](docs/portales-movil.png) muestra cuánto te queda, qué sueldo necesitarías y cuánto pagarías compartiendo. Desde ahí puedes analizar un anuncio, consultar el [mapa de ayudas](docs/ayudas.png) y buscar municipios por presupuesto, distancia al trabajo, playa o capital. En **Accesibilidad** puedes configurar la lectura y el [mapa con tramas](docs/tramas.png).

## Prueba una mudanza en Zaragoza

Con **1.350 € netos** y un límite del 30 %, el alquiler máximo es de **405 €**. Imagina que pagas la mitad de un piso, tienes 500 € de gastos mensuales y quieres ahorrar otros 150 €.

| Dos anuncios ficticios | Piso de 800 € | Piso de 930 € |
| --- | ---: | ---: |
| Tu parte mensual | 400 € | 465 € |
| Saldo mensual después de ahorrar | 300 € | 235 € |
| Entrada y tres meses de reserva | 3.850 € | 4.175 € |
| Coste del primer año sin fianza | 11.150 € | 11.930 € |

El segundo piso deja saldo positivo, pero supera el límite de alquiler en 60 € mensuales. El cálculo incluye una fianza de un mes y 350 € de mudanza. Para reproducirlo, descarga [el plan de ejemplo](Ejemplo-Zaragoza.json), entra en **Ir al mapa → Plan de mudanza → Abrir plan** y selecciona el archivo. [Consulta el informe del primer piso](docs/Plan-Zaragoza.pdf).

## Qué puedes comparar

- **Nómina.** Elige entre 195 profesiones de 17 sectores, introduce el bruto anual o usa tu neto exacto. Puedes ajustar el contrato, las pagas, los hijos y la discapacidad. La estimación de 2026 se limita al régimen general en territorio común.
- **Alquiler.** Busca por nombre o código INE, cambia la superficie, filtra por precio, población o distancia y guarda zonas. Las distancias son en línea recta.
- **Trabajo y vivienda.** Compara dos ofertas de empleo o hasta tres pisos. Usa el importe de un anuncio si conoces el precio actual.
- **Mudanza.** Desglosa gastos, reparte el alquiler, calcula la entrada y reserva, fija un plazo de ahorro y comprueba qué sucede si cambia el sueldo.

| [Calculadora de nómina](docs/nomina.png) | [Plan de mudanza](docs/moving.png) |
| --- | --- |
| ![Estimación de nómina según la situación familiar](docs/nomina.png) | ![Detalle de gastos, alquiler y fondo de emergencia](docs/moving.png) |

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

[Fuentes, fechas y límites](INVESTIGACION.md) · [Catálogo salarial](Salarios.csv) · [Cobertura, URL y huellas de los ficheros](public/coverage.json) · [Atribuciones](public/NOTICE.txt)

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
| `npm run coverage` | Cobertura de los cinco módulos de cálculo e importación con umbral del 90 % de líneas |
| `npm run build` | Comprobación de tipos y web estática en `dist/` con rutas relativas |
| `npm run offline` | Web estática y HTML autónomo con datos y fuentes integrados |
| `npm run e2e` | Recorridos de navegador y comprobaciones de accesibilidad con axe-core |
| `npm run data` | Regeneración opcional del mapa. Descarga y valida las fuentes fijadas |
| `node scripts/validate-rents.mjs` | Comparación de las referencias provincial y de municipios próximos |
| `python3 scripts/salary-table.py` | Regeneración de la tabla de salarios |
| `python3 scripts/demo.py --moving` | Regeneración del vídeo con Chromium y FFmpeg |

Para las pruebas de navegador en Linux o macOS

```sh
python3 -m venv .cache/venv
. .cache/venv/bin/activate
python3 -m pip install playwright==1.62.0
python3 -m playwright install chromium
npm run offline
npm run e2e
```

Con Chromium instalado en el sistema puedes usar `CHROMIUM=/usr/bin/chromium npm run e2e`. Las capturas se escriben en `.cache/`. Consulta [los resultados y sus límites](VERIFICACION.md).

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
| [moving.ts](src/moving.ts) y [planFile.ts](src/planFile.ts) | Entrada, gastos, ahorro, escenarios y validación de planes |
| [data.py](scripts/data.py) y [map.mjs](scripts/map.mjs) | Descargas verificadas, cruce de fuentes y simplificación geométrica |
| [PortalLinks.tsx](src/PortalLinks.tsx) y [portals.ts](src/portals.ts) | Búsqueda de anuncios por municipio o provincia y tipo de operación |
| [offline.py](scripts/offline.py) | Empaquetado de la versión sin conexión |

## Privacidad y reutilización

Los cálculos se realizan en el dispositivo. Cloudflare Pages y la copia de GitHub Pages reciben las solicitudes de archivos estáticos al visitar la dirección correspondiente. El perfil fiscal, los salarios y los anuncios escritos en el formulario se mantienen en memoria. El navegador puede guardar las opciones de lectura, el tema, los códigos favoritos y el historial local del tutorial. [Cómo se reconoce una primera visita](INVESTIGACION.md#primera-visita). El JSON del plan incluye importes, ubicaciones y enlaces de anuncios sin cifrar. Revisa también los informes y las capturas antes de compartirlos.

Proyecto de demostración sin uso comercial. Los cálculos son orientativos. Los datos y las dependencias mantienen sus propias condiciones de uso. La cartografía administrativa requiere atribución a © EuroGeographics. La extracción secundaria de alquileres no declara una licencia propia. El repositorio no concede una licencia general sobre datos de terceros.
