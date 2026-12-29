# ¿Me puedo independizar? · Datos y método

Actualización de alquileres del 29 de diciembre de 2026. La app compara la nómina de 2026 con precios de 2025 y estimaciones identificadas en cada ficha. Los salarios mantienen sus fechas y fuentes en [Salarios.csv](Salarios.csv).

## Salarios en España

El catálogo contiene 195 ocupaciones agrupadas en 17 sectores para facilitar la búsqueda. La selección cubre oficios, servicios, empleos públicos y profesiones técnicas. Es una selección editorial, sin pretensión de clasificar los empleos más frecuentes por número de trabajadores.

| Ejemplo | Bruto anual de referencia | Qué representa |
| --- | ---: | --- |
| [Profesor](https://es.indeed.com/career/profesor/salaries) | 31.100 € | Media anualizada del puesto general en España |
| [Pescadero](https://es.indeed.com/career/pescadero/salaries) | 19.561 € | Media anualizada del puesto en España |
| [Camisero](https://www.ine.es/jaxiT3/Tabla.htm?t=28186) | 27.531,44 € | Grupo L de industrias manufactureras cualificadas |
| [Funcionario](https://www.ine.es/jaxiT3/Tabla.htm?t=28185) | 37.517,88 € | Sección O de Administración Pública, defensa y Seguridad Social obligatoria |

Para 150 ocupaciones se revisó el agregado nacional de sueldo base de Indeed España. Se usa el campo anual de la media aritmética (YEARLY.mean), en euros redondeados, en las páginas públicas del puesto. Las fechas de actualización van del 21 de octubre al 21 de diciembre de 2026. Se exigieron al menos diez registros en la unidad salarial con más observaciones. El recuento mostrado es el máximo de los recuentos por unidad, sin sumar horas, meses y años. El importe anual puede ser una conversión de datos mensuales o por hora. La cifra destacada por la web puede corresponder a otra estadística, unidad o fecha. Algunas muestras son pequeñas y pueden tener valores extremos. Los puestos no se separan por experiencia, jornada ni provincia.

Cuando el título correspondía a otro trabajo, la muestra era pequeña o faltaba la media, se usó una categoría más amplia. Para 44 ocupaciones se asignó manualmente el grupo ocupacional más próximo de la [encuesta salarial del INE, tabla 28186](https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/28186.csv). Para funcionario se usó el sector de la [tabla 28185](https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/28185.csv). Ambos ficheros corresponden al año 2024, ambos sexos y conjunto nacional. Estas referencias no equivalen a una tabla retributiva de convenio o a la nómina de un cuerpo de funcionarios. Es preferible usar un sueldo conocido.

El fichero src/salaries.json conserva los agregados revisados. El comando `python3 scripts/salary-table.py` genera el CSV. Cada fila permite comprobar el título de la fuente y el enlace. Las páginas de salarios cambian. Para renovar la muestra hay que revisar de nuevo las equivalencias y las unidades.

## Nómina de 2026

El modelo de [src/payroll.ts](src/payroll.ts) sigue las reglas ordinarias del [algoritmo de retenciones de la AEAT](https://www.agenciatributaria.es/static_files/Sede/Programas_ayuda/Retenciones/2026/ALGORITMO_2026.pdf), la [Orden PJC/297/2026](https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296) y las [bases y tipos de la Seguridad Social](https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/36537).

1. El bruto incluye pagas extra. Se aplican las aportaciones del trabajador por contingencias comunes, desempleo, formación y MEI. El tipo ordinario suma el 6,50 % en un indefinido y el 6,55 % en un temporal ordinario sin discapacidad reconocida. Se aplican la base mínima seleccionada, el tope de 5.101,20 € mensuales y la cuota de solidaridad por tramos cuando procede.
2. La base de retención descuenta cotizaciones, gastos generales, incrementos por discapacidad y reducciones de trabajo y por más de dos hijos cuando correspondan. Se calcula el mínimo personal y familiar con la edad, la discapacidad del trabajador, el número de descendientes con derecho, los menores de tres años y la opción de compartir el mínimo. Hay tres situaciones familiares según el modelo 145.
3. Se calcula la diferencia de cuotas, aplicando los umbrales, el límite del 43 % para rentas de hasta 35.200 €, el truncamiento del tipo a dos decimales y los mínimos aplicables. La reducción de Ceuta y Melilla requiere marcar que se cumplen los requisitos.
4. El mapa usa el neto anual dividido entre 12. Con 14 pagas se muestran las ordinarias y extras suponiendo importes brutos iguales. El neto mensual manual evita todo el cálculo fiscal. Los gastos familiares se introducen aparte y solo reducen el presupuesto disponible.

Ejemplo con un pagador, contrato indefinido, menor de 65 años y situación 3. Con 30.000 € brutos, 1.950 € de cotizaciones y 4.926 € de retención, quedan 1.927 € al mes de media. Con un hijo menor de tres años y mínimo compartido quedan 1.968,25 €. Si se añaden 215 € de gastos familiares a los 450 € de gastos generales y 150 € de ahorro, el límite del 30 % es 590,47 €. Tras descontar los 812 € de oferta estimada para 70 m² en Zaragoza, quedan 341,25 €.

**Límites.** Se estima la nómina ordinaria de un asalariado de territorio común. La declaración final puede variar. Quedan fuera las haciendas forales, autónomos, MUFACE, clases pasivas, múltiples pagadores, regularizaciones, retribuciones irregulares o en especie y deducciones especiales. Los hijos se computan con una modalidad común y se presupone que cumplen los requisitos fiscales. No se modelan las discapacidades de descendientes ni los ascendientes. La opción de jornada parcial aproxima la base por el bruto y la de contrato corto presupone ingresos anualizados. En casos especiales conviene introducir el neto real.

## Alquiler municipal

El cálculo usa el código INE y distingue las siguientes fuentes. Los anuncios son precios solicitados. Los contratos con fianza recogen importes pactados y abarcan superficies distintas.

1. **Oferta de diciembre de 2025.** El [informe de Idealista](https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/report/2025/) recoge los precios de cierre del año en las provincias y las capitales disponibles. En otras localidades se ha consultado la fila de diciembre de 2025 de las series históricas, por ejemplo [L’Hospitalet de Llobregat](https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/alquiler/cataluna/barcelona-provincia/hospitalet-de-llobregat/historico/). El [extracto utilizado](scripts/oferta-2025.csv) contiene 51 territorios y 276 municipios. Se excluyeron los valores sin precio y las zonas sin correspondencia municipal inequívoca. El precio mostrado por m² se multiplica por 70 m² de partida o por los metros seleccionados.
2. **Contratos de Cataluña.** El [registro de fianzas de INCASÒL](https://analisi.transparenciacatalunya.cat/d/qww9-bvhh) de enero a diciembre de 2025 recoge 844 municipios. Hay 547 medias numéricas y 297 tramos sin media exacta. En los 26 municipios que también tienen oferta local mostramos ambas cifras y usamos la de oferta. Las 521 medias restantes se aplican si no se ha fijado una superficie. Nunca se convierte un tramo en su punto medio.
3. **Estimación en 1.863 municipios.** Se parte de la referencia mensual de [SERPAVI 2024, extracción secundaria](https://github.com/albaaa1998-ui/Mapa-alquiler-espana/tree/1a8baff9da3dd518236e4e11349eef537ffeb55b) o, en su defecto, de INCASÒL 2024. Se aplica una sola vez la variación interanual de la oferta provincial a diciembre de 2025. Por ejemplo, 763,33 € en Castellolí con una variación del −0,9 % en Barcelona dan 756,46 €. Es una aproximación. La oferta provincial y los contratos locales pueden evolucionar de manera diferente. Si se fija la superficie, se usa la referencia por m² de SERPAVI donde falta la de oferta. Ceuta conserva el dato de 2024 porque falta la serie provincial en el informe.
4. **Referencia provincial.** El rayado identifica 5.471 municipios en el modo automático y 5.577 al fijar superficie. Usan la oferta provincial para ese tamaño, salvo que se desactive la sustitución. Se excluyen del recuento de asequibilidad. El ranking permite exigir datos locales del año 2025.

El código [rents.ts](src/rents.ts) conserva la base de 2024 sin modificar y calcula las referencias activas. La versión histórica tenía 2.555 precios SERPAVI y 81 complementarios de INCASÒL. Las columnas de [coverage.json](public/coverage.json) de primer nivel describen esa base y el bloque `rents2025` recoge la actualización. Para reproducir los datos se ejecuta `npm run data`. El CSV de oferta está fijado en el repositorio y las huellas de las descargas se comprueban antes de procesarlas. Para renovar la serie hay que revisar precios, fechas, porcentajes y correspondencias con el INE. La app funciona sin consultar servicios externos durante el cálculo.

### Validación histórica de proximidad con datos de 2024

En cada municipio SERPAVI se ocultó su alquiler por turno. Se compararon dos estimadores con el precio retirado. El primero es la mediana de los restantes municipios de la provincia. El segundo toma hasta los cinco vecinos más cercanos con precio de SERPAVI de esa provincia, a 30 km o menos. Se exigen al menos tres. Se excluyen del cálculo tanto los datos de fianzas como los valores sustituidos. El presupuesto personal nunca filtra esta muestra.

| Muestra | Estimador | Error absoluto medio | Mediana del error absoluto | Percentil 90 del error absoluto |
| --- | --- | ---: | ---: | ---: |
| 2.422 municipios evaluables | Provincia | 71,75 € | 51,09 € | 153,86 € |
| 2.422 municipios evaluables | Cercanos | 46,08 € | 35 € | 100 € |
| 1.176 municipios con menos de 5.000 habitantes | Provincia | 64,05 € | 50 € | 141,98 € |
| 1.176 municipios con menos de 5.000 habitantes | Cercanos | 44,45 € | 35 € | 96,42 € |

Reproducción con Node 24 mediante `node scripts/validate-rents.mjs`. Los importes son euros por mes. La prueba no mide el error en los municipios sin precio publicado, que pueden ser sistemáticamente distintos. La distancia usa centros geográficos aproximados y puede cruzar el mar o una montaña. Esta validación solo se refiere a 2024. La ficha actual limita la muestra cercana a estimaciones comparables con base SERPAVI. La muestra no cambia los precios del mapa.

### Privacidad y publicación

Los importes y los datos fiscales se usan en memoria. Al recargar se borran el perfil y las simulaciones. El tema y los favoritos pueden persistir en el almacenamiento local. Los enlaces a las fuentes se abren a petición del usuario. Antes de publicar el proyecto o sus bases de datos hay que revisar las condiciones de reutilización de cada fuente, especialmente la extracción secundaria de alquileres, la cartografía y los agregados de empleo.

## Primera visita

En el dominio de producción de Cloudflare Pages, [visit.ts](src/visit.ts) consulta `/cdn-cgi/trace` en el mismo origen, sin credenciales ni caché y con un límite de 1,2 segundos. La IP pública que devuelve Cloudflare se procesa en el navegador. Se calcula un resumen SHA-256 con un valor aleatorio propio de ese navegador y se conservan 16 bytes por referencia. El navegador guarda ese valor aleatorio y hasta doce referencias recientes en `viveaqui.tutorial.salt` y `viveaqui.tutorial`. Son identificadores seudónimos locales. La aplicación no conserva la dirección en claro ni mantiene un registro de visitas en el servidor.

Se considera primera visita cada combinación nueva de navegador e IP pública. Una red móvil, una VPN o una IP dinámica pueden volver a activar el tutorial. Otros navegadores que comparten IP también tienen su propia primera visita. Si falla la consulta, en GitHub Pages o al abrir la copia portátil, se utiliza la marca local de visita. Si el almacenamiento está bloqueado, se puede seguir usando la aplicación y saltar los consejos. Borrar los datos del sitio elimina también esas preferencias.

En **Accesibilidad**, la opción **No volver a mostrar el tutorial** elimina las referencias de red y evita la consulta de IP en las siguientes visitas. El navegador conserva las preferencias de lectura en `viveaqui.access`.

## Recomendaciones, anuncios y ayudas

- **Distancias**. Las 50 capitales provinciales y las dos ciudades autónomas se identifican por código INE. Se compara cada municipio con la capital más próxima en línea recta. El filtro incluye las propias capitales. Para las playas se usan 1.313 registros BCH y BCHS del [extracto español de GeoNames](https://download.geonames.org/export/dump/ES.zip), bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). El cálculo identifica 730 municipios cuyo centro aproximado está a 10 km o menos de un punto del catálogo. La lista es parcial y no garantiza acceso por carretera ni zonas de baño aptas. Para volver a calcular las distancias, descarga el ZIP y ejecuta `python3 scripts/beaches.py ruta/ES.zip` después de actualizar el mapa.
- **Recomendaciones**. El acceso desde el resultado exige alquiler dentro del límite y una referencia con base municipal, incluidas las proyecciones. Ordena por cercanía si se elige un municipio y por precio si se elige una provincia. El filtro de datos locales de 2025 permite excluir las proyecciones.
- **Sueldo necesario**. Del ingreso neto mínimo del hogar se restan el segundo sueldo activo y las prestaciones indicadas, con mínimo cero. La función `grossEstimate` busca un bruto anual suficiente en pasos de 100 €, hasta un millón, usando el mismo modelo de nómina. La estimación no garantiza el menor bruto exacto, por el redondeo de retenciones y los saltos fiscales. No cubre regímenes forales.
- **Anuncios**. Se compara la renta completa del anuncio con el precio de oferta por m² multiplicado por los metros introducidos cuando existe oferta por superficie. Si falta, se utiliza la referencia indicada en el mapa. Los campos de habitaciones y muebles describen la vivienda y no cambian la tasación. Los gastos de comunidad se añaden una sola vez por hogar. La fianza y la garantía se pagan al entrar y se excluyen del gasto anual. Las simulaciones de hijos y coche suman únicamente los costes mensuales introducidos.
- **Ayudas**. El [directorio autonómico](src/aidRegions.json) enlaza los organismos de vivienda y el [buscador oficial de convocatorias](https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias). Los plazos dependen de cada convocatoria. La comparación de ingresos con la [renta garantizada ordinaria de 2026](https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/65850d68-8d06-4645-bde7-05374ee42ac7) utiliza la tabla básica por tamaño del hogar sin complementos. Los ingresos actuales declarados pueden diferir de los ingresos computables del ejercicio previo. Hay que comprobar el patrimonio, la unidad de convivencia y los requisitos personales en el [simulador del IMV](https://imv.seg-social.es/). La app no presupone concesiones ni añade ayudas automáticamente.
