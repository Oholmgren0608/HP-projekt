import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isFigurePath } from "./figures";

/**
 * Läser en figur ur public/ som base64, för next dev och next start. På
 * Cloudflare Workers byter vite.config.ts till load-figure.workers.ts.
 */
export async function loadFigure(figurePath: string): Promise<string | null> {
  if (!isFigurePath(figurePath)) return null;
  try {
    const file = path.join(/* turbopackIgnore: true */ process.cwd(), "public", figurePath);
    return (await readFile(file)).toString("base64");
  } catch {
    return null;
  }
}
