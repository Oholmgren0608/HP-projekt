import { isFigurePath } from "./figures";
import type { ContentBlock, LarareMessage, LarareRequest } from "./types";

/**
 * Validering av anrop till /api/larare. Klienten styr bara elevens egna
 * meddelanden och underlag; systemprompten och verktygen sätts på servern.
 * Gränserna hindrar att nyckeln används till något annat än korta lektioner.
 */

/** Högsta antal tecken i hela samtalet. Längre lektioner får börja om. */
export const MAX_CONVERSATION_CHARS = 120_000;
/** Högsta antal tecken i elevens underlag. */
export const MAX_CONTEXT_CHARS = 8_000;
/** Högsta antal meddelanden i ett samtal. */
export const MAX_MESSAGES = 200;
/** Högsta antal tecken i ett enskilt meddelande från eleven. */
export const MAX_USER_TEXT_CHARS = 4_000;

export type ValidationResult = { ok: true; request: LarareRequest } | { ok: false; error: string };

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function blockChars(block: ContentBlock): number {
  switch (block.type) {
    case "text":
      return block.text.length;
    case "tool_use":
      return JSON.stringify(block.input).length;
    case "tool_result":
      return block.content.length;
    case "thinking":
      return block.thinking.length + block.signature.length;
    case "redacted_thinking":
      return block.data.length;
  }
}

function parseBlock(raw: unknown, role: "user" | "assistant"): ContentBlock | null {
  if (!isObject(raw) || typeof raw.type !== "string") return null;
  switch (raw.type) {
    case "text":
      return typeof raw.text === "string" ? { type: "text", text: raw.text } : null;
    case "tool_use":
      if (role !== "assistant") return null;
      return typeof raw.id === "string" && typeof raw.name === "string" && isObject(raw.input)
        ? { type: "tool_use", id: raw.id, name: raw.name, input: raw.input }
        : null;
    case "tool_result":
      if (role !== "user") return null;
      if (typeof raw.tool_use_id !== "string" || typeof raw.content !== "string") return null;
      if (raw.figur !== undefined && !isFigurePath(raw.figur)) return null;
      return {
        type: "tool_result",
        tool_use_id: raw.tool_use_id,
        content: raw.content,
        ...(raw.is_error === true ? { is_error: true } : {}),
        ...(isFigurePath(raw.figur) ? { figur: raw.figur } : {}),
      };
    case "thinking":
      if (role !== "assistant") return null;
      return typeof raw.thinking === "string" && typeof raw.signature === "string"
        ? { type: "thinking", thinking: raw.thinking, signature: raw.signature }
        : null;
    case "redacted_thinking":
      if (role !== "assistant") return null;
      return typeof raw.data === "string" ? { type: "redacted_thinking", data: raw.data } : null;
    default:
      return null;
  }
}

function parseMessage(raw: unknown): LarareMessage | null {
  if (!isObject(raw)) return null;
  const role = raw.role;
  if (role !== "user" && role !== "assistant") return null;
  if (typeof raw.content === "string") return { role, content: raw.content };
  if (!Array.isArray(raw.content) || raw.content.length === 0) return null;
  const blocks: ContentBlock[] = [];
  for (const b of raw.content) {
    const parsed = parseBlock(b, role);
    if (!parsed) return null;
    blocks.push(parsed);
  }
  return { role, content: blocks };
}

function messageChars(m: LarareMessage): number {
  return typeof m.content === "string" ? m.content.length : m.content.reduce((n, b) => n + blockChars(b), 0);
}

function userTextChars(m: LarareMessage): number {
  if (typeof m.content === "string") return m.content.length;
  return m.content.reduce((n, b) => n + (b.type === "text" ? b.text.length : 0), 0);
}

export function validateLarareRequest(body: unknown): ValidationResult {
  if (!isObject(body)) return { ok: false, error: "Ogiltigt anrop." };
  const { mode, context, messages } = body;
  if (mode !== "lektion" && mode !== "ovning" && mode !== "planering") return { ok: false, error: "Okänt läge." };
  if (typeof context !== "string" || context.length > MAX_CONTEXT_CHARS) {
    return { ok: false, error: "Underlaget är för stort." };
  }
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return { ok: false, error: "Samtalet är för långt. Börja en ny lektion." };
  }

  const parsed: LarareMessage[] = [];
  for (const raw of messages) {
    const m = parseMessage(raw);
    if (!m) return { ok: false, error: "Ogiltigt meddelande." };
    parsed.push(m);
  }
  if (parsed[0].role !== "user" || parsed[parsed.length - 1].role !== "user") {
    return { ok: false, error: "Ogiltig ordning i samtalet." };
  }
  for (let i = 1; i < parsed.length; i++) {
    if (parsed[i].role === parsed[i - 1].role) return { ok: false, error: "Ogiltig ordning i samtalet." };
  }
  const last = parsed[parsed.length - 1];
  if (userTextChars(last) > MAX_USER_TEXT_CHARS) return { ok: false, error: "Meddelandet är för långt." };
  const total = parsed.reduce((n, m) => n + messageChars(m), 0);
  if (total > MAX_CONVERSATION_CHARS) {
    return { ok: false, error: "Samtalet är för långt. Börja en ny lektion." };
  }
  return { ok: true, request: { mode, context, messages: parsed } };
}
