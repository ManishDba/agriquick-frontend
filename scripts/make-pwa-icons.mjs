// PWA icons (public/icons): hare tile par peela tractor - BrandLogo jaisa. Logo badle to dobara chalayein:
//   node scripts/make-pwa-icons.mjs
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Tractor } from "lucide-react";
import sharp from "sharp";

const GREEN = "#176B3A";
const GOLD = "#F5B82E";
const glyph = renderToStaticMarkup(React.createElement(Tractor, { size: 24, color: GOLD, strokeWidth: 2 }))
  .replace(/<svg[^>]*>/, "")
  .replace("</svg>", "");

// maskable: Android gol / chaukor kaat sakta hai -> icon beech ke 60% mein (safe zone)
const svg = (size, { maskable = false, radius = 0.22 } = {}) => {
  const scale = maskable ? 0.5 : 0.62;
  const g = size * scale;
  const off = (size - g) / 2;
  const r = maskable ? 0 : size * radius;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<rect width="${size}" height="${size}" rx="${r}" fill="${GREEN}"/>
<g transform="translate(${off} ${off}) scale(${g / 24})" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
</svg>`;
};

const out = [
  ["icon-192.png", svg(192)],
  ["icon-512.png", svg(512)],
  ["maskable-512.png", svg(512, { maskable: true })],
  ["apple-touch-icon.png", svg(180, { maskable: true })], // iOS khud kone gol karta hai
];
for (const [name, s] of out) await sharp(Buffer.from(s)).png().toFile(`public/icons/${name}`);
console.log("icons:", out.map(([n]) => n).join(", "));
