// Generates icon16/48/128.png: sky-blue circle with a dark "F". Run: node icons/make-icons.mjs
import fs from "node:fs";
import zlib from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, c]);
};

function png(size) {
  const S = 4; // supersampling
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = [0];
    for (let x = 0; x < size; x++) {
      let circle = 0, letter = 0;
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++) {
          const u = (x + (sx + 0.5) / S) / size, v = (y + (sy + 0.5) / S) / size;
          if ((u - 0.5) ** 2 + (v - 0.5) ** 2 <= 0.25) {
            circle++;
            const stem = u >= 0.34 && u <= 0.46 && v >= 0.26 && v <= 0.74;
            const top = u >= 0.34 && u <= 0.68 && v >= 0.26 && v <= 0.37;
            const mid = u >= 0.34 && u <= 0.62 && v >= 0.46 && v <= 0.56;
            if (stem || top || mid) letter++;
          }
        }
      const n = S * S, a = circle / n, l = circle ? letter / circle : 0;
      const sky = [0x9d, 0xd2, 0xff], ink = [0x1f, 0x1f, 0x1f];
      row.push(...sky.map((c, i) => Math.round(c * (1 - l) + ink[i] * l)), Math.round(a * 255));
    }
    rows.push(Buffer.from(row));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const size of [16, 48, 128]) fs.writeFileSync(new URL(`icon${size}.png`, import.meta.url), png(size));
console.log("icons written");
