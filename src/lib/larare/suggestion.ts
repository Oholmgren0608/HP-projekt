import { cumulativeKindStats, PROGNOSIS_MIN_KIND_QUESTIONS, type HistoryEvent } from "@/lib/progress-history";
import type { ScoreProfile } from "@/lib/score-profile";
import { sectionShort, SUBTESTS } from "@/lib/subtests";
import { textOf } from "./conversation";
import type { KnowledgeMap } from "./knowledge";
import { awaitsAnswer } from "./lesson-list";
import type { Lesson } from "./lessons";
import type { PlanPass, StudyPlan } from "./plan";
import type { LarareDelprov, LarareMode } from "./types";

/** Det som startsidan föreslår, med ett skäl som eleven känner igen. */
export type Suggestion = { titel: string; varfor: string } & (
  | { typ: "fortsatt"; lessonId: string }
  | { typ: "pass"; pass: PlanPass }
  | { typ: "ny"; mode: LarareMode; delprov: LarareDelprov | null; topic: string }
);

const RECENT_MS = 3 * 86_400_000;
/** Från den här nivån föreslås delprovet inte som en svaghet. */
const GOOD_PERCENT = 80;

export function suggestNext(input: {
  lessons: readonly Lesson[];
  plan: StudyPlan | null;
  knowledge: KnowledgeMap;
  history: readonly HistoryEvent[];
  profile: Pick<ScoreProfile, "focusIds"> | null;
  /** YYYY-MM-DD */
  today: string;
  now: number;
}): Suggestion {
  const paused = input.lessons.find((l) => awaitsAnswer(l) && input.now - Date.parse(l.updatedAt) < RECENT_MS);
  if (paused) return { typ: "fortsatt", lessonId: paused.id, titel: paused.title, varfor: "Fortsätt där du slutade. En fråga väntar på ditt svar." };

  const pass = input.plan?.pass.find((p) => !p.klar && p.datum <= input.today);
  if (pass) return { typ: "pass", pass, titel: pass.titel, varfor: `${sectionShort(pass.delprov)} i din studieplan i dag, ${pass.minuter} minuter.` };

  // Har eleven redan fått en lektion om saken föreslås den inte igen.
  const taught = (text: string) => input.lessons.some((l) => l.messages[0] && textOf(l.messages[0]).includes(text));
  const wrong = Object.values(input.knowledge)
    .filter((k) => k.status === "missuppfattning" && !taught(k.pastaende))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  if (wrong) {
    const delprov = wrong.delprov === "ALLMANT" ? null : wrong.delprov;
    return { typ: "ny", mode: "lektion", delprov, topic: wrong.pastaende, titel: "Red ut något som blev fel sist", varfor: wrong.pastaende };
  }

  const stats = cumulativeKindStats(input.history);
  const [weakest] = SUBTESTS.flatMap((s) => {
    const row = stats.get(s.kind);
    if (!row || row.total < PROGNOSIS_MIN_KIND_QUESTIONS) return [];
    return { id: s.id, name: s.name, percent: Math.round((row.correct / row.total) * 100), total: Math.round(row.total) };
  }).sort((a, b) => a.percent - b.percent);
  if (weakest && weakest.percent < GOOD_PERCENT) {
    return {
      typ: "ny", mode: "ovning", delprov: weakest.id, topic: "", titel: weakest.name,
      varfor: `Lägst i dina övningar: ${weakest.percent} % rätt på ${weakest.total} frågor i ${sectionShort(weakest.id)}.`,
    };
  }

  const focus = SUBTESTS.find((s) => s.id === input.profile?.focusIds[0]);
  if (focus && !weakest) {
    return { typ: "ny", mode: "lektion", delprov: focus.id, topic: "", titel: focus.name, varfor: `${focus.short} är lägst i resultatet du har matat in.` };
  }
  return {
    typ: "ny", mode: "lektion", delprov: null, topic: "",
    titel: weakest ? "Hitta nästa sak att bli bättre på" : "Ta reda på var du står",
    varfor: "Sherpan ställer några korta frågor och visar sedan var du ska börja.",
  };
}
