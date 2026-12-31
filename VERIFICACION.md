# Verificación local de ¿Me puedo independizar? 2.1

## Comprobaciones de la versión 2.1

- `src/space.test.ts` comprueba en los 8.132 municipios con cobertura que el precio de 73 m² permite esos 73 m² y que, al quitar un céntimo, permite 72. Las alternativas excluyen las zonas cuyo único precio por m² procede de la provincia.
- `src/commute.test.ts` comprueba el coste de abonos y viajes diarios, los empates, el cambio de ahorro al variar los días presenciales y las entradas con coma decimal.
- `scripts/check-space.py` recorre el comparador sin red entre 320 y 1.440 px. Comprueba los planos, los precios personalizados, el cambio de zona, la exportación PNG y la vuelta al mapa. La guía también prueba el tema oscuro y la recuperación del resultado al cancelar.
- `scripts/check-year.py` comprueba la reproducción en el HTML autónomo, el salto a un capítulo y el acceso al ejemplo, el reparto de 800 € entre tres, el calendario y su CSV. El reparto reserva para el usuario el céntimo sobrante cuando el alquiler no es divisible. Los gastos únicos y la firma se contabilizan en céntimos. La firma de un alquiler de 800 € entre tres, con un mes de fianza, exige 533,34 € por la parte simulada.
- `scripts/check-tools.py` recorre los seis simuladores originales, comprueba los resultados, restaura valores, prueba la ocultación de sueldos y descarga los dos formatos del observatorio. Revisa las pantallas a 320, 390 y 1.400 píxeles y ejecuta axe-core con `AXE=1`.
- `scripts/check-pwa.py` sirve únicamente la compilación, comprueba la navegación del directorio a Zaragoza, lee el enlace copiado y recarga sin red con el trabajador de servicio en dos rutas distintas.
- `scripts/directory.mjs` verifica la cobertura contra el inventario existente. El informe de 52 territorios está en `dist/alquiler/cobertura.json`. Los datos siguen siendo los de la edición 2025.
- `scripts/check-extension.py` prueba el panel compilado con una API de pestañas simulada, el lector de precios sobre HTML local y la apertura del JSON en la app. La política del Chromium de pruebas impide instalar extensiones descomprimidas. Quedan pendientes las pruebas de instalación y compatibilidad en anuncios reales.

## Resultado

