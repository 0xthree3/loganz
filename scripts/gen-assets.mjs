#!/usr/bin/env node
/**
 * 生成确定性的本地 OG 图、favicon PNG 与 favicon SVG。
 * 纯 Node（zlib + 手写 PNG 编码），无第三方依赖、无网络请求。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));
const lerp = (a, b, t) => a + (b - a) * t;

function createCanvas(width, height, top, bottom) {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const t = height === 1 ? 0 : y / (height - 1);
    const r = lerp(top[0], bottom[0], t);
    const g = lerp(top[1], bottom[1], t);
    const b = lerp(top[2], bottom[2], t);
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      pixels[i] = clamp(r);
      pixels[i + 1] = clamp(g);
      pixels[i + 2] = clamp(b);
      pixels[i + 3] = 255;
    }
  }
  return { width, height, pixels };
}

function blob(canvas, x, y, r, g, b, alpha) {
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
  if (alpha <= 0) return;
  const i = (y * canvas.width + x) * 4;
  canvas.pixels[i] = clamp(r * alpha + canvas.pixels[i] * (1 - alpha));
  canvas.pixels[i + 1] = clamp(g * alpha + canvas.pixels[i + 1] * (1 - alpha));
  canvas.pixels[i + 2] = clamp(b * alpha + canvas.pixels[i + 2] * (1 - alpha));
  canvas.pixels[i + 3] = 255;
}

function fillCircle(canvas, cx, cy, radius, color, alpha) {
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(canvas.width - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(canvas.height - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) {
        blob(canvas, x, y, color[0], color[1], color[2], alpha);
      }
    }
  }
}

function strokeCircle(canvas, cx, cy, radius, color, alpha, width) {
  const inner = radius - width;
  const outer = radius + width;
  const x0 = Math.max(0, Math.floor(cx - outer));
  const x1 = Math.min(canvas.width - 1, Math.ceil(cx + outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const y1 = Math.min(canvas.height - 1, Math.ceil(cy + outer));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= outer * outer && d2 >= inner * inner) {
        blob(canvas, x, y, color[0], color[1], color[2], alpha);
      }
    }
  }
}

function fillRect(canvas, x, y, width, height, color, alpha) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(canvas.width, x + width);
  const y1 = Math.min(canvas.height, y + height);
  for (let py = y0; py < y1; py += 1) {
    for (let px = x0; px < x1; px += 1) {
      blob(canvas, px, py, color[0], color[1], color[2], alpha);
    }
  }
}

function insideRoundRect(px, py, x, y, width, height, radius) {
  if (px < x || py < y || px >= x + width || py >= y + height) return false;
  const cx = Math.max(x + radius, Math.min(px, x + width - radius));
  const cy = Math.max(y + radius, Math.min(py, y + height - radius));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function fillRoundRect(canvas, x, y, width, height, radius, color, alpha) {
  for (let py = Math.max(0, y); py < Math.min(canvas.height, y + height); py += 1) {
    for (let px = Math.max(0, x); px < Math.min(canvas.width, x + width); px += 1) {
      if (insideRoundRect(px, py, x, y, width, height, radius)) {
        blob(canvas, px, py, color[0], color[1], color[2], alpha);
      }
    }
  }
}

function strokeRoundRect(canvas, x, y, width, height, radius, color, alpha, lineWidth) {
  for (let py = Math.max(0, y); py < Math.min(canvas.height, y + height); py += 1) {
    for (let px = Math.max(0, x); px < Math.min(canvas.width, x + width); px += 1) {
      if (!insideRoundRect(px, py, x, y, width, height, radius)) continue;
      if (
        !insideRoundRect(
          px,
          py,
          x + lineWidth,
          y + lineWidth,
          width - lineWidth * 2,
          height - lineWidth * 2,
          Math.max(0, radius - lineWidth),
        )
      ) {
        blob(canvas, px, py, color[0], color[1], color[2], alpha);
      }
    }
  }
}

function drawGrid(canvas, step, alpha) {
  for (let x = 0; x < canvas.width; x += step) {
    fillRect(canvas, x, 0, 1, canvas.height, [255, 255, 255], alpha);
  }
  for (let y = 0; y < canvas.height; y += step) {
    fillRect(canvas, 0, y, canvas.width, 1, [255, 255, 255], alpha);
  }
}

function drawGlow(canvas, cx, cy, radius, color, strength) {
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= radius) continue;
      const falloff = 1 - distance / radius;
      blob(canvas, x, y, color[0], color[1], color[2], strength * falloff * falloff);
    }
  }
}

function renderOg() {
  const canvas = createCanvas(1200, 630, [10, 15, 20], [16, 24, 33]);
  drawGrid(canvas, 48, 0.04);
  drawGlow(canvas, 930, 120, 520, [34, 211, 238], 0.16);
  drawGlow(canvas, 180, 620, 420, [96, 165, 250], 0.08);

  // 抽象终端窗口
  fillRoundRect(canvas, 140, 180, 600, 330, 16, [15, 26, 36], 0.94);
  strokeRoundRect(canvas, 140, 180, 600, 330, 16, [90, 113, 134], 0.55, 2);
  fillCircle(canvas, 182, 218, 7, [34, 211, 238], 0.9);
  fillCircle(canvas, 210, 218, 7, [90, 113, 134], 0.75);
  fillCircle(canvas, 238, 218, 7, [38, 53, 68], 1);

  fillRect(canvas, 176, 260, 132, 8, [34, 211, 238], 0.85);
  fillRect(canvas, 320, 260, 250, 8, [90, 113, 134], 0.45);
  fillRect(canvas, 196, 294, 340, 8, [199, 210, 222], 0.28);
  fillRect(canvas, 196, 328, 210, 8, [34, 211, 238], 0.5);
  fillRect(canvas, 418, 328, 240, 8, [90, 113, 134], 0.4);
  fillRect(canvas, 196, 362, 290, 8, [199, 210, 222], 0.22);
  fillRect(canvas, 176, 396, 90, 8, [90, 113, 134], 0.5);
  fillRect(canvas, 278, 396, 310, 8, [199, 210, 222], 0.2);
  fillRect(canvas, 176, 430, 220, 8, [34, 211, 238], 0.35);
  fillRect(canvas, 408, 430, 120, 8, [90, 113, 134], 0.35);
  fillRect(canvas, 176, 464, 60, 8, [90, 113, 134], 0.45);

  // 右侧几何装饰
  strokeCircle(canvas, 1000, 330, 170, [34, 211, 238], 0.28, 2);
  strokeCircle(canvas, 1000, 330, 105, [45, 212, 191], 0.18, 2);
  strokeCircle(canvas, 1000, 330, 42, [96, 165, 250], 0.22, 2);
  fillCircle(canvas, 1120, 190, 6, [34, 211, 238], 0.8);
  fillCircle(canvas, 860, 470, 5, [96, 165, 250], 0.7);

  return encodePng(canvas.width, canvas.height, canvas.pixels);
}

function renderFaviconPng() {
  const size = 32;
  const canvas = createCanvas(size, size, [10, 15, 20], [10, 15, 20]);
  fillRoundRect(canvas, 0, 0, size, size, 7, [10, 15, 20], 1);
  strokeRoundRect(canvas, 0, 0, size, size, 7, [34, 211, 238], 0.55, 1);
  fillRect(canvas, 10, 7, 3, 17, [34, 211, 238], 1);
  fillRect(canvas, 10, 21, 13, 3, [34, 211, 238], 1);
  fillCircle(canvas, 23, 9, 2, [103, 232, 249], 1);
  return encodePng(canvas.width, canvas.height, canvas.pixels);
}

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-label="loganz">
  <rect width="32" height="32" rx="7" fill="#0A0F14" stroke="#22D3EE" stroke-opacity=".55"/>
  <path d="M11 8v14h11" fill="none" stroke="#22D3EE" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="23" cy="9" r="2" fill="#67E8F9"/>
</svg>
`;

const og = renderOg();
const favicon = renderFaviconPng();

mkdirSync(join(ROOT, 'public/og'), { recursive: true });
writeFileSync(join(ROOT, 'public/og/og-default.png'), og);
writeFileSync(join(ROOT, 'public/favicon-32.png'), favicon);
writeFileSync(join(ROOT, 'public/favicon.svg'), FAVICON_SVG);

console.log(
  `gen:assets OK: og-default.png ${(og.length / 1024).toFixed(1)}KB, favicon-32.png ${favicon.length}B, favicon.svg`,
);
