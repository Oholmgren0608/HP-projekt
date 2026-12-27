import { isDrawingTool, parseDrawing, type Drawing, type DrawingToolName } from "./drawings";
import { parsePlanInput } from "./plan";
import { INTERACTIVE_TOOLS, TOOL_NAMES, type ToolName } from "./tools";
import type {
  ContentBlock,
  LarareMessage,
  LektionsplanInput,
  OvningsfragaInput,
  SparaKunskapInput,
  StallFragaInput,
  StudieplanInput,
} from "./types";
import { LARARE_DELPROV } from "./types";

/**
 * Samtalslogik utan React: vilka verktygsanrop som väntar på eleven, hur
 * svaren blir tool_result och hur indata från modellen kontrolleras innan den
 * visas. Indata följer schemat tack vare `strict`, men vi litar inte blint på det.
 */

export type ToolCall =
  | { id: string; name: "stall_fraga"; input: StallFragaInput }
  | { id: string; name: "ovningsfraga"; input: OvningsfragaInput }
  | { id: string; name: "lektionsplan"; input: LektionsplanInput }
  | { id: string; name: "spara_kunskap"; input: SparaKunskapInput }
  | { id: string; name: "studieplan"; input: StudieplanInput }
  | DrawingCall;

export type DrawingCall = { id: string; name: DrawingToolName; input: Drawing };

export type InvalidToolCall = { id: string; name: string; error: string };

const isStr = (v: unknown): v is string => typeof v === "string";
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);

export function parseToolCall(block: Extract<ContentBlock, { type: "tool_use" }>): ToolCall | InvalidToolCall {
  const { id, name, input: i } = block;
  if (!(TOOL_NAMES as readonly string[]).includes(name)) return { id, name, error: "Okänt verktyg." };
  if (isDrawingTool(name)) {
    const drawing = parseDrawing(name, i);
    return "error" in drawing ? { id, name, error: drawing.error } : { id, name, input: drawing };
  }
  switch (name as Exclude<ToolName, DrawingToolName>) {
    case "stall_fraga": {
      const ok =
        (i.syfte === "gissa" || i.syfte === "kontroll" || i.syfte === "kartlaggning") &&
        isStr(i.fraga) &&
        (i.typ === "flerval" || i.typ === "fritext") &&
        isStrArr(i.alternativ) &&
        (i.ratt_index === null || Number.isInteger(i.ratt_index)) &&
        isStr(i.forklaring);
      if (!ok) return { id, name, error: "Ogiltig fråga." };
      const input = i as unknown as StallFragaInput;
      if (input.typ === "flerval") {
        if (input.alternativ.length < 2 || input.alternativ.length > 6) return { id, name, error: "Flerval behöver 2–6 alternativ." };
        if (input.ratt_index !== null && (input.ratt_index < 0 || input.ratt_index >= input.alternativ.length)) {
          return { id, name, error: "ratt_index pekar utanför alternativen." };
        }
      }
      return { id, name: "stall_fraga", input };
    }
    case "ovningsfraga":
      if (!(LARARE_DELPROV as readonly unknown[]).includes(i.delprov) || !isStr(i.anledning)) {
        return { id, name, error: "Okänt delprov." };
      }
      return { id, name: "ovningsfraga", input: i as unknown as OvningsfragaInput };
    case "lektionsplan":
      if (!isStr(i.mal) || !isStrArr(i.steg) || !Number.isInteger(i.aktuellt_steg)) {
        return { id, name, error: "Ogiltig plan." };
      }
      return { id, name: "lektionsplan", input: i as unknown as LektionsplanInput };
    case "studieplan": {
      const input = parsePlanInput(i);
      return "error" in input ? { id, name, error: input.error } : { id, name: "studieplan", input };
    }
    case "spara_kunskap":
      if (
        !((LARARE_DELPROV as readonly unknown[]).includes(i.delprov) || i.delprov === "ALLMANT") ||
        !isStr(i.pastaende) ||
        !(i.status === "sitter" || i.status === "osaker" || i.status === "missuppfattning") ||
        !isStr(i.belagg)
      ) {
        return { id, name, error: "Ogiltig kunskapsrad." };
      }
      return { id, name: "spara_kunskap", input: i as unknown as SparaKunskapInput };
  }
}

export function isInvalid(call: ToolCall | InvalidToolCall): call is InvalidToolCall {
  return "error" in call;
}

export function isDrawing(call: ToolCall): call is DrawingCall {
  return isDrawingTool(call.name);
}

export function isInteractive(call: ToolCall): boolean {
  return (INTERACTIVE_TOOLS as readonly string[]).includes(call.name);
}

