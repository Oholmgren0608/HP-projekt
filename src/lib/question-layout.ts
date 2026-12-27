/**
 * Delar upp underlaget i KVA och NOG, där frågebanken har allt i ett textfält.
 * Orden ändras aldrig: går texten inte att dela visas den som den är.
 */
export type QuestionLayout =
  | { kind: "kva"; given: string; quantities: [string, string] }
  | { kind: "nog"; question: string; statements: [string, string] };

const KVA = /^(?:([\s\S]*?)\n)?Kvantitet I: ([\s\S]+?)\nKvantitet II: ([\s\S]+)$/;
const NOG = /^([\s\S]+?)\n\(1\) ([\s\S]+?)\n\(2\) ([\s\S]+)$/;

/** NOG:s fem svar sagda rakt ut. Provets egen formulering visas alltid under. */
const NOG_PLAIN: Record<string, string> = {
  "i (1) men ej i (2)": "Bara (1) räcker",
  "i (2) men ej i (1)": "Bara (2) räcker",
  "i (1) tillsammans med (2)": "Båda behövs tillsammans",
  "i (1) och (2) var för sig": "Var och en räcker för sig",
  "ej genom de båda påståendena": "Räcker inte ens tillsammans",
};

/** En enklare rubrik för varje alternativ, eller null när provets ord räcker. */
export function plainOptions(kind: string, options: readonly string[]): string[] | null {
  if (kind !== "nog") return null;
  const plain = options.map((o) => NOG_PLAIN[o]);
  return plain.every(Boolean) ? plain : null;
}

export function questionLayout(kind: string, passage: string | null | undefined): QuestionLayout | null {
  if (!passage) return null;
  if (kind === "kva") {
    const m = KVA.exec(passage);
    return m ? { kind, given: m[1] ?? "", quantities: [m[2], m[3]] } : null;
  }
  if (kind === "nog") {
    const m = NOG.exec(passage);
    return m ? { kind, question: m[1], statements: [m[2], m[3]] } : null;
  }
  return null;
}
