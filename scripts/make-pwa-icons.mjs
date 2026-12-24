// Logo se saare icons + splash ki image. Logo badle to scripts/brand/ ki files badal kar dobara chalayein:
//   node scripts/make-pwa-icons.mjs
//   scripts/brand/logo.png   = app ka logo (transparent)        -> icons, favicon, public/brand/logo.png
//   scripts/brand/splash.jpg = naam wala poora logo (safed par) -> public/brand/splash.webp
// Icons badlein to public/sw.js ka VERSION bhi badhayein (purane icon phone ke cache mein rehte hain).
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const WHITE = "#FFFFFF";
await mkdir("public/brand", { recursive: true });
await mkdir("public/icons", { recursive: true });
const logo = await sharp("scripts/brand/logo.png").trim().png().toBuffer();

/** Safed tile par logo. scale = tile ka kitna hissa; radius = kone ki golai */
const tile = async (size, { scale = 0.78, radius = 0 } = {}) => {
  const inner = Math.round(size * scale);
  const mark = await sharp(logo).resize(inner, inner, { fit: "contain", background: "#0000" }).png().toBuffer();
  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * radius}" fill="${WHITE}"/></svg>`;
  return sharp(Buffer.from(base)).composite([{ input: mark, gravity: "center" }]).png({ compressionLevel: 9 }).toBuffer();
};

await writeFile("public/icons/icon-192.png", await tile(192, { radius: 0.22 }));
await writeFile("public/icons/icon-512.png", await tile(512, { radius: 0.22 }));
await writeFile("public/icons/maskable-512.png", await tile(512, { scale: 0.58 })); // Android gol kaat sakta hai: logo beech mein
await writeFile("public/icons/apple-touch-icon.png", await tile(180, { scale: 0.74 })); // iOS khud kone gol karta hai

// Header / login ka logo (transparent)
await sharp(logo).resize(256, 256, { fit: "contain", background: "#0000" }).png({ compressionLevel: 9 }).toFile("public/brand/logo.png");

// favicon.ico = ek 48px PNG, ICO ke khol mein
const png = await sharp(logo).resize(48, 48, { fit: "contain", background: "#0000" }).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(48, 6);
head.writeUInt8(48, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(png.length, 14);
head.writeUInt32LE(22, 18);
await writeFile("src/app/favicon.ico", Buffer.concat([head, png]));

// Splash: JPG ka halka daana (251-254) -> poora safed, taaki screen ke safed mein jod na dikhe
const { data, info } = await sharp("scripts/brand/splash.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 3) if (Math.min(data[i], data[i + 1], data[i + 2]) >= 246) data.fill(255, i, i + 3);
const clean = await sharp(data, { raw: info }).png().toBuffer();
await sharp(clean).trim({ background: WHITE, threshold: 12 }).resize({ width: 1200 }).webp({ quality: 86 }).toFile("public/brand/splash.webp");
console.log("icons, favicon, logo, splash taiyaar");
