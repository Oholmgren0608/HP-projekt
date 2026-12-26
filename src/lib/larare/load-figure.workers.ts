import "server-only";
import { env } from "cloudflare:workers";
import { isFigurePath } from "./figures";

/**
 * Cloudflare Workers-varianten av load-figure.ts. Workern har inget filsystem,
 * så figuren hämtas ur de statiska filerna (bindningen ASSETS i
 * cloudflare.config.ts). Värdnamnet används inte, bara sökvägen.
 */
export async function loadFigure(figurePath: string): Promise<string | null> {
  if (!isFigurePath(figurePath)) return null;
  try {
    const response = await env.ASSETS.fetch(new Request(`https://assets.local${figurePath}`));
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp")) return null;
    return Buffer.from(await response.arrayBuffer()).toString("base64");
  } catch {
    return null;
  }
}
