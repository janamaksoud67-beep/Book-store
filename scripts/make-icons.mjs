#!/usr/bin/env node
// Generates the PWA / favicon set in public/icons from the store-front logo mark.
//   node scripts/make-icons.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const BG = '#8C3B2E';   // terracotta (classic theme primary)
const FG = '#F3EDE3';   // limestone
const glyph = `<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5h16v1a3 3 0 0 1-5.33 1.9A3 3 0 0 1 12 13.5a3 3 0 0 1-2.67-1.1A3 3 0 0 1 4 10.5z"/><path d="M5.5 13.5V20h13v-6.5"/><path d="M10 20v-4h4v4"/>`;

/** size: output px; radius: corner radius as share of size; scale: glyph size as share of size */
const svg = ({ radius, scale }) => {
  const g = 512 * scale, off = (512 - g) / 2, k = g / 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${512 * radius}" fill="${BG}"/>
  <g transform="translate(${off} ${off}) scale(${k})" fill="none" stroke="${FG}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
</svg>`;
};

fs.mkdirSync('public/icons', { recursive: true });
const normal = svg({ radius: 0.22, scale: 0.62 });
fs.writeFileSync('public/icons/icon.svg', normal);
const jobs = [
  ['icon-192.png', 192, normal],
  ['icon-512.png', 512, normal],
  ['icon-maskable-512.png', 512, svg({ radius: 0, scale: 0.5 })],   // full bleed, glyph inside the 80% safe zone
  ['apple-touch-icon.png', 180, svg({ radius: 0, scale: 0.6 })],    // iOS rounds corners itself
];
for (const [name, size, s] of jobs) await sharp(Buffer.from(s)).resize(size, size).png().toFile(`public/icons/${name}`);
console.log('icons written:', ['icon.svg', ...jobs.map(j => j[0])].join(', '));
