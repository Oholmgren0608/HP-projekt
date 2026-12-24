import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { attachFigures } from "./figures";
import { loadFigure } from "@/lib/larare/load-figure";
import { systemPrompt } from "./prompts";
import { LARARE_TOOLS } from "./tools";
import type { ContentBlock, LarareEvent, LarareRequest } from "./types";

/**
 * Anropar Claude Haiku 5.5 för AI-läraren (Oscars val 2026-12-19: billigast
 * och räcker för lärarsamtal) och strömmar svaret som LarareEvent.
 * Nyckeln (ANTHROPIC_API_KEY) finns bara på servern.
 */
export const LARARE_MODEL = "claude-haiku-5-5";

export function isLarareConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function* streamLarare(request: LarareRequest, kvar: number): AsyncGenerator<LarareEvent> {
  const client = new Anthropic({ timeout: 120_000, maxRetries: 2 });
  try {
    const messages = await attachFigures(request.messages, loadFigure);
    const stream = client.messages.stream({
      model: LARARE_MODEL,
      max_tokens: 8000,
      output_config: { effort: "medium" },
      // Cachar systemprompt, verktyg och historiken fram till sista meddelandet.
      cache_control: { type: "ephemeral" },
      system: [
        { type: "text", text: systemPrompt(request.mode) },
        {
          type: "text",
          text: `# Elevens underlag\nDetta är vad appen vet om eleven när lektionen började. Använd det för att välja nivå, men lita mer på hur eleven svarar i dag.\n\n${request.context || "Inget underlag ännu."}`,
        },
      ],
      tools: LARARE_TOOLS as unknown as Anthropic.Tool[],
      messages: messages as unknown as Anthropic.MessageParam[],
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield { type: "text", text: event.delta.text };
      }
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      yield { type: "error", message: "Sherpan kunde inte svara på det. Försök formulera dig på ett annat sätt." };
      return;
    }
    yield {
      type: "done",
      content: final.content as unknown as ContentBlock[],
      stopReason: final.stop_reason,
      kvar,
    };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      yield { type: "error", message: "Sherpan har många elever just nu. Vänta en stund och försök igen." };
    } else if (e instanceof Anthropic.APIError) {
      console.error("[larare] API-fel", e.status, e.message);
      yield { type: "error", message: "Sherpan svarar inte just nu. Försök igen om en stund." };
    } else {
      console.error("[larare] oväntat fel", e);
      yield { type: "error", message: "Något gick fel. Försök igen." };
    }
  }
}
