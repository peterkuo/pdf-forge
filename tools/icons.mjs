// Custom Local PDF Forge app icons (rose-red rounded document & stacked layers motif).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function mix(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k)
  ];
}

function roundedRectDist(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const stride = n * 3 + 1;
  const raw = Buffer.alloc(stride * n);
  const topLeft = [0xf4, 0x3f, 0x5e];
  const botRight = [0xbe, 0x12, 0x3c];
  const white = [0xff, 0xff, 0xff];
  const blush = [0xff, 0xe4, 0xe6];
  const rose = [0xe1, 0x1d, 0x48];
  const emerald = [0x05, 0x96, 0x69];

  for (let y = 0; y < n; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      let rgb = mix(topLeft, botRight, u * 0.45 + v * 0.55);

      // Subtle back stacked sheet (offset up-left, translucent blush)
      const backD = roundedRectDist(u, v, 0.43, 0.46, 0.19, 0.25, 0.035);
      if (backD < 0.008) {
        const a = Math.max(0, Math.min(1, (0.008 - backD) / 0.014)) * 0.48;
        rgb = mix(rgb, blush, a);
      }

      // Main front white document sheet with crisp folded corner cut
      const docD = roundedRectDist(u, v, 0.53, 0.52, 0.21, 0.26, 0.035);
      const foldCut = (u - 0.61) + (0.39 - v);
      const sheetEdge = Math.max(docD, foldCut > 0 ? foldCut * 0.72 : -1);
      if (docD < 0.01 && (u < 0.605 || v > 0.395 || (u - 0.605) < (v - 0.26))) {
        const a = Math.max(0, Math.min(1, (0.008 - docD) / 0.012));
        rgb = mix(rgb, white, a);
      }
      // Fold triangle highlight
      if (u >= 0.605 && u <= 0.74 && v >= 0.26 && v <= 0.395 && (u - 0.605) <= (v - 0.26) + 0.005) {
        rgb = mix(rgb, blush, 0.92);
      }

      // Document lines / plus merge glyph inside white sheet
      if (sheetEdge < 0 && docD < -0.01) {
        const line1 = roundedRectDist(u, v, 0.48, 0.45, 0.08, 0.016, 0.01);
        const line2 = roundedRectDist(u, v, 0.51, 0.51, 0.11, 0.016, 0.01);
        const barH = roundedRectDist(u, v, 0.53, 0.635, 0.082, 0.021, 0.012);
        const barV = roundedRectDist(u, v, 0.53, 0.635, 0.021, 0.082, 0.012);
        if (line1 < 0.004 || line2 < 0.004) {
          rgb = mix(rgb, [0xfd, 0xa4, 0xaf], 0.9);
        }
        const plusD = Math.min(barH, barV);
        if (plusD < 0.006) {
          const a = Math.max(0, Math.min(1, (0.006 - plusD) / 0.01));
          rgb = mix(rgb, rose, a);
        }
      }

      // Small emerald zero-upload shield dot at bottom-left corner
      const dotD = Math.hypot(u - 0.26, v - 0.74);
      if (dotD < 0.088) {
        const ring = dotD < 0.068 ? emerald : white;
        const a = Math.max(0, Math.min(1, (0.088 - dotD) / 0.012));
        rgb = mix(rgb, ring, a);
      }

      const off = y * stride + 1 + x * 3;
      raw[off] = rgb[0];
      raw[off + 1] = rgb[1];
      raw[off + 2] = rgb[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
