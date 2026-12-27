/** Renders favicons, app icons and iOS splash screens from one drawing. Run: bun run assets */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { splashScreens } from '../src/splash';

const GREEN = '#14452b';

const defs = `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2f9457"/><stop offset="1" stop-color="${GREEN}"/></linearGradient>
  <radialGradient id="egg" cx=".36" cy=".28" r=".85"><stop stop-color="#ffd9a0"/><stop offset=".45" stop-color="#ff9a34"/><stop offset="1" stop-color="#e2620a"/></radialGradient>
</defs>`;

/** An egg carrying a five-stroke tally, drawn in a 512 box. */
const egg = `<path d="M256 76c78 0 140 116 140 208 0 86-60 146-140 146s-140-60-140-146C116 192 178 76 256 76Z" fill="url(#egg)"/>
<g stroke="#4a1f00" stroke-width="22" stroke-linecap="round" fill="none"><path d="M196 226v112M236 226v112M276 226v112M316 226v112M166 316l180-68"/></g>`;

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${body}</svg>`;
const rounded = svg(`<rect width="512" height="512" rx="116" fill="url(#bg)"/>${egg}`);
const square = svg(`<rect width="512" height="512" fill="url(#bg)"/>${egg}`);
// Android may crop a maskable icon to its inner 80 %.
const maskable = svg(
  `<rect width="512" height="512" fill="url(#bg)"/><g transform="translate(256 256) scale(.8) translate(-256 -253)">${egg}</g>`,
);

const png = (source: string, size: number) =>
  sharp(Buffer.from(source), { density: 288 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** ICO is a small directory followed by PNG images. */
async function ico(source: string, sizes: number[]): Promise<Buffer> {
  const images = await Promise.all(sizes.map((size) => png(source, size)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(sizes[i]!, at);
    header.writeUInt8(sizes[i]!, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(image.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

await Promise.all(['public/icons', 'public/splash'].map((dir) => mkdir(dir, { recursive: true })));
await Promise.all([
  Bun.write('public/favicon.svg', rounded),
  Bun.write('public/favicon.ico', await ico(rounded, [16, 32, 48])),
  Bun.write('public/icons/icon-192.png', await png(rounded, 192)),
  Bun.write('public/icons/icon-512.png', await png(rounded, 512)),
  Bun.write('public/icons/maskable-512.png', await png(maskable, 512)),
  Bun.write('public/icons/apple-touch-icon.png', await png(square, 180)),
]);

await Promise.all(
  splashScreens.map(async ({ file, pixelWidth, pixelHeight }) => {
    const size = Math.round(Math.min(pixelWidth, pixelHeight) * 0.42);
    await sharp({ create: { width: pixelWidth, height: pixelHeight, channels: 3, background: GREEN } })
      .composite([{ input: await png(svg(egg), size) }])
      .png({ palette: true, quality: 90, compressionLevel: 9 })
      .toFile(`public/${file}`);
  }),
);
console.log(`Generated 6 icons and ${splashScreens.length} splash screens.`);
