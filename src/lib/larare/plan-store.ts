import { todayKey } from "@/lib/exam-date";
import { cumulativeKindStats, type HistoryEvent } from "@/lib/progress-history";
import type { ScoreProfile } from "@/lib/score-profile";
import { SUBTESTS } from "@/lib/subtests";
import { loadJson, saveJson } from "@/lib/storage";
import { parsePlan, PLAN_KEY, rollForward, type PlanBasis, type StudyPlan } from "./plan";

/** Den sparade planen, med missade pass framflyttade. Synkas med kontot. */
export function loadPlan(today = todayKey()): StudyPlan | null {
  const plan = parsePlan(loadJson<unknown>(PLAN_KEY, null));
  return plan && rollForward(plan, today);
}

export function savePlan(plan: StudyPlan): StudyPlan {
  saveJson(PLAN_KEY, plan);
  return plan;
}

/** Ändrar den plan som är sparad just nu, så att ett svar som strömmat länge inte skriver över något nyare. */
export function updatePlan(change: (plan: StudyPlan) => StudyPlan): StudyPlan | null {
  const plan = loadPlan();
  if (!plan) return null;
  const next = change(plan);
  return next === plan ? plan : savePlan(next);
}

/** Elevens resultat just nu, att jämföra med dem som planen byggde på. */
export function planBasis(profile: ScoreProfile | null, history: readonly HistoryEvent[]): PlanBasis {
  const stats = cumulativeKindStats(history);
  const ovning: PlanBasis["ovning"] = {};
  for (const s of SUBTESTS) {
    const row = stats.get(s.kind);
    if (row && row.total >= 1) ovning[s.id] = { procent: Math.round((row.correct / row.total) * 100), antal: Math.round(row.total) };
  }
  return { poang: profile ? `${profile.profile.previousQuant}/${profile.profile.previousVerbal}` : null, ovning };
}
