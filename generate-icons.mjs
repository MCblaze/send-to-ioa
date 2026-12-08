import { writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])));
  return Buffer.concat([length, typeBytes, data, checksum]);
}

function setPixel(raw, size, x, y, [r, g, b, a = 255]) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const offset = y * (size * 4 + 1) + 1 + x * 4;
  raw[offset] = r;
  raw[offset + 1] = g;
  raw[offset + 2] = b;
  raw[offset + 3] = a;
}

function drawIcon(size) {
  const navy = [16, 27, 53, 255];
  const mint = [146, 242, 194, 255];
  const white = [255, 255, 255, 255];
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0;
    for (let x = 0; x < size; x += 1) setPixel(raw, size, x, y, navy);
  }
  const minX = Math.floor(size * .2);
  const shaftEnd = Math.floor(size * .64);
  const shaftTop = Math.floor(size * .43);
  const shaftBottom = Math.floor(size * .58);
  for (let y = shaftTop; y <= shaftBottom; y += 1) {
    for (let x = minX; x <= shaftEnd; x += 1) setPixel(raw, size, x, y, mint);
  }
  const tipX = Math.floor(size * .8);
  const centerY = Math.floor(size * .505);
  const halfHeight = Math.floor(size * .22);
  for (let x = shaftEnd; x <= tipX; x += 1) {
    const progress = (x - shaftEnd) / Math.max(1, tipX - shaftEnd);
    const spread = Math.floor((1 - progress) * halfHeight);
    for (let y = centerY - spread; y <= centerY + spread; y += 1) setPixel(raw, size, x, y, mint);
  }
  const cx = Math.floor(size * .27);
  const cy = Math.floor(size * .75);
  const radius = Math.floor(size * .055);
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) setPixel(raw, size, x, y, white);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

await Promise.all([
  writeFile("icon-192.png", drawIcon(192)),
  writeFile("icon-512.png", drawIcon(512)),
]);

console.log("Generated Android PWA icons");
