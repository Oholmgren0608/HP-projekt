/**
 * Verktygen för Sherpans bildförklaringar. Utan `strict`: scheman med många
 * listor blir tunga att låsa, och drawings.ts kontrollerar ändå allt.
 */
const text = (description: string) => ({ type: "string", description });
const number = (description?: string) => ({ type: "number", ...(description ? { description } : {}) });
const flag = (description: string) => ({ type: "boolean", description });
const listOf = (properties: Record<string, unknown>, required: string[], description?: string) => ({
  type: "array",
  ...(description ? { description } : {}),
  items: { type: "object", additionalProperties: false, required, properties },
});

function tool(name: string, description: string, properties: Record<string, unknown>, required: string[]) {
  return {
    name,
    description,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["titel", "beskrivning", ...required],
      properties: {
        titel: text("Kort bildtext som eleven ser."),
        beskrivning: text("Vad bilden visar, i en eller två meningar, för elever som använder skärmläsare."),
        ...properties,
      },
    },
  };
}

export const DRAWING_TOOLS = [
  tool(
    "rita_figur",
    "Rita en geometrisk figur (trianglar, fyrhörningar, cirklar, vinklar, höjder). Ge punkternas koordinater så att figuren är skalenlig: utskrivna längder och vinklar måste stämma med koordinaterna, annars nekas bilden.",
    {
      punkter: listOf(
        { namn: text('T.ex. "A".'), x: number(), y: number("Större y är högre upp."), visa_namn: flag("false för hjälppunkter utan namn i bilden.") },
        ["namn", "x", "y"],
      ),
      strackor: listOf(
        {
          fran: text("Punktens namn."),
          till: text("Punktens namn."),
          etikett: text('Längd eller namn, t.ex. "5 cm", "x" eller "". '),
          streckad: flag("Hjälplinjer, t.ex. en höjd."),
          markerad: flag("Framhäv det som förklaringen handlar om."),
        },
        ["fran", "till"],
      ),
      ytor: listOf({ horn: { type: "array", items: { type: "string" }, description: "Punkternas namn i ordning runt ytan." }, etikett: text("T.ex. area.") }, ["horn"], "Färgade ytor."),
      cirklar: listOf({ mitt: text("Punktens namn."), radie: number() }, ["mitt", "radie"]),
      vinklar: listOf(
        {
          horn: text("Punkten där vinkeln sitter."),
          ben1: text("En punkt på ena benet."),
          ben2: text("En punkt på andra benet."),
          etikett: text('T.ex. "60°" eller "v".'),
          ratvinklig: flag("Ritar det räta vinkelmärket."),
        },
        ["horn", "ben1", "ben2"],
      ),
    },
    ["punkter"],
  ),
  tool(
    "rita_graf",
    "Rita ett koordinatsystem med funktioner, punkter och sträckor. Appen räknar ut kurvorna från uttrycken.",
    {
      x_min: number(),
      x_max: number(),
      y_min: number(),
      y_max: number(),
      funktioner: listOf(
        { uttryck: text('Uttryck i x, t.ex. "2*x + 1", "x^2 - 3", "sqrt(x)", "abs(x)", "1/x".'), etikett: text('T.ex. "y = 2x + 1".') },
        ["uttryck", "etikett"],
      ),
      punkter: listOf(
        {
          x: number(),
          y: { type: ["number", "null"], description: "null om punkten ligger på en funktion: då räknar appen ut y." },
          pa_funktion: { type: ["integer", "null"], description: "Index (från 0) för funktionen punkten ligger på, annars null." },
          etikett: text('T.ex. "(2; 5)".'),
        },
        ["x", "y", "etikett"],
      ),
      strackor: listOf({ x1: number(), y1: number(), x2: number(), y2: number(), etikett: text('T.ex. "Δy = 4".') }, ["x1", "y1", "x2", "y2"], "Streckade hjälplinjer, t.ex. för lutning."),
    },
    ["x_min", "x_max", "y_min", "y_max"],
  ),
  tool(
    "rita_tallinje",
    "Rita en tallinje med punkter och intervall, t.ex. för olikheter, absolutbelopp och jämförelser av tal.",
    {
      min: number(),
      max: number(),
      steg: number("Avståndet mellan strecken, högst 24 streck."),
      punkter: listOf({ varde: number(), etikett: text('T.ex. "x = 3".'), ifylld: flag("false för en tom ring.") }, ["varde", "etikett"]),
      intervall: listOf(
        {
          fran: { type: ["number", "null"], description: "null om intervallet fortsätter åt vänster." },
          till: { type: ["number", "null"], description: "null om intervallet fortsätter åt höger." },
          fran_med: flag("true om gränsen ingår (≥)."),
          till_med: flag("true om gränsen ingår (≤)."),
          etikett: text('T.ex. "x > 2".'),
        },
        ["fran", "till", "fran_med", "till_med", "etikett"],
      ),
    },
    ["min", "max", "steg"],
  ),
  tool(
    "rita_delar",
    "Rita rutor i rader för bråk, procent och förhållanden. Varje dels bredd följer dess värde. 3/4 är fyra delar med värdet 1 där tre är markerade.",
    {
      rader: listOf(
        {
          etikett: text("Radens namn."),
          delar: listOf({ varde: number(), etikett: text('Kort text i rutan, eller "".'), markerad: flag("Färgad ruta.") }, ["varde", "etikett", "markerad"]),
        },
        ["etikett", "delar"],
      ),
      gemensam_skala: flag("true när radernas längder ska jämföras (t.ex. 80 kr mot 100 kr), false när varje rad är en hel."),
    },
    ["rader", "gemensam_skala"],
  ),
  tool(
    "rita_diagram",
    "Rita en tabell eller ett stapel-, linje- eller cirkeldiagram.",
    {
      diagramtyp: { type: "string", enum: ["tabell", "stapel", "linje", "cirkel"] },
      kategorirubrik: text("Rubriken över tabellens första kolumn."),
      kategorier: { type: "array", items: { type: "string" }, description: "Rader i tabellen, eller staplar, punkter eller cirkeldelar." },
      serier: listOf(
        {
          namn: text("Seriens eller kolumnens namn."),
          varden: { type: "array", items: { type: ["number", "string"] }, description: "Ett värde per kategori. Text går bara i tabeller." },
        },
        ["namn", "varden"],
        "Högst 4 (6 i tabeller). Cirkeldiagram har en serie och högst 4 delar.",
      ),
      enhet: text('T.ex. "Procent".'),
    },
    ["diagramtyp", "kategorier", "serier", "enhet"],
  ),
];
