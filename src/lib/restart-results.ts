import { loadQuestions } from "@/lib/content/questions-provider";
import { SRS_EVENT } from "@/lib/error-srs";
import { getGamificationState } from "@/lib/gamification/engine";
import { KNOWLEDGE_EVENT } from "@/lib/larare/knowledge";
import { planBasis, updatePlan } from "@/lib/larare/plan-store";
import { findQuestionById } from "@/lib/practice";
import { HISTORY_EVENT, loadCountedHistory } from "@/lib/progress-history";
import { loadMasteryStreaks } from "@/lib/question-mastery";
import { emitEvent } from "@/lib/storage";
import { todayKey } from "@/lib/exam-date";
import { applyRestart, blockOf, breakToAskAbout, undoRestart, type Block, type RestartScope } from "./restart";
import { loadRestart, saveRestart } from "./restart-store";
import { isUhrQuestionId } from "./uhr";

/**
 * Planen jämförs med resultaten den byggde på. Räknas de om ska planen utgå från
 * de nya. `updatedAt` lämnas: annars skulle en gammal plan vinna över en nyare vid synk.
 */
function resultsChanged() {
  updatePlan((plan) => ({ ...plan, underlag: { ...plan.underlag, ovning: planBasis(null, loadCountedHistory()).ovning } }));
  for (const event of [HISTORY_EVENT, SRS_EVENT, KNOWLEDGE_EVENT]) emitEvent(event);
}

/**
 * Bemästrade frågor sparas bara med id. Bland UHR:s frågor får bara de
 * kvantitativa visas, och iPhone-appens bank har dem inte alls.
 */
function blockOfQuestion(id: string): Block | null {
  return isUhrQuestionId(id) ? "kvant" : blockOf(findQuestionById(id)?.kind ?? "");
}

/** Börjar om mätningen för allt eller ett block. `cards`: göm också felkorten. */
export async function restartResults(scope: RestartScope, cards: boolean): Promise<void> {
  await loadQuestions();
  const mastered: Record<Block, string[]> = { kvant: [], verbal: [] };
  for (const id of Object.keys(loadMasteryStreaks())) {
    const block = blockOfQuestion(id);
    // En fråga som har tagits bort ur banken nollställs bara när allt börjar om.
    if (block) mastered[block].push(id);
    else if (scope === "allt") mastered.kvant.push(id);
  }
  saveRestart(applyRestart(loadRestart(), scope, { mastered, hideCards: cards }, new Date().toISOString()));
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
