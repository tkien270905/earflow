'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'icons');
const DOWNLOADS_DIR = path.join(ROOT, 'downloads');

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

// Precompute CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius));
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Renders the EarFlow icon (matching icons/icon.svg: solid #116b51 background
 * with subtle rounded badge and 3 #e5f5e9 waveform bars in 8:15:10 proportion).
 * Uses opaque #116b51 full-bleed background so iOS/Android maskable icons never
 * render black corners.
 */
function renderEarFlowIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const bgR = 0x11, bgG = 0x6b, bgB = 0x51; // #116b51
  const fgR = 0xe5, fgG = 0xf5, fgB = 0xe9; // #e5f5e9
  const hiR = 0x18, hiG = 0x7d, hiB = 0x60; // subtle inner card highlight

  // Coordinates normalized from 512x512 icons/icon.svg
  const s = size / 512;
  const bars = [
    { x: 162 * s, y: 196 * s, w: 46 * s, h: 120 * s, r: 23 * s },
    { x: 233 * s, y: 136 * s, w: 46 * s, h: 240 * s, r: 23 * s },
    { x: 304 * s, y: 176 * s, w: 46 * s, h: 160 * s, r: 23 * s }
  ];
  const innerPad = 36 * s;
  const innerSize = 440 * s;
  const innerRad = 110 * s;

  // 2x2 supersampling for crisp anti-aliased edges
  const offsets = [0.25, 0.75];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let fgHits = 0;
      let hiHits = 0;
      for (let oy = 0; oy < 2; oy++) {
        for (let ox = 0; ox < 2; ox++) {
          const sx = x + offsets[ox];
          const sy = y + offsets[oy];
          let inBar = false;
          for (let b = 0; b < bars.length; b++) {
            const bar = bars[b];
            if (insideRoundedRect(sx, sy, bar.x, bar.y, bar.w, bar.h, bar.r)) {
              inBar = true;
              break;
            }
          }
          if (inBar) {
            fgHits++;
          } else if (insideRoundedRect(sx, sy, innerPad, innerPad, innerSize, innerSize, innerRad)) {
            hiHits++;
          }
        }
      }

      const tFg = fgHits / 4;
      const tHi = hiHits / 4;
      const baseR = bgR + (hiR - bgR) * tHi * 0.35;
      const baseG = bgG + (hiG - bgG) * tHi * 0.35;
      const baseB = bgB + (hiB - bgB) * tHi * 0.35;

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(baseR + (fgR - baseR) * tFg);
      rgba[idx + 1] = Math.round(baseG + (fgG - baseG) * tFg);
      rgba[idx + 2] = Math.round(baseB + (fgB - baseB) * tFg);
      rgba[idx + 3] = 255;
    }
  }

  return encodePngRgba(size, size, rgba);
}

function buildIosMobileconfig(origin, iconBase64) {
  const cleanOrigin = String(origin || 'https://earflow.vercel.app').replace(/\/+$/, '');
  const formattedIcon = iconBase64.match(/.{1,76}/g).join('\n        ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>
        ${formattedIcon}
      </data>
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>EarFlow</string>
      <key>PayloadDescription</key>
      <string>Cài đặt biểu tượng EarFlow toàn màn hình lên iPhone/iPad.</string>
      <key>PayloadDisplayName</key>
      <string>EarFlow WebClip</string>
      <key>PayloadIdentifier</key>
      <string>app.earflow.translator.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>9B2D7F41-6C5A-4E12-A844-E7A1F019C201</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${cleanOrigin}/?source=ios-app</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Cài đặt trực tiếp ứng dụng EarFlow (Dịch tai nghe Anh - Việt offline) lên màn hình chính iPhone/iPad ở chế độ toàn màn hình, không cần App Store hay TestFlight.</string>
  <key>PayloadDisplayName</key>
  <string>EarFlow — Dịch Tai Nghe Offline (iOS)</string>
  <key>PayloadIdentifier</key>
  <string>app.earflow.translator.profile</string>
  <key>PayloadOrganization</key>
  <string>EarFlow</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>5E1C820A-9F34-4B78-9A11-3C8E7D20A100</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}

const sizes = [180, 192, 512];
let icon180Base64 = '';
for (const size of sizes) {
  const png = renderEarFlowIconPng(size);
  const outPath = path.join(ICONS_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, png);
  if (size === 180) {
    icon180Base64 = png.toString('base64');
  }
  console.log(`Generated icons/icon-${size}.png (${png.length} bytes)`);
}

const iconModulePath = path.join(ICONS_DIR, 'icon-180-base64.mjs');
fs.writeFileSync(
  iconModulePath,
  `// Auto-generated by tools/generate-mobile-packages.js\nexport const ICON_180_BASE64 = '${icon180Base64}';\n`,
  'utf8'
);
console.log(`Generated icons/icon-180-base64.mjs (${icon180Base64.length} base64 chars)`);

const targetOrigin = process.argv[2] || 'https://earflow.vercel.app';
const mobileconfig = buildIosMobileconfig(targetOrigin, icon180Base64);
const profilePath = path.join(DOWNLOADS_DIR, 'earflow-ios.mobileconfig');
fs.writeFileSync(profilePath, mobileconfig, 'utf8');
console.log(`Generated downloads/earflow-ios.mobileconfig (${Buffer.byteLength(mobileconfig)} bytes) -> ${targetOrigin}`);
