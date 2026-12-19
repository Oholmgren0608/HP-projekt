import { DELPROV_META, type ScoreInput, formatNorm } from "@/lib/hp-scores";
import type {
  DelprovScore,
  Priority,
  SectionGuide,
  SectionId,
} from "@/lib/study-plan";
import { pct } from "@/lib/format";

export type TimeSplitItem = { label: string; pct: number; note: string };
export type StrategyItem = { title: string; body: string };

export type ScoreProfile = {
  profile: {
    previousQuant: number;
    previousVerbal: number;
    overall: number;
    totalCorrect: number;
    totalQuestions: number;
    targetOverall: string;
    targetVerbal: string;
    weeksUntilExam: number;
    hoursPerWeek: number;
  };
  delprovScores: DelprovScore[];
  sections: SectionGuide[];
  strategy: StrategyItem[];
  timeSplit: TimeSplitItem[];
  heroSummary: string;
  focusIds: SectionId[];
};

type Ranked = {
  id: SectionId;
  name: string;
  correct: number;
  total: number;
  block: "kvant" | "verbal";
  percent: number;
  deficit: number;
};

const METHODS: Record<
  SectionId,
  { name: string; short: string; methods: string[] }
> = {
  MEK: {
    name: "MEK — Meningskomplettering",
    short: "MEK",
    methods: [
      "Konnektorer dagligen: emellertid, således, däremot, oaktat",
      "Alternativen högt: fel svar bryter ton eller orsaksrelation",
      "Stryk stilfel före logikfel",
      "Korta MEK-set med felanalys",
    ],
  },
  ORD: {
    name: "ORD — Ordförståelse",
    short: "ORD",
    methods: [
      "15–25 nya ord per dag + aktiv recall",
      "Gruppera efter stammar",
      "Fel-decket går före nya ord",
      "Flashcards varje morgon",
    ],
  },
  LAS: {
    name: "LÄS — Svensk läsförståelse",
    short: "LÄS",
    methods: [
      "Daglig sakprosa i läsbiblioteket",
      "Tidsatta pass med bevisrad",
      "Sammanfatta huvudpoängen i en mening",
      "Stöd i texten slår gissningar",
    ],
  },
  ELF: {
    name: "ELF — Engelsk läsförståelse",
    short: "ELF",
    methods: [
      "Underhållspass så tempot hålls",
      "Lätt engelsk sakprosa vid behov",
      "Analysera bara tydliga fel",
    ],
  },
  DTK: {
    name: "DTK — Diagram, tabeller och kartor",
    short: "DTK",
    methods: [
      "Tempo + noggrann avläsning",
      "Stryk irrelevant data före räkning",
      "Felanalys: avläsning, räkning, feltolkning",
    ],
  },
  XYZ: {
    name: "XYZ — Matematisk problemlösning",
    short: "XYZ",
    methods: [
      "Blandade problemlösningspass",
      "Fokusera på missade typer",
      "Korta pass — överplugga inte",
    ],
  },
  KVA: {
    name: "KVA — Kvantitativa jämförelser",
    short: "KVA",
    methods: [
      "Korta jämförelseset under tid",
      "Avgör relation utan full uträkning",
      "Felanalys per uppgiftstyp",
    ],
  },
  NOG: {
    name: "NOG — Kvantitativa resonemang",
    short: "NOG",
    methods: [
      "Träna tillräcklighet: (1), (2), båda, ingetdera",
      "Rita upp vad varje uppgift ger",
      "Korta set med direkt felanalys",
    ],
  },
};

export function priorityFromPercent(percent: number): Priority {
  if (percent < 50) return "kritiskt";
  if (percent < 65) return "huvudfokus";
  if (percent < 80) return "underhall";
  return "styrka";
}

function whyFor(priority: Priority): string {
  if (priority === "kritiskt") {
    return "Tydlig flaskhals — mest poäng att hämta här.";
  }
  if (priority === "huvudfokus") {
    return "Under målzonen. Regelbunden träning ger snabb lyft.";
  }
  if (priority === "underhall") {
    return "God nivå. Underhåll — ta inte tid från svagare delar.";
  }
  return "Styrka. Skydda nivån med korta pass.";
}

