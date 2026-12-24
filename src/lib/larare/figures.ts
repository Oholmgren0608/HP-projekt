import type { ContentBlock, LarareMessage } from "./types";

/**
 * Figurer i övningsfrågor. Klienten anger bara vilken figur det gäller (dess
 * sökväg i appen); servern hämtar bilden själv. Då kan ingen skicka egna bilder
 * till modellen med vår nyckel.
 */

/** Bara UHR-figurerna i public/uhr/, utan möjlighet att peka någon annanstans. */
const FIGURE_PATH = /^\/uhr\/hp-\d{4}-\d{2}-\d{2}\/[a-z0-9-]{1,80}\.webp$/;

export function isFigurePath(value: unknown): value is string {
  return typeof value === "string" && FIGURE_PATH.test(value);
}

/**
 * Högst så många figurer följer med i ett anrop, de senaste först. Håller nere
 * kostnaden och ligger under API:ets gräns för bilder över 2 000 px (20 st).
 */
export const MAX_FIGURES = 10;

type ImageBlock = { type: "image"; source: { type: "base64"; media_type: "image/webp"; data: string } };
type ToolResultWithFigure = {
  type: "tool_result";
  tool_use_id: string;
  content: string | ({ type: "text"; text: string } | ImageBlock)[];
  is_error?: boolean;
};
export type MessageWithFigures = {
  role: LarareMessage["role"];
  content: string | (Exclude<ContentBlock, { type: "tool_result" }> | ToolResultWithFigure)[];
};

const MISSING = "(Frågan har en figur som eleven ser, men du kan inte se den just nu. Säg det om den behövs.)";

/** Byter varje figursökväg mot själva bilden. `load` ger bilden som base64, eller null om den saknas. */
export async function attachFigures(
  messages: readonly LarareMessage[],
  load: (path: string) => Promise<string | null>,
): Promise<MessageWithFigures[]> {
  const loaded = new Map<string, Promise<string | null>>();
  let left = MAX_FIGURES;
  const out: MessageWithFigures[] = [];
  for (const message of [...messages].reverse()) {
    if (typeof message.content === "string") {
      out.push({ role: message.role, content: message.content });
      continue;
    }
    const blocks: Exclude<MessageWithFigures["content"], string> = [];
    for (const block of [...message.content].reverse()) {
      if (block.type !== "tool_result" || !block.figur) {
        blocks.push(block);
        continue;
      }
      const { figur, ...result } = block;
      let data: string | null = null;
      if (left > 0 && isFigurePath(figur)) {
        left--;
        if (!loaded.has(figur)) loaded.set(figur, load(figur).catch(() => null));
        data = (await loaded.get(figur)) ?? null;
      }
      blocks.push(
        data
          ? {
              ...result,
              content: [
                { type: "text", text: result.content },
                { type: "image", source: { type: "base64", media_type: "image/webp", data } },
              ],
            }
          : { ...result, content: `${result.content}\n${MISSING}` },
      );
    }
    out.push({ role: message.role, content: blocks.reverse() });
  }
  return out.reverse();
}
