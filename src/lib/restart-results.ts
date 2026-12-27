import { loadQuestions } from "@/lib/content/questions-provider";
import { loadSrs, SRS_EVENT } from "@/lib/error-srs";
import { getGamificationState } from "@/lib/gamification/engine";
import { KNOWLEDGE_EVENT } from "@/lib/larare/knowledge";
import { planBasis, updatePlan } from "@/lib/larare/plan-store";
import { findQuestionById } from "@/lib/practice";
import { HISTORY_EVENT, loadCountedHistory } from "@/lib/progress-history";
import { loadMasteryStreaks } from "@/lib/question-mastery";
import { emitEvent } from "@/lib/storage";
import { todayKey } from "@/lib/exam-date";
import { applyRestart, blockOf, breakToAskAbout, undoRestart, type RestartScope } from "./restart";
import { loadRestart, saveRestart } from "./restart-store";

/** Planen jämförs med resultaten den byggde på. Räknas de om ska planen utgå från de nya. */
function resultsChanged() {
  updatePlan((plan) => ({
    ...plan,
    underlag: { ...plan.underlag, ovning: planBasis(null, loadCountedHistory()).ovning },
    updatedAt: new Date().toISOString(),
  }));
  for (const event of [HISTORY_EVENT, SRS_EVENT, KNOWLEDGE_EVENT]) emitEvent(event);
}

/** Börjar om mätningen för allt eller ett block. `cards`: göm också felkorten. */
export async function restartResults(scope: RestartScope, cards: boolean): Promise<void> {
  // Bemästrade frågor sparas bara med id, så banken behövs för att veta delprovet.
  if (scope !== "allt") await loadQuestions();
  const included = (kind: string | undefined) => scope === "allt" || (kind !== undefined && blockOf(kind) === scope);
  const fragor = Object.keys(loadMasteryStreaks()).filter((id) => included(findQuestionById(id)?.kind));
  const kort = cards ? Object.values(loadSrs()).filter((c) => included(c.kind)).map((c) => c.id) : [];
  saveRestart(applyRestart(loadRestart(), scope, { fragor, kort }, new Date().toISOString()));
  resultsChanged();
}

export function undoRestartResults(): void {
  saveRestart(undoRestart(loadRestart(), new Date().toISOString()));
  resultsChanged();
}

/** Uppehållet som startsidan ska fråga om, eller null. */
export function currentBreak() {
  return breakToAskAbout(loadCountedHistory(), getGamificationState().streak.lastActive, loadRestart(), todayKey());
}

export function declineRestart(since: string): void {
  saveRestart({ ...loadRestart(), avbojd: since });
}
