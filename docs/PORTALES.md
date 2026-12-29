# Enlaces a anuncios de vivienda

En el resultado de la guía y en cada ficha del mapa, **Buscar vivienda** permite abrir anuncios en otra pestaña. **Alquilar** es la opción inicial. **Comprar** cambia los enlaces y mantiene el cálculo de alquiler. Para una localidad sin anuncios, se puede ampliar la búsqueda a toda su provincia sin cambiar el presupuesto ni el destino del mapa.

[Ver la ficha en móvil](portales-movil.png)

## Cómo expresa cada portal la zona

Se consultaron las rutas públicas de [Idealista](https://www.idealista.com/venta-viviendas/barcelona-provincia/), [Fotocasa](https://www.fotocasa.es/es/mapa-web), [Pisos.com](https://www.pisos.com/mapaweb/venta-pisos/), [Habitaclia](https://www.habitaclia.com/) y [yaencontre](https://www.yaencontre.com/venta/pisos). El filtro de ubicación forma parte de la ruta. Los nombres dependen del portal, del idioma y de si se busca en el municipio o en toda la provincia.

| Portal | Alquiler en Barcelona ciudad | Compra en la provincia de Barcelona | Alquiler en L’Hospitalet de Llobregat |
| --- | --- | --- | --- |
| Idealista | [barcelona-barcelona](https://www.idealista.com/alquiler-viviendas/barcelona-barcelona/) | [barcelona-provincia](https://www.idealista.com/venta-viviendas/barcelona-provincia/) | [hospitalet-de-llobregat-barcelona](https://www.idealista.com/alquiler-viviendas/hospitalet-de-llobregat-barcelona/) |
| Fotocasa | [barcelona-capital](https://www.fotocasa.es/es/alquiler/viviendas/barcelona-capital/todas-las-zonas/l) | [barcelona-provincia](https://www.fotocasa.es/es/comprar/viviendas/barcelona-provincia/todas-las-zonas/l) | [l-hospitalet-de-llobregat](https://www.fotocasa.es/es/alquiler/viviendas/l-hospitalet-de-llobregat/todas-las-zonas/l) |
| Pisos.com | [barcelona_capital](https://www.pisos.com/alquiler/pisos-barcelona_capital/) | [barcelona](https://www.pisos.com/venta/pisos-barcelona/) | [hospitalet_de_llobregat](https://www.pisos.com/alquiler/pisos-hospitalet_de_llobregat/) |
| Habitaclia | [barcelona-capital](https://www.habitaclia.com/alquiler/viviendas/barcelona-provincia/barcelona-capital/s) | [barcelona-provincia](https://www.habitaclia.com/comprar/viviendas/barcelona-provincia/s) | [l-hospitalet-de-llobregat](https://www.habitaclia.com/alquiler/viviendas/barcelona-provincia/l-hospitalet-de-llobregat/s) |
| yaencontre | [barcelona](https://www.yaencontre.com/alquiler/pisos/barcelona) | [barcelona-provincia](https://www.yaencontre.com/venta/pisos/barcelona-provincia) | [hospitalet-de-llobregat-l](https://www.yaencontre.com/alquiler/pisos/hospitalet-de-llobregat-l) |

## Cobertura y mantenimiento

[portals.ts](../src/portals.ts) construye las rutas en el navegador. [portalZones.json](../src/portalZones.json) recoge los identificadores provinciales y las excepciones municipales por código INE. Se conservan los ceros iniciales. Habitaclia usa el nombre territorial de Fotocasa precedido de la provincia. Para corregir una localidad, comprueba los resultados de ambas operaciones en el portal y modifica su entrada en `towns`. Un valor `null` oculta un destino ambiguo.

La versión 1.9 muestra cinco enlaces por operación en 8.126 municipios y los 52 territorios provinciales o autónomos. En seis municipios se omite Pisos.com por posibles confusiones entre localidades homónimas. Se han contrastado los directorios públicos y una muestra de resultados, entre ellos Barcelona, L’Hospitalet de Llobregat y Cornellà de Llobregat. Parte de las direcciones se deduce de los patrones observados. Los portales pueden cambiar de ruta, ampliar la zona o carecer de oferta. Comprueba la localidad al abrir el anuncio.

`npm test` comprueba la generación de las rutas en todo el mapa sin consultar los portales. `npm run e2e` verifica el cambio de operación y zona, el acceso desde la guía y la apertura en una pestaña independiente con un destino simulado.

Los enlaces solo incluyen la operación, el tipo de inmueble y la zona. La app no descarga anuncios ni envía sueldo, ayudas, presupuesto o perfil familiar. Los cálculos y botones funcionan en la copia portátil. Para visitar un portal hace falta conexión y se aplican las condiciones de ese sitio.

## Identidad de los enlaces

Cada portal ocupa una fila. Los rótulos vectoriales se integran en la propia aplicación. En el modo de colores forzados el nombre se muestra en texto. Los lectores de pantalla reciben el nombre, la operación, la zona y el aviso de apertura en otra pestaña.

Los logotipos proceden de los [materiales de prensa de Idealista](https://www.idealista.com/sala-de-prensa/materiales/), [Fotocasa](https://frtassets.fotocasa.es/statics/img/logo.svg), [Pisos.com](https://statics.imghs.net/dist/img/pisos-logo-white.svg), la cabecera de [Habitaclia](https://www.habitaclia.com/) y [yaencontre](https://www.yaencontre.com/rsc/images/logo-yaencontre.static.24b687.svg). Las marcas pertenecen a sus titulares. Se usan para identificar el destino de los enlaces.
