import { emitEvent, loadJson, saveJson } from "@/lib/storage";
import { NO_RESTART, parseRestart, RESTART_KEY, restartedQuestions, type BlockRestart, type Restart } from "./restart";

export const RESTART_EVENT = "hp-lift-omstart-changed";

/** Den sparade omstarten. Synkas med kontot. */
export function loadRestart(): Restart {
  return parseRestart(loadJson<unknown>(RESTART_KEY, NO_RESTART));
}

export function saveRestart(restart: Restart): void {
  saveJson(RESTART_KEY, restart);
  emitEvent(RESTART_EVENT);
}

/** Eleven har svarat på en nollställd fråga: från och med nu räknas den igen. */
export function countAgain(answered: readonly string[]): void {
  const restart = loadRestart();
  const hidden = restartedQuestions(restart);
  const again = new Set(answered.filter((id) => hidden.has(id)));
  if (again.size === 0) return;
  const without = (block: BlockRestart): BlockRestart => ({ ...block, fragor: block.fragor.filter((id) => !again.has(id)) });
  saveRestart({ ...restart, kvant: without(restart.kvant), verbal: without(restart.verbal) });
}
