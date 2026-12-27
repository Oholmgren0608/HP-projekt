/**
 * Jämför två oberoende indelningar och sparar dem som stämmer: npx tsx scripts/forklaringar/spara.ts <A.json> <B.json> [avgjorda.json]
 * De som skiljer sig skrivs ut och sparas först när de finns i avgjorda.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import bank from "../../src/lib/content/fallback-bank.json";
import { explanationParts, questionFingerprint, splitProblem, stripMarkers, type SplitExplanation } from "../../src/lib/explanation";
import type { ChoiceQuestion } from "../../src/lib/practice-types";

const read = (path: string): Record<string, string> => JSON.parse(readFileSync(path, "utf8"));
const [a, b, decided] = [read(process.argv[2]), read(process.argv[3]), process.argv[4] ? read(process.argv[4]) : {}];

/** För varje tecken: hör det till lösningen, eller till vilka fel alternativ? Radindelningen får skilja. */
function meaning(q: ChoiceQuestion, text: string): string {
  return explanationParts(q, { fp: questionFingerprint(q), text })
    .flatMap((p) => Array(p.text.replace(/\s/g, "").length).fill(p.role === "wrong" ? `f${[...p.options].sort()}` : "l"))
    .join("|");
}

const saved: Record<string, Record<string, SplitExplanation>> = {};
let open = 0;
for (const id of Object.keys(a)) {
  const q = bank.questions.find((x) => x.id === id) as ChoiceQuestion | undefined;
  if (!q) throw new Error(`${id} finns inte i banken`);
  const text = decided[id] ?? a[id];
  const problem =
    splitProblem(q, text) ??
    (decided[id] ? null : splitProblem(q, b[id] ?? "") ?? (meaning(q, a[id]) === meaning(q, b[id]) ? null : "indelningarna skiljer sig"));
  if (problem) {
    open++;
    console.log(`\n${id}: ${problem}. Rätt: ${String.fromCharCode(65 + q.correctIndex)}\n  ${q.options.join(" | ")}\n  A: ${a[id]}\n  B: ${b[id]}`);
    if (stripMarkers(a[id]) !== q.explain) console.log("  A har ändrat texten.");
    continue;
  }
  (saved[q.kind] ??= {})[id] = { fp: questionFingerprint(q), text };
}
for (const [kind, entries] of Object.entries(saved)) {
  const path = `content/forklaringar/${kind}.json`;
  const all = { ...(existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {}), ...entries };
  const sorted = Object.fromEntries(Object.entries(all).sort(([x], [y]) => x.localeCompare(y)));
  writeFileSync(path, `${JSON.stringify(sorted, null, 1)}\n`);
}
console.log(`\nSparade ${Object.values(saved).reduce((n, e) => n + Object.keys(e).length, 0)}, att avgöra ${open}.`);
