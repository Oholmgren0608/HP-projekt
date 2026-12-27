import type { ChoiceQuestion } from "@/lib/practice-types";
import { hashSeed } from "@/lib/random";

/**
 * Förklaringar som är indelade i delar. Texten är ordagrant densamma som i `explain`; markeringar som
 * ⟦t⟧ och ⟦f:B,D⟧ säger bara vad varje del är (scripts/forklaringar/README.md).
 */
export type PartRole = "text" | "calc" | "example" | "conclusion" | "wrong";
export type ExplanationPart = { role: PartRole; text: string; /** Alternativen en "wrong"-del handlar om. */ options: number[] };
export type SplitExplanation = { fp: string; text: string };

type ExplainedQuestion = Pick<ChoiceQuestion, "prompt" | "passage" | "options" | "correctIndex" | "explain">;

const ROLES: Record<string, PartRole> = { t: "text", m: "calc", e: "example", s: "conclusion", f: "wrong" };
const MARKER = /⟦([tmesf])(?::([A-E](?:,[A-E])*))?⟧/g;

export const stripMarkers = (marked: string): string => marked.replace(MARKER, "");

/** Ändras frågan, underlaget, alternativen eller rätt svar gäller indelningen inte längre. */
export function questionFingerprint(q: ExplainedQuestion): string {
  return hashSeed(JSON.stringify([q.prompt, q.passage ?? "", q.options, q.correctIndex, q.explain])).toString(36);
}

/** Vad som är fel med en indelning, eller null när den går att använda. */
export function splitProblem(q: ExplainedQuestion, marked: string): string | null {
  if (stripMarkers(marked) !== q.explain) return "texten är inte densamma";
  const markers = [...marked.matchAll(MARKER)];
  if (markers[0]?.index !== 0) return "texten börjar inte med en markering";
  for (const [i, m] of markers.entries()) {
    const end = markers[i + 1]?.index ?? marked.length;
    if (!marked.slice(m.index + m[0].length, end).trim()) return "en del är tom";
    if (m[2] && m[1] !== "f") return "bara fel alternativ får bokstäver";
    for (const letter of m[2]?.split(",") ?? []) {
      const index = letter.charCodeAt(0) - 65;
      if (index >= q.options.length) return `alternativ ${letter} finns inte`;
      if (index === q.correctIndex) return `alternativ ${letter} är det rätta svaret`;
    }
  }
  if (markers.every((m) => m[1] === "f")) return "lösningen saknas";
  return null;
}

/** Förklaringens delar. Stämmer indelningen inte med frågan visas hela texten, med en del per rad. */
export function explanationParts(q: ExplainedQuestion, split: SplitExplanation | undefined): ExplanationPart[] {
  if (!split || split.fp !== questionFingerprint(q) || splitProblem(q, split.text) !== null) {
    return q.explain.split(/\n+/).filter((line) => line.trim()).map((text) => ({ role: "text", text: text.trim(), options: [] }));
  }
  const markers = [...split.text.matchAll(MARKER)];
  return markers.map((m, i) => ({
    role: ROLES[m[1]],
    text: split.text.slice(m.index + m[0].length, markers[i + 1]?.index ?? split.text.length).trim(),
    options: (m[2]?.split(",") ?? []).map((letter) => letter.charCodeAt(0) - 65),
  }));
}

export type GroupedExplanation = {
  solution: ExplanationPart[];
  /** Om det fel alternativ som eleven valde. */
  chosen: ExplanationPart[];
  /** Om övriga fel alternativ och vanliga misstag. */
  others: ExplanationPart[];
};

export function groupExplanation(parts: ExplanationPart[], chosen: number | null | undefined): GroupedExplanation {
  const wrong = parts.filter((p) => p.role === "wrong");
  const mine = wrong.filter((p) => chosen != null && p.options.includes(chosen));
  return {
    solution: parts.filter((p) => p.role !== "wrong"),
    chosen: mine,
    others: wrong.filter((p) => !mine.includes(p)),
  };
}

export type SolutionSection = {
  /** NOG: vilket påstående avsnittet prövar. */
  title: string | null;
  /** Om påståendet räcker, när texten säger det rakt ut. */
  enough: boolean | null;
  parts: ExplanationPart[];
};

const HEADS: [RegExp, string][] = [
  [/^\(1\) och \(2\)|^Tillsammans\b|^Båda\b/, "Tillsammans"],
  [/^\(1\)/, "Påstående (1)"],
  [/^\(2\)/, "Påstående (2)"],
];

/** Rader som sammanfattar i stället för att pröva ett påstående. */
const SUMMARY =
  /^(Kontroll|Tillräcklig information|Varje påstående|Vart och ett|Bara \(\d\)|Svaret|Alltså räcker|Det räcker|Påstående \(\d\) räcker)(?![\p{L}])/u;

