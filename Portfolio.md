# Material para el portfolio

## Demostración del plan de mudanza

[Vídeo vertical de 34 segundos](Mudanza.mp4) · [Informe de ejemplo](docs/Plan-Zaragoza.pdf)

¿Podría independizarme en Zaragoza cobrando 1.350 € netos al mes? Para probar mi aplicación comparé dos anuncios ficticios en la misma ciudad.

Compartir un alquiler de 800 € con otra persona me dejaría 300 € de margen después de cubrir 500 € de gastos y ahorrar 150 €. Para entrar en el piso y mantener tres meses de reserva necesitaría reunir 3.850 €. Si ya tuviera 850 €, tardaría 20 meses en llegar al objetivo.

La app permite cambiar el plazo, comparar viviendas y comprobar cómo afecta una caída del sueldo. El mapa incluye los 8.132 municipios del padrón de 2024 y señala las zonas donde falta un dato de alquiler local. Todo el cálculo funciona dentro del navegador, incluso sin conexión.

## Publicación para LinkedIn

He creado «¿Me puedo independizar?» para comparar el coste del alquiler en España con mi presupuesto. Para probarlo, simulé una mudanza con dos ofertas de empleo ficticias.

En Madrid, con 1.900 € netos, 868,75 € de alquiler, 60 € de transporte y 450 € de otros gastos, quedarían 521,25 € al mes.

En Zaragoza, con 1.650 € netos, 550 € de alquiler, 30 € de transporte y los mismos 450 € de otros gastos, quedarían 620 €.

La segunda opción dejaría **1.185 € más al año**. Es una simulación con doce pagas y referencias históricas de pisos de 2024. Quien tenga un anuncio concreto puede introducir su propio alquiler.

Una de las decisiones más importantes fue cómo representar los datos que faltan. De los 8.132 municipios del mapa, solo 2.555 tienen precio en la extracción de SERPAVI que utilicé. El registro de fianzas catalán aporta otros 81 precios. Para los 5.496 restantes, el mapa muestra con rayas la mediana de la provincia. Puedes desactivarla o probar el precio de un anuncio. El recuento de municipios asequibles solo incluye precios locales.

El mapa muestra la mediana de cada provincia. El gráfico permite ver cómo cambia el número de municipios asequibles al ajustar el salario. La calculadora admite 195 profesiones y estima el neto según la situación familiar. Usé Python para cruzar datos por código INE y React con TypeScript para la aplicación. Los cálculos se ejecutan en el navegador y la versión descargable funciona sin conexión.

#React #TypeScript #Python #DatosAbiertos

## Entrada para el CV

**¿Me puedo independizar? · Proyecto personal de desarrollo web y análisis geográfico**

- Integré una extracción de SERPAVI, el padrón del INE y cartografía de Eurostat GISCO en un proceso reproducible con Python, TopoJSON y D3 para 8.132 municipios españoles.
- Desarrollé un mapa interactivo con React y TypeScript, un comparador de ofertas laborales y un simulador salarial con un planificador de mudanza y exportación PNG, PDF, JSON y CSV.
- Incorporé pruebas con Vitest y Playwright, controles de accesibilidad con axe-core y despliegue con GitHub Actions.

## Guion para una entrevista técnica

**¿Cómo decidirías si un alquiler encaja?** Explica los dos límites con un ejemplo. Si cobras 1.800 €, el 30 % permite 540 €. Con gastos de 1.200 € y un ahorro objetivo de 200 €, solo quedan 400 €. El presupuesto efectivo es el menor.

**¿Cómo evitas conclusiones engañosas?** Busca Usansolo por el código 48916 y muestra cómo se identifica la referencia de Bizkaia. Explica la diferencia entre una referencia municipal y la mediana provincial sin ponderar. Al comparar dos ciudades, sustituye una referencia de 2024 por el precio de un anuncio.

**¿Cómo escalaste la interfaz?** Muestra el componente de mapa. Describe la separación entre geometría estable y atributos de color variables. Explica cómo se midió el cambio y por qué las mediciones de un navegador local no garantizan el rendimiento de cualquier dispositivo.

**¿Qué validarías antes de publicar?** La licencia de redistribución, la procedencia directa de los datos, la coherencia entre los años de las fuentes y el acceso con teclado y lectores de pantalla reales.

Antes de presentar el proyecto, revisa las decisiones de código y adapta la redacción a las tareas que puedas explicar y defender. El ejemplo económico es ficticio y las pruebas son locales.
