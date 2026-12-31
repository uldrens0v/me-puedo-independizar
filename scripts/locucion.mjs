// Genera una toma de la locución del vídeo en local con el SDK de ElevenLabs.
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { mkdir, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const partes = {
  inicio: `Si cobras mil ochocientos euros al mes, ¿te puedes permitir un alquiler de ochocientos? Vamos a probarlo.`,
  zona: `Elige una provincia y busca tu municipio.
En Zaragoza, puedes usar el precio de referencia o poner el de tu anuncio.
Si eliges tu profesión, la aplicación te propone un sueldo medio.
Aquí vamos a escribir directamente lo que cobramos en limpio.
También puedes incluir otro sueldo o las ayudas que recibes.
Contamos quinientos euros de gastos y apartamos doscientos para ahorrar.`,
  saldo: `Después de pagarlo todo, nos quedan trescientos euros al mes.
Pero ojo, el alquiler se lleva casi la mitad del sueldo.
¿Y si compartimos el piso?
Al dividir el alquiler entre dos, pasaríamos de trescientos a setecientos euros disponibles.`,
  anuncio: `Desde aquí puedes buscar pisos en cinco portales.
Si ves uno que te gusta, guarda el enlace y apunta los metros y la fianza.
El plan de mudanza calcula cuánto necesitas para entrar.
Y te dice cuándo podrías reunir el dinero que te falta.`,
  cierre: `También puedes comparar dos anuncios y ver el coste anual.
O abrir el mapa y buscar municipios que encajen en tu presupuesto.
Mira la diferencia entre Madrid, Valencia y Zaragoza.
¿Dónde te gustaría vivir?
Entra y haz la prueba.`,
};
// Una única toma evita cambios de interpretación entre secciones.
partes.completa = Object.values(partes).join("\n\n");
// Frases nuevas para insertar en la edición de Zaragoza.
partes.ejemplos = `Por ejemplo, vamos a probar con Zaragoza.
Elige una provincia y busca tu municipio.

Desde aquí puedes buscar pisos en cinco portales.
Pulsa en Idealista y verás los pisos en alquiler en Zaragoza.`;
const [parte, modelo = "eleven_v4", voz = "TX3LPaxmHKxFdv7VOQHJ"] =
  process.argv.slice(2);
if (
  !Object.hasOwn(partes, parte) ||
  !/^[a-z0-9_]+$/.test(modelo) ||
  !/^[a-zA-Z0-9]+$/.test(voz)
) {
  console.error(
    "node scripts/locucion.mjs <completa|ejemplos|inicio|zona|saldo|anuncio|cierre> [modelo] [voz]",
  );
  process.exit(1);
}
if (!process.env.ELEVENLABS_API_KEY)
  throw new Error("Falta ELEVENLABS_API_KEY");
const folder = resolve(".cache/linkedin/eleven/estudio", modelo, voz);
await mkdir(folder, { recursive: true });
const base = resolve(folder, parte);
const exists = await access(base + ".mp3").then(
  () => true,
  () => false,
);
if (exists) {
  console.log("Toma ya disponible", parte);
  process.exit(0);
}
const client = new ElevenLabsClient({ maxRetries: 0, timeout: 120 });
const text = partes[parte];
try {
  const result = await client.textToSpeech.convertWithTimestamps(voz, {
    text,
    modelId: modelo,
    ...(modelo === "eleven_multilingual_v2" ? {} : { languageCode: "es" }),
    voiceSettings: { stability: 0.85, similarityBoost: 0.76 },
    outputFormat: "mp3_44100_128",
  });
  await writeFile(base + ".mp3", Buffer.from(result.audioBase64, "base64"), {
    flag: "wx",
  });
  await writeFile(
    base + ".json",
    JSON.stringify(result.alignment ?? result.normalizedAlignment ?? {}),
  );
  console.log(parte, text.length, base);
} catch (error) {
  const detail = error.body?.detail;
  console.error(
    error.statusCode,
    detail?.status,
    (detail?.message || (typeof detail === "string" ? detail : error.name))
      .replaceAll(process.env.ELEVENLABS_API_KEY, "[oculta]")
      .slice(0, 320),
  );
  process.exitCode = 1;
}
