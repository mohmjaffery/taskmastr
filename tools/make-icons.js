// Draws the Taskmastr app icon (a bold blue "T" on white) and writes app/icons/icon-180.png, icon-192.png and icon-512.png.
// No npm packages: the PNG files are encoded by hand with Node's built-in zlib.
// Run from the project folder:  node tools/make-icons.js
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BLUE = [0x0a, 0x64, 0xe0];
const WHITE = [0xff, 0xff, 0xff];

// The "T", in fractions of the icon size. Two rounded rectangles: the top bar and the stem.
const SHAPES = [
  { x0: 0.22, y0: 0.21, x1: 0.78, y1: 0.385, r: 0.045 }, // top bar
  { x0: 0.405, y0: 0.21, x1: 0.595, y1: 0.79, r: 0.045 } // stem
];

// Signed distance from point (px, py) to a rounded rectangle: negative inside.
function roundRectDist(px, py, s) {
  const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
  const hx = (s.x1 - s.x0) / 2 - s.r, hy = (s.y1 - s.y0) / 2 - s.r;
  const qx = Math.abs(px - cx) - hx, qy = Math.abs(py - cy) - hy;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - s.r;
}
const inside = (x, y) => SHAPES.some(s => roundRectDist(x, y, s) <= 0);

function draw(size) {
  const SS = 4; // 4x4 samples per pixel for smooth edges
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3); // filter byte 0, then RGB
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        if (inside((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size)) hit++;
      }
      const t = hit / (SS * SS);
      for (let c = 0; c < 3; c++) row[1 + x * 3 + c] = Math.round(WHITE[c] * (1 - t) + BLUE[c] * t);
    }
    rows.push(row);
  }
  return Buffer.concat(rows);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGB, no alpha (iOS-friendly)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(draw(size), { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const out = path.join(__dirname, '..', 'app', 'icons');
fs.mkdirSync(out, { recursive: true });
for (const size of [180, 192, 512]) {
  const file = path.join(out, 'icon-' + size + '.png');
  fs.writeFileSync(file, png(size));
  console.log('wrote', path.relative(process.cwd(), file), fs.statSync(file).size, 'bytes');
}
