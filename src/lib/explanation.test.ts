import { describe, expect, it } from "vitest";
import {
  calcLines,
  explanationParts,
  groupExplanation,
  questionFingerprint,
  solutionSections,
  splitProblem,
  stripMarkers,
} from "@/lib/explanation";

const marked =
  "⟦t⟧Pythagoras sats ger ⟦m⟧a² + 2² = 13, ⟦t⟧alltså a = 3. ⟦f:B⟧4 får man om man glömmer roten. ⟦f:C,D⟧5 och 6 är för stora.";
const q = { prompt: "Hur lång är a?", options: ["3", "4", "5", "6"], correctIndex: 0, explain: stripMarkers(marked) };
const split = { fp: questionFingerprint(q), text: marked };

describe("indelade förklaringar", () => {
  it("behåller alla ord och delar in dem", () => {
    const parts = explanationParts(q, split);
    expect(parts.map((p) => p.role)).toEqual(["text", "calc", "text", "wrong", "wrong"]);
    expect(parts.map((p) => p.text).join(" ")).toBe(q.explain);
    expect(parts[4].options).toEqual([2, 3]);
  });

  it("visar hela texten som förut när frågan har ändrats eller saknar indelning", () => {
    const whole = (question: typeof q) => [{ role: "text", text: question.explain, options: [] }];
    expect(explanationParts(q, undefined)).toEqual(whole(q));
    for (const changed of [
      { ...q, options: ["3", "5", "4", "6"] },
      { ...q, correctIndex: 1 },
      { ...q, prompt: "Hur lång är b?" },
      { ...q, passage: "Ny text" },
      { ...q, explain: `${q.explain} Mer.` },
    ]) {
      expect(explanationParts(changed, split)).toEqual(whole(changed));
    }
  });

  it("underkänner ändrade ord och kopplingar till rätt svar", () => {
    expect(splitProblem(q, marked)).toBeNull();
    expect(splitProblem(q, marked.replace("glömmer", "missar"))).toMatch(/inte densamma/);
    expect(splitProblem(q, marked.replace("f:B", "f:A"))).toMatch(/rätta svaret/);
    expect(splitProblem(q, marked.replace("f:B", "f:E"))).toMatch(/finns inte/);
    expect(splitProblem(q, marked.replace("⟦t⟧Py", "Py"))).toMatch(/börjar inte/);
    expect(splitProblem(q, marked.replace("⟦t⟧alltså", "⟦t⟧⟦t⟧alltså"))).toMatch(/tom/);
    expect(splitProblem(q, `⟦f⟧${q.explain}`)).toMatch(/lösningen saknas/);
  });

  it("lyfter fram det valda felet, och visar en delad mening en gång", () => {
    const parts = explanationParts(q, split);
    expect(groupExplanation(parts, 2)).toMatchObject({ chosen: [parts[4]], others: [parts[3]] });
    expect(groupExplanation(parts, 0)).toMatchObject({ chosen: [], others: [parts[3], parts[4]] });
    expect(groupExplanation(parts, null).solution).toHaveLength(3);
  });

  it("delar NOG efter påståendena", () => {
    const text = (t: string, role = "text") => ({ role, text: t, options: [] }) as const;
    const sections = solutionSections("nog", [
      text("Låt sidan vara s."),
      text("(1) s² = 16 ger s = 4. (1) räcker inte."),
      text("(2) Här blir"),
      text("2s = 8,", "calc"),
      text("så (2) räcker."),
      text("Tillsammans: samma sak."),
      text("Tillräcklig information erhålls i (2) men ej i (1).", "conclusion"),
    ] as never);
    expect(sections.map((s) => [s.title, s.enough, s.parts.length])).toEqual([
      [null, null, 1],
      ["Påstående (1)", false, 1],
      ["Påstående (2)", true, 3],
      ["Tillsammans", null, 1],
      [null, null, 1],
    ]);
    expect(sections[1].parts[0].text).toBe("s² = 16 ger s = 4. (1) räcker inte.");
    expect(sections[3].parts[0].text).toBe("samma sak.");
    expect(solutionSections("xyz", [text("(1) är inget påstående här.")] as never)).toHaveLength(1);
  });

  it("bryter långa kedjor vid likhetstecknen", () => {
    expect(calcLines("6 · 8/2 = 24 cm².")).toEqual(["6 · 8/2 = 24 cm²"]);
    expect(calcLines("PT = √(13² − 5²) = √(169 − 25) = √144 = 12 cm.")).toEqual([
      "PT = √(13² − 5²)",
      "= √(169 − 25)",
      "= √144",
      "= 12 cm",
    ]);
    expect(calcLines("400/(200 − w) + 400/(200 + w) = 160 000/(40 000 − w²)")).toEqual([
      "400/(200 − w) + 400/(200 + w)",
      "= 160 000/(40 000 − w²)",
    ]);
    expect(calcLines("2a² + 4a + 4 = 100 och a² + 2a − 48 = 0")).toEqual(["2a² + 4a + 4 = 100", "och a² + 2a − 48 = 0"]);
  });
});

it("NOG: ett påstående som börjar med en uträkning får inte rubriken en gång till", () => {
  const part = (role: "text" | "calc", text: string) => ({ role, text, options: [] });
  const sections = solutionSections("nog", [part("text", "(1)"), part("calc", "2x = 6 ger x = 3."), part("text", "(1) räcker.")]);
  expect(sections.map((s) => [s.title, s.enough, s.parts.map((p) => p.text)])).toEqual([
    ["Påstående (1)", true, ["2x = 6 ger x = 3.", "(1) räcker."]],
  ]);
});

it("en uppräkning av uträkningar får en rad var", () => {
  expect(calcLines("Region A 80,1 − 78,5 = 1,6, vård och omsorg 8,4 − 5,6 = 2,8 och Region D 8 − 5 = 3 enheter, totalt 7,4.")).toEqual([
    "Region A 80,1 − 78,5 = 1,6,",
    "vård och omsorg 8,4 − 5,6 = 2,8",
    "och Region D 8 − 5 = 3 enheter, totalt 7,4",
  ]);
});
