import { emitEvent, loadJson, saveJson } from "@/lib/storage";
import { NO_RESTART, parseRestart, RESTART_KEY, type Restart } from "./restart";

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
export function countAgain(list: "fragor" | "kort", answered: readonly string[]): void {
  const restart = loadRestart();
  const again = new Set(answered);
  const left = restart[list].filter((id) => !again.has(id));
  if (left.length !== restart[list].length) saveRestart({ ...restart, [list]: left });
}
