// Builds every app icon from the two master drawings in assets/app-icon.
// Usage: npm run icons   (only needed after changing a master SVG; the PNGs are committed)
//   icon.svg           main logo, edge to edge
//   icon-maskable.svg  same logo, smaller, so Android can crop it to a circle or squircle
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp"; // installed with Next.js

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => fs.readFileSync(path.join(root, "assets/app-icon", f));
const out = (f) => path.join(root, "public", f);
fs.mkdirSync(out("icons"), { recursive: true });

/** iOS rounds the corners itself and shows transparency as black, so its icons are square and opaque. */
async function png(svg, size, rounded) {
  const art = await sharp(src(svg), { density: 288 }).resize(size, size).png().toBuffer();
  if (!rounded) return sharp(art).flatten({ background: "#7c3aed" }).png({ compressionLevel: 9 }).toBuffer();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.22}"/></svg>`);
  return sharp(art).composite([{ input: mask, blend: "dest-in" }]).png({ compressionLevel: 9 }).toBuffer();
}

/** An .ico file is a small directory followed by PNG images. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((x) => x.data)]);
}

const files = [
  ["apple-touch-icon.png", "icon.svg", 180, false], // iPhone, and the path iOS tries by default
  ["icons/apple-touch-icon-167.png", "icon.svg", 167, false], // iPad Pro
  ["icons/apple-touch-icon-152.png", "icon.svg", 152, false], // iPad
  ["icons/icon-192.png", "icon.svg", 192, true],
  ["icons/icon-512.png", "icon.svg", 512, true],
  ["icons/icon-maskable-192.png", "icon-maskable.svg", 192, false],
  ["icons/icon-maskable-512.png", "icon-maskable.svg", 512, false],
  ["icons/favicon-32.png", "icon.svg", 32, true],
];
for (const [file, svg, size, rounded] of files) {
  fs.writeFileSync(out(file), await png(svg, size, rounded));
  console.log(`public/${file}  ${size}x${size}`);
}
fs.writeFileSync(out("favicon.ico"), ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png("icon.svg", size, true) })))));
console.log("public/favicon.ico  16, 32, 48");