/** Verktygsanropen i ett svar från läraren, i ordning. */
export function toolCallsOf(content: ContentBlock[]): (ToolCall | InvalidToolCall)[] {
  return content
    .filter((b): b is Extract<ContentBlock, { type: "tool_use" }> => b.type === "tool_use")
    .map(parseToolCall);
}

/** Svaren eleven gett på läraren senaste anrop (id → tool_result-text). */
export type PendingResults = Record<string, { content: string; isError?: boolean; figur?: string }>;

/** Alla verktygsanrop i senaste svaret har ett resultat. */
export function allAnswered(calls: { id: string }[], results: PendingResults): boolean {
  return calls.every((c) => results[c.id] !== undefined);
}

/** Bygger användarmeddelandet med alla tool_result i samma meddelande, som API:et kräver. */
export function toolResultMessage(calls: { id: string }[], results: PendingResults): LarareMessage {
  return {
    role: "user",
    content: calls.map((c) => ({
      type: "tool_result" as const,
      tool_use_id: c.id,
      content: results[c.id]?.content ?? "Inget svar.",
      ...(results[c.id]?.isError ? { is_error: true } : {}),
      ...(results[c.id]?.figur ? { figur: results[c.id].figur } : {}),
    })),
  };
}

/**
 * Elevens fria text. Väntar det senaste svaret på resultat (läraren har t.ex.
 * visat flera bilder i rad utan fråga) skickas de i samma meddelande, annars
 * nekar API:et samtalet.
 */
export function textMessage(text: string, calls: { id: string }[], results: PendingResults): LarareMessage {
  if (calls.length === 0) return { role: "user", content: text };
  return { role: "user", content: [...(toolResultMessage(calls, results).content as ContentBlock[]), { type: "text", text }] };
}

/** Texten i ett meddelande (för titlar och visning). */
export function textOf(message: LarareMessage): string {
  if (typeof message.content === "string") return message.content;
  return message.content
    .filter((b): b is Extract<ContentBlock, { type: "text" }> => b.type === "text")
    .map((b) => b.text)
    .join("\n\n");
}

/**
 * Ett svar på en fråga där eleven först bad om hjälp. Verktygsanropet är då redan
 * besvarat (med hjälpfrågan), så svaret skickas som text och visas på kortet i
 * stället för som en bubbla i samtalet.
 */
const CARD_ANSWER = /^\[Svar på fråga ([^\]\s]+)\]/;

export function cardAnswerText(callId: string, answer: string): string {
  return `[Svar på fråga ${callId}]\n${answer}`;
}

/** Id:t på frågan som meddelandet svarar på, eller null för elevens egna ord. */
export function cardAnswerId(message: LarareMessage): string | null {
  return message.role === "user" ? (CARD_ANSWER.exec(textOf(message))?.[1] ?? null) : null;
}

/** Resultatet när eleven ber om hjälp i stället för att svara. `underlag` är bankens facit. */
export function helpText(question: string, underlag?: string): string {
  return [
    underlag,
    question ? `Eleven har inte svarat än utan frågar: ${question}` : "Eleven har inte svarat än utan vill ha hjälp att komma igång.",
    "Ge en liten ledtråd i högst tre meningar och avslöja inte svaret. Frågan ligger kvar på skärmen och eleven svarar på den efteråt, så ställ ingen ny fråga och anropa inget verktyg som väntar på svar.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Sista lektionsplanen i samtalet, om läraren har visat någon. */
export function latestPlan(messages: LarareMessage[]): LektionsplanInput | null {
  for (let m = messages.length - 1; m >= 0; m--) {
    const msg = messages[m];
    if (msg.role !== "assistant" || typeof msg.content === "string") continue;
    for (let b = msg.content.length - 1; b >= 0; b--) {
      const block = msg.content[b];
      if (block.type !== "tool_use") continue;
      const call = parseToolCall(block);
      if (!isInvalid(call) && call.name === "lektionsplan") return call.input;
    }
  }
  return null;
}

/** Elevens svar på en egen fråga, som text till läraren. */
export function answerText(input: StallFragaInput, answer: { text: string; index: number | null; sakerhet: number | null; tanke?: string }): string {
  const parts: string[] = [];
  if (answer.sakerhet === null) {
    parts.push("Eleven valde \"vet inte\".");
  } else {
    parts.push(`Elevens svar: ${answer.text}`);
    parts.push(`Säkerhet: ${answer.sakerhet}/100`);
    if (input.typ === "flerval" && input.ratt_index !== null && answer.index !== null) {
      parts.push(answer.index === input.ratt_index ? "Svaret var rätt." : `Svaret var fel. Rätt svar: ${input.alternativ[input.ratt_index]}`);
    }
  }
  if (answer.tanke) parts.push(`Så tänkte eleven: ${answer.tanke}`);
  return parts.join("\n");
}
