# ¿Me puedo independizar? · Datos y método

Consulta realizada el 28 de diciembre de 2026. La app combina tres periodos distintos. Compara una nómina estimada de 2026 con alquileres de 2024. Las referencias profesionales figuran con fecha y fuente en [Salarios.csv](Salarios.csv). Ningún cálculo actualiza el alquiler por inflación.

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

Ejemplo con un pagador, contrato indefinido, menor de 65 años y situación 3. Con 30.000 € brutos, 1.950 € de cotizaciones y 4.926 € de retención, quedan 1.927 € al mes de media. Con un hijo menor de tres años y mínimo compartido quedan 1.968,25 €. Si se añaden 215 € de gastos familiares a los 450 € de gastos generales y 150 € de ahorro, el límite del 30 % es 590,47 €. Tras pagar 550 € de alquiler en el ejemplo de Zaragoza, quedan 603,25 €.

**Límites.** Se estima la nómina ordinaria de un asalariado de territorio común. La declaración final puede variar. Quedan fuera las haciendas forales, autónomos, MUFACE, clases pasivas, múltiples pagadores, regularizaciones, retribuciones irregulares o en especie y deducciones especiales. Los hijos se computan con una modalidad común y se presupone que cumplen los requisitos fiscales. No se modelan las discapacidades de descendientes ni los ascendientes. La opción de jornada parcial aproxima la base por el bruto y la de contrato corto presupone ingresos anualizados. En casos especiales conviene introducir el neto real.

## Alquiler municipal

La prioridad es una cifra anual para el mismo código INE y el mismo año. Se mantienen los datos originales de [SERPAVI 2024, extracción secundaria](https://github.com/albaaa1998-ui/Mapa-alquiler-espana/tree/1a8baff9da3dd518236e4e11349eef537ffeb55b). Para Cataluña se incorporó el [registro de fianzas depositadas en INCASÒL](https://analisi.transparenciacatalunya.cat/d/qww9-bvhh) de la Generalitat, periodo enero–diciembre de 2024. El informe [coverage.json](public/coverage.json) conserva las direcciones y huellas de los ficheros.

| Medida | Municipios |
| --- | ---: |
| Mapa y padrón del INE de 2024 | 8.132 |
| Importe de SERPAVI | 2.555 |
| Registros de INCASÒL, incluidos tramos | 854 |
| Con media numérica en INCASÒL | 554 |
| Con precio en ambas fuentes | 473 |
| Incorporados por INCASÒL con importe mensual | 81 |
| Total con importe mensual propio | 2.636 |
| Sin importe mensual propio | 5.496 |
| De los anteriores, con tramo local de INCASÒL | 276 |
| Sin importe propio y con muestra de proximidad | 3.879 |

Las dos últimas filas pueden solaparse. Se conserva SERPAVI cuando coinciden ambas fuentes. Las medias de depósitos miden contratos con fianza y pueden diferir en tipología de vivienda y composición de los contratos. La ficha muestra el dato complementario. Nunca se transforma un intervalo en su punto medio. Los 81 importes añadidos entran en la vista mensual y el recuento de asequibilidad. El precio por m² y las medianas provinciales siguen usando exclusivamente SERPAVI.

También se revisaron las [fianzas del Observatorio de Vivienda de Galicia](https://www.observatoriodavivenda.gal/gl/fianzas-dos-alugueiros) y el [catálogo de la Comunidad de Madrid](https://datos.comunidad.madrid/catalogo/). En Galicia se localizó un visor integrado sin un fichero municipal comparable validado. En Madrid aparecieron series por código postal, por tamaño de población e índices de variación. No se equipararon esos índices con euros mensuales. Los anuncios comerciales pueden aportar precios solicitados, sujetos a cambios, duplicados y condiciones de reutilización. La app acepta el importe de un anuncio en la ficha sin extraer datos de portales.

### Validación de referencias de proximidad

En cada municipio SERPAVI se ocultó su alquiler por turno. Se compararon dos estimadores con el precio retirado. El primero es la mediana de los restantes municipios de la provincia. El segundo toma hasta los cinco vecinos más cercanos con precio de SERPAVI de esa provincia, a 30 km o menos. Se exigen al menos tres. Se excluyen del cálculo tanto los datos de fianzas como los valores sustituidos. El presupuesto personal nunca filtra esta muestra.

| Muestra | Estimador | Error absoluto medio | Mediana del error absoluto | Percentil 90 del error absoluto |
| --- | --- | ---: | ---: | ---: |
| 2.422 municipios evaluables | Provincia | 71,75 € | 51,09 € | 153,86 € |
| 2.422 municipios evaluables | Cercanos | 46,08 € | 35 € | 100 € |
| 1.176 municipios con menos de 5.000 habitantes | Provincia | 64,05 € | 50 € | 141,98 € |
| 1.176 municipios con menos de 5.000 habitantes | Cercanos | 44,45 € | 35 € | 96,42 € |

Reproducción con Node 24 mediante `node scripts/validate-rents.mjs`. Los importes son euros por mes. La prueba no mide el error en los municipios sin precio publicado, que pueden ser sistemáticamente distintos. La distancia usa centros geográficos aproximados y puede cruzar el mar o una montaña. La referencia cercana aparece en la ficha con sus componentes y su propio margen presupuestario. El mapa conserva la mediana provincial opcional y el rayado para las zonas sin importe.

### Privacidad y publicación

Los datos personales solo se usan en memoria. Al recargar se borran el perfil y las simulaciones. El tema y los favoritos pueden persistir en el almacenamiento local. Los enlaces a las fuentes se abren a petición del usuario. Antes de publicar el proyecto o sus bases de datos hay que revisar las condiciones de reutilización de cada fuente, especialmente la extracción secundaria de alquileres, la cartografía y los agregados de empleo.