function weeklyGoalFor(id: SectionId, priority: Priority): string {
  if (id === "MEK") {
    return priority === "styrka" || priority === "underhall"
      ? "2–3 MEK-set/vecka"
      : "5–6 MEK-set + konnektorlista";
  }
  if (id === "ORD") {
    return priority === "styrka" || priority === "underhall"
      ? "Daglig lätt flashcard-repetition"
      : "15–25 ord/dag + flashcards, ≥80 % på veckotest";
  }
  if (id === "LAS") {
    return priority === "kritiskt" || priority === "huvudfokus"
      ? "3 tidsatta LÄS-pass + daglig sakprosa"
      : "Daglig läsning + 1–2 LÄS-pass";
  }
  if (id === "ELF") {
    return priority === "styrka" || priority === "underhall"
      ? "1 underhållspass/vecka"
      : "2–3 ELF-pass + felanalys";
  }
  if (id === "DTK") return "1–2 DTK-pass/vecka";
  if (id === "XYZ") return "1–2 XYZ-pass";
  if (id === "KVA") return "Korta KVA-set under tid";
  if (id === "NOG") return "1 NOG-pass: tillräcklighet";
  return "1 blandat underhållspass/vecka";
}

function allocateTime(ranked: Ranked[]): TimeSplitItem[] {
  const weighted = ranked
    .map((r) => ({ r, weight: Math.max(0, r.total - r.correct) }))
    .filter((row) => row.weight > 0);

  const sum = weighted.reduce((acc, row) => acc + row.weight, 0);
  if (sum === 0) return [];

  const items: TimeSplitItem[] = weighted.map(({ r, weight }) => ({
    label: METHODS[r.id]?.short ?? r.id,
    pct: Math.round((weight / sum) * 100),
    note: r.percent < 65 ? "prioritet" : "underhåll",
  }));

  const drift = 100 - items.reduce((a, b) => a + b.pct, 0);
  if (items.length && drift !== 0) items[0].pct += drift;
  // Behåll den ordning rankningen gav (svagast först) i stället för att sortera
  // om på andel, så att tidfördelningen pekar på samma delprov som fokuslistan.
  return items;
}

/** Minsta tid för en uppgift i planen. */
function selectFocus(ranking: Ranked[]): { focus: SectionId[]; rotation: SectionId[] } {
  const primary = ranking[0];
  const secondary = ranking.find((r) => r.block !== primary.block) ?? ranking[1];
  const tertiary = ranking.find((r) => r.id !== primary.id && r.id !== secondary.id)!;
  const focus = [primary.id, secondary.id, tertiary.id];
  return { focus, rotation: ranking.map((r) => r.id).filter((id) => !focus.includes(id)) };
}


