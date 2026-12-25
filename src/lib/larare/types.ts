/**
 * Delade typer för AI-läraren (klient och server). Meddelandena följer
 * Anthropic Messages-formatet så att historiken kan skickas tillbaka oförändrad.
 */

export type LarareMode = "lektion" | "ovning" | "planering";

/** Delprov som läraren känner till. Samma id:n som i subtests.ts. */
export const LARARE_DELPROV = ["XYZ", "KVA", "NOG", "DTK", "ORD", "LAS", "MEK", "ELF"] as const;
export type LarareDelprov = (typeof LARARE_DELPROV)[number];

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  /** `figur`: sökvägen till frågans figur. Servern byter den mot bilden (figures.ts). */
  | { type: "tool_result"; tool_use_id: string; content: string; is_error?: boolean; figur?: string }
  // Tänkeblock skickas tillbaka oförändrade; vi läser dem aldrig.
  | { type: "thinking"; thinking: string; signature: string }
  | { type: "redacted_thinking"; data: string };

export type LarareMessage = {
  role: "user" | "assistant";
  content: string | ContentBlock[];
};

export type LarareRequest = {
  mode: LarareMode;
  /** Elevens underlag (poäng, svaga delar, kunskapskarta) som text. */
  context: string;
  messages: LarareMessage[];
};

/** Händelser som /api/larare strömmar som NDJSON. */
export type LarareEvent =
  | { type: "text"; text: string }
  | { type: "done"; content: ContentBlock[]; stopReason: string | null; kvar: number }
  | { type: "error"; message: string };

// ---------------------------------------------------------------------------
// Verktygens indata (det modellen skickar).
// ---------------------------------------------------------------------------

export type StallFragaInput = {
  syfte: "gissa" | "kontroll" | "kartlaggning";
  fraga: string;
  typ: "flerval" | "fritext";
  alternativ: string[];
  ratt_index: number | null;
  forklaring: string;
};

export type OvningsfragaInput = {
  delprov: LarareDelprov;
  anledning: string;
};

export type LektionsplanInput = {
  mal: string;
  steg: string[];
  aktuellt_steg: number;
};

/** Ett pass i studieplanen. */
export type StudieplanPass = {
  /** YYYY-MM-DD */
  datum: string;
  delprov: LarareDelprov;
  typ: "lektion" | "ovning";
  titel: string;
  minuter: number;
  varfor: string;
};

export type StudieplanInput = {
  mal: string;
  provdatum: string | null;
  tillganglighet: string;
  pass: StudieplanPass[];
  /** Tiden efter de planerade passen, i grova drag. */
  senare: { period: string; fokus: string }[];
};

export type SparaKunskapInput = {
  delprov: LarareDelprov | "ALLMANT";
  pastaende: string;
  status: "sitter" | "osaker" | "missuppfattning";
  belagg: string;
};
