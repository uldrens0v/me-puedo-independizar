# ¿Me puedo independizar? · Extensión de alquiler

## Instalación manual

1. Descomprime el ZIP en una carpeta que puedas conservar. Si partes del código fuente, ejecuta `npm ci` y `npm run extension` en la raíz y usa la carpeta `dist-extension`.
2. En un navegador Chromium compatible abre `chrome://extensions` o `edge://extensions`. Activa el modo de desarrollador y pulsa **Cargar descomprimida**.
3. Selecciona la carpeta que contiene `manifest.json`. Si tu organización impide instalar extensiones locales, puedes introducir el alquiler directamente en la calculadora web.

## Cómo usarla

Abre la ficha de una vivienda en alquiler, pulsa el icono de la extensión y elige **Leer alquiler de esta pestaña**. Revisa la cifra. El lector busca un precio mensual explícito en el texto visible. Una lista, una venta o varias cifras distintas pueden impedir la lectura. Si el diseño del portal ha cambiado, introduce el alquiler tú mismo.

Escribe el alquiler completo del piso y cuántas personas lo pagan. Para una habitación cuyo precio ya sea tu parte, indica una sola persona. Introduce tu sueldo neto y tus propios gastos y ahorro. Comprueba los importes de ejemplo antes de decidir.

**Descargar plan para la app** guarda un archivo JSON con los importes. En la app 2.0 selecciona **Abrir plan**, elige el archivo y revisa el resumen antes de pulsar **Restaurar plan**. Puedes elegir el municipio desde el plan de mudanza.

## Privacidad y límites

- La extensión usa los permisos `activeTab` y `scripting`. La lectura se solicita a mano y se limita a Idealista, Fotocasa, pisos.com, habitaclia y yaencontre. No incluye permisos permanentes sobre esos dominios ni un proceso en segundo plano.
- El archivo guardado contiene cifras personales sin cifrar. Excluye la URL del anuncio, la dirección y las fotos.
- La compatibilidad del lector se ha probado con ejemplos simulados. Falta validar la instalación y las fichas reales en cada portal. Los diseños y textos de los anuncios cambian. Verifica siempre el precio, los gastos y la duración del contrato.