export function buildScoreProfile(scores: ScoreInput): ScoreProfile {
  // Veckorna normaliseras en gång här, så att planens längd och profilen alltid
  // visar samma sak. Förr kunde profilen säga 20 veckor medan planen hade 16,
  // och ett icke-numeriskt värde gav en tom plan. Korta horisonter (1-3 veckor)
  // är tillåtna: då blir sista veckan alltid nedtrappningen.
  const weeks = Number.isFinite(scores.weeksUntilExam)
    ? Math.min(Math.max(Math.round(scores.weeksUntilExam), 1), 16)
    : 8;

  const ranked: Ranked[] = DELPROV_META.map((m) => {
    const correct = scores.delprov[m.id] ?? 0;
    const percent = pct(correct, m.total);
    return {
      id: m.id,
      name: m.name,
      correct,
      total: m.total,
      block: m.block,
      percent,
      deficit: Math.max(0, 100 - percent),
    };
  }).sort((a, b) => a.percent - b.percent);

  const overall =
    Math.round(((scores.quantNorm + scores.verbalNorm) / 2) * 100) / 100;
  const totalCorrect = DELPROV_META.reduce(
    (sum, m) => sum + (scores.delprov[m.id] ?? 0),
    0,
  );
  const totalQuestions = DELPROV_META.reduce((sum, m) => sum + m.total, 0);

  const targetOverallNum = Math.min(2, Math.round((overall + 0.4) * 10) / 10);
  const targetVerbalNum = Math.min(
    2,
    Math.max(
      scores.verbalNorm + 0.3,
      scores.verbalNorm < 1.2 ? 1.4 : scores.verbalNorm + 0.2,
    ),
  );

  const delprovScores: DelprovScore[] = DELPROV_META.map((m) => ({
    id: m.id,
    name: m.name,
    correct: scores.delprov[m.id] ?? 0,
    total: m.total,
    block: m.block,
  }));

  // Build section guides: critical/focus first, then rest — but include all practice-relevant ones
  const guideOrder = [
    ...ranked.filter((r) => ["MEK", "ORD", "LAS", "ELF", "DTK"].includes(r.id)),
    ...ranked.filter((r) => ["XYZ", "KVA", "NOG"].includes(r.id)),
  ];
  // dedupe
  const seen = new Set<SectionId>();
  const sections: SectionGuide[] = [];
  for (const r of guideOrder) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    // collapse XYZ/KVA/NOG into one card if all are strengths
    if (["XYZ", "KVA", "NOG"].includes(r.id)) continue;
    const priority = priorityFromPercent(r.percent);
    const meta = METHODS[r.id];
    sections.push({
      id: r.id,
      name: meta.name,
      short: meta.short,
      priority,
      scoreLabel: `${r.correct}/${r.total} (${r.percent} %)`,
      why: whyFor(priority),
      methods: meta.methods,
      weeklyGoal: weeklyGoalFor(r.id, priority),
    });
  }

  // Add combined quant card
  const xyz = ranked.find((r) => r.id === "XYZ")!;
  const kva = ranked.find((r) => r.id === "KVA")!;
  const nog = ranked.find((r) => r.id === "NOG")!;
  const quantAvg = Math.round((xyz.percent + kva.percent + nog.percent) / 3);
  sections.push({
    id: "XYZ",
    name: "Övrig kvant (XYZ, KVA, NOG)",
    short: "Kvant",
    priority: priorityFromPercent(quantAvg),
    scoreLabel: `XYZ ${xyz.percent} % · KVA ${kva.percent} % · NOG ${nog.percent} %`,
    why: `Samlat kvant-läge. Svagaste av de tre: ${[xyz, kva, nog].sort((a, b) => a.percent - b.percent)[0].id}.`,
    methods: [
      "1 blandat underhållspass/vecka utöver DTK",
      "Extra set bara på svagaste av XYZ/KVA/NOG",
      "Fullt kvantitativt delprov var 2.–3. vecka",
    ],
    weeklyGoal: "1 blandat underhållspass + DTK vid behov",
  });

  const focusIds = selectFocus(ranked).focus;
  const weakestQuant = ranked.filter((r) => r.block === "kvant")[0];

  // Samma rangordning som fokus och veckoplan använder. Annars kunde
  // strategikorten och tidfördelningen peka på andra delprov än planen
  // faktiskt prioriterar (t.ex. "ORD först" samtidigt som fokus var NOG).
  const weakestVerbal = ranked.filter((r) => r.block === "verbal")[0];
  const strongestVerbal = [...ranked]
    .filter((r) => r.block === "verbal")
    .sort((a, b) => b.percent - a.percent)[0];

  const strategy: StrategyItem[] = [
    {
      title: `${METHODS[weakestVerbal.id].short} först i det verbala`,
      body: `Svagaste verbala del: ${METHODS[weakestVerbal.id].short}. Den får mest tid av det verbala blocket.`,
    },
    {
      title: "Skydda det som redan fungerar",
      body: `${METHODS[strongestVerbal.id].short} är stark. Underhåll — ta inte tid från flaskhalsarna.`,
    },
    {
      title: `På kvant: ${METHODS[weakestQuant.id].short}`,
      body: `Kvantens svagaste: ${METHODS[weakestQuant.id].short}. Putsa den före starka delar.`,
    },
    {
      title: "Felanalys slår volym",
      body: "Skriv efter varje pass varför rätt svar är rätt.",
    },
  ];

  const timeSplit = allocateTime(ranked);

  const heroSummary = `Snitt ${formatNorm(overall)} (kvant ${formatNorm(scores.quantNorm)} / verbal ${formatNorm(scores.verbalNorm)}). Fokus ligger på ${focusIds
    .slice(0, 2)
    .map((id) => METHODS[id].short)
    .join(" och ")} utifrån dina delprovspoäng.`;

  return {
    profile: {
      previousQuant: scores.quantNorm,
      previousVerbal: scores.verbalNorm,
      overall,
      totalCorrect,
      totalQuestions,
      targetOverall: `${formatNorm(Math.min(2, overall + 0.3))}–${formatNorm(targetOverallNum)}`,
      targetVerbal: `${formatNorm(targetVerbalNum)}+`,
      weeksUntilExam: weeks,
      hoursPerWeek: scores.hoursPerWeek,
    },
    delprovScores,
    sections,
    strategy,
    timeSplit,
    heroSummary,
    focusIds,
  };
}