/** Vad rätt svar i NOG säger om (1), (2) och båda tillsammans. null = svaret avgör det inte. */
const NOG_ENOUGH: Record<string, (boolean | null)[]> = {
  "Påstående (1)": [true, false, false, true, false],
  "Påstående (2)": [false, true, false, true, false],
  Tillsammans: [null, null, true, null, false],
};

/**
 * NOG prövar (1), (2) och båda var för sig. Andra delprov får ett enda avsnitt utan rubrik.
 * Med `correctIndex` avgör facit om ett påstående räcker, inte formuleringen i texten.
 */
export function solutionSections(kind: string, solution: ExplanationPart[], correctIndex?: number): SolutionSection[] {
  const sections: SolutionSection[] = [{ title: null, enough: null, parts: [] }];
  for (const part of solution) {
    let current = sections[sections.length - 1];
    let shown = part;
    if (kind === "nog") {
      const head = HEADS.find(([pattern]) => pattern.test(part.text))?.[1];
      // "Tillsammans planterar A och B …" före (1) är uppgiftens förutsättning, inte prövningen av båda.
      const title = head === "Tillsammans" && !sections.some((s) => s.title === "Påstående (2)") ? undefined : head;
      const leaves = part.role === "conclusion" || SUMMARY.test(part.text);
      const restated = title === current.title || /^\(\d\) räcker/.test(part.text);
      if (title && !leaves && !restated) {
        sections.push({ title, enough: null, parts: [] });
        // Rubriken säger redan vilket påstående det gäller.
        const text = part.text.replace(/^(\([12]\)|Tillsammans:)( |$)/, "");
        shown = /^och\b/.test(text) ? part : { ...part, text };
      } else if (leaves && current.title) sections.push({ title: null, enough: null, parts: [] });
      current = sections[sections.length - 1];
      const says = /\((\d)\) räcker( inte)?(?=[.,;: ]|$)/.exec(part.text);
      if (says && current.title === `Påstående (${says[1]})`) current.enough = !says[2];
    }
    if (shown.text) current.parts.push(shown);
  }
  if (correctIndex !== undefined) {
    for (const s of sections) if (s.title) s.enough = NOG_ENOUGH[s.title][correctIndex] ?? null;
  }
  return sections.filter((s) => s.parts.length > 0);
}

/** Ett stycke blir lätt att läsa vid ungefär två meningar. */
const PARAGRAPH = 170;

/**
 * Delar en lång text i stycken vid meningsslut. Orden och ordningen är desamma;
 * det är bara mellanslaget mellan två meningar som blir ett nytt stycke.
 */
export function paragraphs(text: string): string[] {
  const sentences = text.split(/(?<=[\p{L}\p{N})²³°%”][.!?]”?) (?=[\p{Lu}(√”])/u);
  const out: string[] = [];
  for (const sentence of sentences) {
    const last = out[out.length - 1];
    const full = last === undefined || last.length >= PARAGRAPH || last.length + sentence.length > PARAGRAPH * 1.8;
    if (full || /^Kontroll\b/.test(sentence)) out.push(sentence);
    else out[out.length - 1] = `${last} ${sentence}`;
  }
  return out;
}

/** Ungefär så många tecken av en uträkning får plats på en rad på en liten iPhone. */
const LINE = 30;

/** En uppräkning av uträkningar ("Region A … = 2, Region B … = 3 och …") delas i en rad per uträkning. */
function listRows(text: string): string[] {
  const rows: string[] = [];
  let row = "";
  for (const piece of text.split(/(?<=[,;]) | (?=och )/)) {
    row = row ? `${row} ${piece}` : piece;
    // "vård och omsorg 8 − 5 = 3" är en enda uträkning: raden är klar först när den har ett likhetstecken.
    if (/[=≈<>]/.test(piece)) {
      rows.push(row);
      row = "";
    }
  }
  if (row) rows.push(rows.length > 0 ? `${rows.pop()} ${row}` : row);
  return rows;
}

/** En uträkning på egna rader: skiljetecknet efter hör till meningen, och långa kedjor bryts vid likhetstecknen. */
export function calcLines(text: string): string[] {
  const bare = text.replace(/[.,;:]$/, "");
  if (bare.length <= LINE) return [bare];
  const rows = listRows(bare);
  if (rows.length > 1) return rows;
  const signs = [...bare.matchAll(/ (?=[=≈] )/g)];
  if (signs.length < 1) return [bare];
  // Vänsterledet och första steget delar rad om de får plats.
  const together = (signs[1]?.index ?? bare.length) <= LINE;
  const cuts = [0, ...signs.slice(together ? 1 : 0).map((m) => m.index), bare.length];
  return cuts.slice(1).map((end, i) => bare.slice(cuts[i], end).trim());
}
