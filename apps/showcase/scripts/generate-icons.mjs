// Draws the brand mark as opaque RGB PNGs. iOS rejects icons with alpha.
import { readFile, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const root = new URL("../", import.meta.url);
const mark = JSON.parse(
  await readFile(new URL("src/config/brandMark.json", root), "utf8"),
);

const background = [0x17, 0x20, 0x2e];
const ink = [0xff, 0xff, 0xff];
const accent = [0x4a, 0x7b, 0xf7];
const samples = 4;

const contains = (polygon, x, y) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
};

const colorAt = (x, y) =>
  contains(mark.counter, x, y)
    ? accent
    : contains(mark.outline, x, y)
      ? ink
      : background;

/** `scale` is the share of the canvas that the 24-unit mark grid covers. */
const render = (size, scale) => {
  const stride = 1 + size * 3;
  const pixels = Buffer.alloc(size * stride);
  const unit = mark.viewBox / (size * scale);
  const inset = (size * (1 - scale)) / 2;
  for (let row = 0; row < size; row += 1)
    for (let column = 0; column < size; column += 1) {
      const sum = [0, 0, 0];
      for (let i = 0; i < samples * samples; i += 1) {
        const dx = ((i % samples) + 0.5) / samples;
        const dy = (Math.floor(i / samples) + 0.5) / samples;
        colorAt(
          (column + dx - inset) * unit,
          (row + dy - inset) * unit,
        ).forEach((value, channel) => (sum[channel] += value));
      }
      sum.forEach((value, channel) => {
        pixels[row * stride + 1 + column * 3 + channel] = Math.round(
          value / samples ** 2,
        );
      });
    }
  return pixels;
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
};
const encodePng = (size, pixels) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // truecolor RGB, no alpha
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const targets = [
  { file: "assets/icon.png", size: 1024, scale: 0.88 },
  // Android masks the outer third of an adaptive icon.
  { file: "assets/adaptive-icon.png", size: 1024, scale: 0.6 },
  { file: "assets/favicon.png", size: 48, scale: 1.1 },
  { file: "public/favicon.png", size: 48, scale: 1.1 },
  { file: "public/apple-touch-icon.png", size: 180, scale: 0.88 },
];
for (const { file, size, scale } of targets) {
  await writeFile(new URL(file, root), encodePng(size, render(size, scale)));
  console.log(`${file} ${size}×${size}`);
}
