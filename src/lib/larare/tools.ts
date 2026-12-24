import { DRAWING_TOOLS } from "./drawing-tools";
import { DRAWING_TOOL_NAMES } from "./drawings";
import { LARARE_DELPROV } from "./types";

/**
 * Lärarens verktyg. Alla körs i webbläsaren: servern skickar bara anropet
 * vidare, klienten visar ett kort eller sparar något lokalt och skickar
 * resultatet i nästa anrop. Bildverktygen ligger i drawing-tools.ts. `strict` gör att indata alltid följer schemat.
 */

export const TOOL_NAMES = ["stall_fraga", "ovningsfraga", "lektionsplan", "spara_kunskap", ...DRAWING_TOOL_NAMES] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

/** Verktyg där läraren väntar på elevens svar innan samtalet går vidare. */
export const INTERACTIVE_TOOLS: readonly ToolName[] = ["stall_fraga", "ovningsfraga"];

export const LARARE_TOOLS = [
  {
    name: "stall_fraga",
    description:
      "Ställ en egen fråga till eleven och vänta på svaret. Svaret kommer tillbaka med elevens säkerhet (0–100) eller \"vet inte\", och för flerval om svaret var rätt.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["syfte", "fraga", "typ", "alternativ", "ratt_index", "forklaring"],
      properties: {
        syfte: {
          type: "string",
          enum: ["gissa", "kontroll", "kartlaggning"],
          description: "gissa: före ett nytt steg. kontroll: efter ett steg. kartlaggning: i lektionens början.",
        },
        fraga: { type: "string", description: "Frågan, kort och tydlig." },
        typ: { type: "string", enum: ["flerval", "fritext"] },
        alternativ: {
          type: "array",
          items: { type: "string" },
          description: "2–5 alternativ vid flerval, tom lista vid fritext.",
        },
        ratt_index: {
          type: ["integer", "null"],
          description: "Index (från 0) för rätt alternativ vid flerval, annars null.",
        },
        forklaring: { type: "string", description: "Kort förklaring som visas efter att eleven svarat." },
      },
    },
  },
  {
    name: "ovningsfraga",
    description:
      "Hämta en riktig övningsfråga ur appens frågebank för ett delprov och visa den för eleven. Resultatet innehåller frågan, alternativen, elevens svar, om det var rätt och bankens förklaring.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["delprov", "anledning"],
      properties: {
        delprov: { type: "string", enum: [...LARARE_DELPROV] },
        anledning: { type: "string", description: "En mening till eleven om varför just den här uppgiften." },
      },
    },
  },
  {
    name: "lektionsplan",
    description: "Visa eller uppdatera lektionens mål och steg. aktuellt_steg är index (från 0) för steget ni arbetar med; lika med antalet steg när allt är klart.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["mal", "steg", "aktuellt_steg"],
      properties: {
        mal: { type: "string" },
        steg: { type: "array", items: { type: "string" }, description: "2–7 korta steg." },
        aktuellt_steg: { type: "integer" },
      },
    },
  },
  {
    name: "spara_kunskap",
    description:
      "Spara något eleven har visat om sin förståelse i elevens kunskapskarta, som läraren ser i kommande lektioner.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["delprov", "pastaende", "status", "belagg"],
      properties: {
        delprov: { type: "string", enum: [...LARARE_DELPROV, "ALLMANT"] },
        pastaende: {
          type: "string",
          description: "En sann, fristående mening om ämnet, t.ex. \"I KVA räcker det ofta att jämföra uttrycken utan att räkna ut dem.\"",
        },
        status: { type: "string", enum: ["sitter", "osaker", "missuppfattning"] },
        belagg: { type: "string", description: "Kort: vad eleven gjorde som visar detta." },
      },
    },
  },
  ...DRAWING_TOOLS,
] as const;
