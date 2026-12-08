// Generates the PWA icons (PNG) from the original SVG mark in src/app/icon.svg.
// Run with `node scripts/generate-icons.mjs` after changing the logo.
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const path = (relative, base) => fileURLToPath(new URL(relative, base));

const svg = await readFile(new URL("../src/app/icon.svg", import.meta.url));
const out = new URL("../public/icons/", import.meta.url);
await mkdir(out, { recursive: true });

for (const size of [192, 512]) {
  await sharp(svg, { density: 512 })
    .resize(size, size)
    .png()
    .toFile(path(`icon-${size}.png`, out));
}

// Maskable: the mark shrunk to the 80 % safe zone, on a full background.
const inner = await sharp(svg, { density: 512 })
  .resize(400, 400)
  .png()
  .toBuffer();
await sharp({
  create: { width: 512, height: 512, channels: 4, background: "#08070f" },
})
  .composite([{ input: inner, gravity: "center" }])
  .png()
  .toFile(path("icon-maskable-512.png", out));

// Apple touch icon, picked up by Next from src/app.
await sharp(svg, { density: 512 })
  .resize(180, 180)
  .flatten({ background: "#08070f" })
  .png()
  .toFile(path("../src/app/apple-icon.png", import.meta.url));

console.log("Icons written to public/icons and src/app/apple-icon.png");
