/**
 * Skriver loggans filer från teckningen i appen (`GoatBust`): SVG och PNG i docs/logga/
 * och ikonerna i src/app/. Kör `npm run logga` när geten eller färgerna har ändrats.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { GoatBust } from "@/components/fjall/goat";
import { LOGO_PLACE } from "@/components/logo-mark";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const at = (path: string) => join(root, path);

/** I webbläsarfliken är geten större och ljusare, annars smälter pälsen och hornet ihop vid 16 px. */
const SMALL_PLACE = "translate(3 12.5) scale(0.385)";
const SMALL_COLORS = {
  "--goat-coat": "#f7ead0",
  "--goat-coat-shade": "#e3cda4",
  "--goat-horn": "#ffffff",
  "--goat-horn-shade": "#c9b796",
};

type Mode = "light" | "dark";

/** Färgvariablerna i ett läge, från fjall.css. Mörkt läge ärver det som inte skrivs om. */
function theme(mode: Mode): Record<string, string> {
  const css = readFileSync(at("src/app/fjall.css"), "utf8");
  const block = (selector: string) => {
    const start = css.indexOf(`\n${selector} {`);
    return [...css.slice(start, css.indexOf("\n}", start)).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]);
  };
  return Object.fromEntries([...block(".fjall"), ...(mode === "dark" ? block(".dark .fjall") : [])]);
}

function mark(mode: Mode, place: string, radius: number, overrides: Record<string, string> = {}): string {
  const colors = { ...theme(mode), ...overrides };
  const goat = renderToStaticMarkup(createElement(GoatBust)).replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
    if (!colors[name]) throw new Error(`${name} saknas i fjall.css`);
    return colors[name];
  });
  return `  <defs><clipPath id="hp-topp-ruta"><rect width="64" height="64"${radius ? ` rx="${radius}"` : ""}/></clipPath></defs>
  <g clip-path="url(#hp-topp-ruta)">
    <rect width="64" height="64" fill="${colors["--brand"]}"/>
    <g transform="${place}">${goat}</g>
  </g>`;
}

const svg = (width: number, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 64">\n  <title>HP Topp</title>\n${content}\n</svg>\n`;

/** Alla SVG-filer. Ordbildens text är konturer och tas från filen som redan finns. */
export function logoFiles(): Record<string, string> {
  const word = (path: string) => /\n {2}<path d="[^"]+" fill="[^"]+"\/>/.exec(readFileSync(at(path), "utf8"))?.[0] ?? "";
  const small = svg(64, mark("light", SMALL_PLACE, 14, SMALL_COLORS));
  const logo = "docs/logga/hp-topp-logga";
  return {
    "docs/logga/hp-topp-symbol.svg": svg(64, mark("light", LOGO_PLACE, 14)),
    "docs/logga/hp-topp-symbol-mork.svg": svg(64, mark("dark", LOGO_PLACE, 14)),
    "docs/logga/hp-topp-symbol-liten.svg": small,
    "src/app/icon.svg": small,
    "docs/logga/hp-topp-app-ikon.svg": svg(64, mark("light", LOGO_PLACE, 0)),
    [`${logo}.svg`]: svg(231, mark("light", LOGO_PLACE, 14) + word(`${logo}.svg`)),
    [`${logo}-mork.svg`]: svg(231, mark("dark", LOGO_PLACE, 14) + word(`${logo}-mork.svg`)),
  };
}

const png = (source: string, size: number) => sharp(Buffer.from(source), { density: (72 * size) / 64 }).resize(size, size).png().toBuffer();

/** En ICO med PNG-bilder: 6 byte huvud, 16 byte per bild och sedan bilderna. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(data.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((image) => image.data)]);
}

async function main() {
  const files = logoFiles();
  for (const [path, content] of Object.entries(files)) writeFileSync(at(path), content);
  const square = files["docs/logga/hp-topp-app-ikon.svg"];
  writeFileSync(at("docs/logga/hp-topp-app-ikon-1024.png"), await png(square, 1024));
  writeFileSync(at("src/app/apple-icon.png"), await png(square, 180));
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map(async (size) => ({ size, data: await png(files["src/app/icon.svg"], size) })));
  writeFileSync(at("src/app/favicon.ico"), ico(images));
  console.log(`Skrev ${Object.keys(files).length + 3} filer.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
