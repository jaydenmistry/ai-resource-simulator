// Regenerates the app icons from one drawing: a receipt on Georgia red clay.
// Usage: node scripts/make-icons.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const CLAY = "#b5462b", PAPER = "#f6f3ec", INK = "#1c1a17";

// Detailed receipt for large sizes.
function receipt() {
  let zig = "";
  for (let i = 0; i < 6; i++) zig += " l-20 24 l-20 -24";
  return `<path d="M136 92 H376 V396${zig} Z" fill="${PAPER}"/>
  <rect x="176" y="144" width="160" height="26" rx="13" fill="${INK}"/>
  <rect x="176" y="202" width="112" height="26" rx="13" fill="${INK}" opacity=".45"/>
  <rect x="176" y="260" width="136" height="26" rx="13" fill="${INK}" opacity=".45"/>
  <rect x="176" y="326" width="160" height="34" rx="17" fill="${CLAY}"/>`;
}
const rounded = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${CLAY}"/>${receipt()}</svg>`;
// Full-bleed square (the OS rounds or masks it); `scale` keeps the art inside the safe zone.
const square = (scale) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${CLAY}"/><g transform="translate(256 258) scale(${scale}) translate(-256 -258)">${receipt()}</g></svg>`;
// Tab-size variant: bigger paper and heavier bars so it reads at 16px.
function small() {
  let zig = "";
  for (let i = 0; i < 6; i++) zig += " l-24 36 l-24 -36";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${CLAY}"/>
<path d="M112 72 H400 V404${zig} Z" fill="${PAPER}"/>
<rect x="164" y="140" width="184" height="56" rx="16" fill="${INK}"/>
<rect x="164" y="232" width="128" height="48" rx="16" fill="${INK}" opacity=".45"/>
<rect x="164" y="316" width="184" height="56" rx="16" fill="${CLAY}"/></svg>`;
}

const png = (svg, size, flatten = false) => {
  let img = sharp(Buffer.from(svg), { density: 300 }).resize(size, size);
  if (flatten) img = img.flatten({ background: CLAY });
  return img.png({ compressionLevel: 9 }).toBuffer();
};

// ICO container holding PNG images.
async function ico(sizes) {
  const imgs = await Promise.all(sizes.map((s) => png(s < 48 ? small() : rounded(), s)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head[e] = s;
    head[e + 1] = s;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(imgs[i].length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += imgs[i].length;
  });
  return Buffer.concat([head, ...imgs]);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("src/app/icon.svg", small() + "\n");
writeFileSync("src/app/favicon.ico", await ico([16, 32, 48]));
writeFileSync("src/app/apple-icon.png", await png(square(0.95), 180, true));
writeFileSync("public/icons/icon-192.png", await png(rounded(), 192));
writeFileSync("public/icons/icon-512.png", await png(rounded(), 512));
writeFileSync("public/icons/icon-maskable-512.png", await png(square(0.74), 512, true));
console.log("icons written");
