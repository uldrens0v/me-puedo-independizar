import { crc32, deflateSync } from "node:zlib";
import type { Plugin } from "vite";
import { symbol } from "../src/mark";

const blue = "184cd5";
const box = 320,
  dx = 40,
  dy = 73,
  width = 17;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}"><rect width="${box}" height="${box}" fill="#fff"/><path transform="translate(${dx} ${dy})" stroke="#${blue}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none" d="${symbol}"/></svg>`;

// Only the absolute M, L, Q and C commands used by the house and key.
function trace(dot: (x: number, y: number) => void) {
  let x = 0,
    y = 0;
  for (const [, command, args] of symbol.matchAll(/([a-z])([^a-z]*)/gi)) {
    const points = args.trim().split(/[ ,]+/).map(Number);
    const count = { M: 2, L: 2, Q: 4, C: 6 }[command];
    if (points.length !== count || !points.every(Number.isFinite)) {
      throw new Error("Trazo de icono no admitido: " + command + args);
    }
    const [a, b, c, d, e, f] = points;
    if (command !== "M") {
      // Sample each Bézier closely enough for overlapping round strokes.
      for (let i = 0; i <= 256; i++) {
        const t = i / 256,
          u = 1 - t;
        if (command === "L") dot(u * x + t * a, u * y + t * b);
        else if (command === "Q")
          dot(
            u * u * x + 2 * u * t * a + t * t * c,
            u * u * y + 2 * u * t * b + t * t * d,
          );
        else
          dot(
            u ** 3 * x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * e,
            u ** 3 * y + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * f,
          );
      }
    }
    x = points[count - 2];
    y = points[count - 1];
  }
}

function chunk(tag: string, data = Buffer.alloc(0)) {
  const block = Buffer.alloc(data.length + 12);
  block.writeUInt32BE(data.length);
  block.write(tag, 4);
  data.copy(block, 8);
  block.writeUInt32BE(crc32(block.subarray(4, -4)), block.length - 4);
  return block;
}

function png(size: number) {
  // Subpixel coverage produces an antialiased edge without a browser or canvas.
  const samples = 6,
    side = size * samples,
    scale = side / box;
  const mask = new Uint8Array(side * side);
  const radius = (width * scale) / 2;
  trace((x, y) => {
    const cx = (x + dx) * scale - 0.5;
    const cy = (y + dy) * scale - 0.5;
    for (let row = Math.ceil(cy - radius); row <= cy + radius; row++) {
      const span = Math.sqrt(radius ** 2 - (row - cy) ** 2);
      mask.fill(
        1,
        row * side + Math.ceil(cx - span),
        row * side + Math.floor(cx + span) + 1,
      );
    }
  });

  // Indexed PNG. Each byte counts the covered samples in a single pixel.
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 3;
  const color = Buffer.from(blue, "hex");
  const palette = Buffer.alloc((samples ** 2 + 1) * 3);
  for (let i = 0; i < palette.length; i++) {
    palette[i] = Math.round(
      255 + ((color[i % 3] - 255) * Math.floor(i / 3)) / samples ** 2,
    );
  }
  const pixels = Buffer.alloc((size + 1) * size);
  for (let y = 0; y < side; y++) {
    const line = Math.floor(y / samples) * (size + 1) + 1;
    for (let x = 0; x < side; x++) {
      pixels[line + Math.floor(x / samples)] += mask[y * side + x];
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", palette),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND"),
  ]);
}

export function icons(target: "site" | "extension"): Plugin {
  const files = new Map<string, () => Buffer>(
    target === "extension"
      ? [["icon.png", () => png(192)]]
      : [
          ["icon.svg", () => Buffer.from(svg)],
          ["icon-192.png", () => png(192)],
          ["icon-512.png", () => png(512)],
        ],
  );
  return {
    name: "independizar-icons",
    configureServer(server) {
      const cache = new Map<string, Buffer>();
      server.middlewares.use((req, res, next) => {
        const file = req.url?.split("?")[0].slice(1) ?? "";
        const render = files.get(file);
        if (!render) return next();
        const body = cache.get(file) ?? render();
        cache.set(file, body);
        res.setHeader(
          "Content-Type",
          file.endsWith(".svg") ? "image/svg+xml" : "image/png",
        );
        res.end(body);
      });
    },
    generateBundle() {
      for (const [fileName, render] of files)
        this.emitFile({ type: "asset", fileName, source: render() });
    },
  };
}