- Compilación con TypeScript en modo estricto y Vite. El ZIP incluye el archivo de bloqueo de dependencias.
- 125 pruebas de Vitest superadas. La tarea de cobertura se limita a **src/finance.ts**, **src/rents.ts**, **src/payroll.ts**, **src/moving.ts**, **src/scenarios.ts**, **src/firstYear.ts** y **src/planFile.ts**. La métrica no certifica el cumplimiento fiscal.
- Para los 8.132 municipios y los 52 territorios se comprueba que cada operación genera cuatro o cinco enlaces HTTPS a los dominios previstos. Se distinguen la capital y su provincia, los homónimos y los nombres con artículos. [Ejemplos y límites de la comprobación externa](docs/PORTALES.md).
- La prueba `scripts/check-guide.py` recorre la guía sin conexión, los 52 territorios, el selector de Gran Canaria, las profesiones, las ayudas, la navegación con teclado y la transferencia del presupuesto al mapa. axe-core comprueba ocho estados de la guía, incluido el tema oscuro.
- `scripts/check-tutorial.py` simula direcciones IPv4 e IPv6, una red ya conocida, un fallo de consulta y almacenamiento bloqueado. Comprueba el alquiler personalizado, la opción sin trabajo, las ayudas, la edición del precio y el recorrido hasta la mudanza. Revisa el foco y el tamaño de los controles del mapa.
- `scripts/check-advice.py` prueba el resultado con sueldo manual, el mapa de ayudas, la comparación de un anuncio de 50 m², la comunidad, los gastos adicionales, el directorio y los filtros geográficos. Revisa el ancho de las ventanas a 320, 390 y 1.024 píxeles con ajustes de lectura activados. Las pruebas automáticas de accesibilidad no certifican la conformidad con WCAG 2.2 AA.
- La prueba adicional scripts/check-moving.py ejecuta el HTML con la red deshabilitada. Comprueba el reparto de la renta, gastos anuales, reserva, cambio de plazo, lista de pisos, importación de un archivo incompatible, restauración, reinicio, radio, precio y orden de la exportación CSV. También comprueba la nómina ordinaria con 14 pagas. El informe de Zaragoza se imprimió en una página A4.
- El padrón de 2024 y GISCO coinciden en los 8.132 códigos municipales. Se comprobó la búsqueda por código de cada municipio y de los 52 territorios, además de las sumas de población por territorio.
- El modo automático usa datos locales de 2025 en 797 municipios. Se probaron los 8.132 municipios en las 25 superficies, los cambios de superficie, los casos sin oferta y las variaciones negativas. Se comprobó que la selección del ranking excluye las estimaciones al pedir datos locales de 2025.
- Para 2.636 importes y cinco límites se comprueba que el sueldo neto mínimo calculado cubre el alquiler y que un euro menos ya no lo hace.
- En Chromium, Playwright probó el contenido de dist con rutas simuladas locales y el HTML autónomo con peticiones bloqueadas. Se comprobaron el selector profesional, el sueldo manual, los ajustes por hijos, discapacidad y gastos, la aplicación del neto al mapa, las fianzas de Castellolí, el directorio, la búsqueda de Usansolo, la ficha provincial de Madrid, los precios redondeados del mapa, el histograma, el cambio de color, guardados, error de carga, filtros, estimación de superficie, comparación de tres municipios, ofertas, exportación y funcionamiento táctil.
- Se probaron anchos de 320 a 1.440 píxeles. En la ronda anterior, en 12 anchos de 320 a 1.280 se recorrió la selección de pescadero, dos hijos, catorce pagas y una localidad navarra. La revisión de axe-core con etiquetas WCAG 2 A/AA y 2.1 A/AA no encontró infracciones automáticas en las ocho vistas anteriores ni en las cuatro comprobaciones adicionales de gastos, mudanza, radio y nómina ordinaria. No equivale a una certificación ni a una prueba manual con tecnologías de asistencia.
- Los diagramas, el vídeo y el ejemplo de dos ofertas se generaron con datos de demostración, sin salarios del usuario.

## Rendimiento del mapa en la versión 1.1

Chromium sin interfaz gráfica, ventana de 1.440 × 900. Doce actualizaciones programáticas del control de salario, desde 1.200 hasta 1.915 € en pasos de 65 €. Se midió el tiempo desde el envío del evento hasta la segunda llamada de animación, tomando la mediana por vista.

| Vista | Antes | Después |
| --- | ---: | ---: |
| Provincias | 41,45 ms | 44,40 ms |
| Municipios | 184,60 ms | 115,15 ms |

La versión inicial de esta ronda recreaba los elementos React para cada polígono en cada ajuste. La optimización conserva los nodos SVG y modifica los atributos de color y opacidad de las zonas que cambian de categoría. Se eliminó la transición de color en la capa municipal. La prueba provincial fue ligeramente más lenta y la municipal bajó cerca de un 38 %. Son dos ejecuciones locales, sin aislamiento de carga. El indicador no es INP ni mide todo el tiempo hasta el último píxel.

El script scripts/benchmark.py permite repetir el ensayo en la edición actual. Los valores originales están en docs/benchmark. Los tiempos dependen del equipo.

## Límites

Las pruebas locales de navegador se han ejecutado en Chromium. Quedan fuera Safari, Firefox y dispositivos físicos. El precio de referencia proviene de una extracción secundaria sin licencia explícita en el repositorio consultado. Antes de redistribuir, comprueba los permisos aplicables al CSV y a la cartografía. La procedencia y las huellas SHA-256 se incluyen en public/coverage.json.
