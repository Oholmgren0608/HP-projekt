/**
 * Delar upp underlaget i KVA och NOG, där frågebanken har allt i ett textfält.
 * Orden ändras aldrig: går texten inte att dela visas den som den är.
 */
export type QuestionLayout =
  | { kind: "kva"; given: string; quantities: [string, string] }
  | { kind: "nog"; question: string; statements: [string, string] };

const KVA = /^(?:([\s\S]*?)\n)?Kvantitet I: ([\s\S]+?)\nKvantitet II: ([\s\S]+)$/;
const NOG = /^([\s\S]+?)\n\(1\) ([\s\S]+?)\n\(2\) ([\s\S]+)$/;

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
