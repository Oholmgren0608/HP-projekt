/**
 * Flera skrivningar som antingen blir gjorda allihop eller inte alls, även om
 * iOS stänger appen mitt i. Före första skrivningen sparas de gamla värdena.
 * Finns de kvar vid nästa start avbröts arbetet, och då läggs de tillbaka
 * innan någon annan kod läser lagringen (`boot.ts`).
 *
 * Importera inget härifrån som läser lagringen när modulen laddas.
 */
const JOURNAL_KEY = "hp-topp-journal-v1";

type Snapshot = Record<string, string | null>;

function rollback(snapshot: Snapshot): void {
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
  localStorage.removeItem(JOURNAL_KEY);
}

/** Kör `work`, som bara får skriva till `keys`. Kastar den ett fel återställs allt. */
export function runAtomic(keys: readonly string[], work: () => void): void {
  const before: Snapshot = {};
  for (const key of keys) before[key] = localStorage.getItem(key);
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(before));
  try {
    work();
  } catch (error) {
    rollback(before);
    throw error;
  }
  localStorage.removeItem(JOURNAL_KEY);
}

/** Ångrar ett avbrutet arbete. Sant om något återställdes. */
export function recoverJournal(): boolean {
  const raw = localStorage.getItem(JOURNAL_KEY);
  if (raw === null) return false;
  try {
    rollback(JSON.parse(raw) as Snapshot);
  } catch {
    localStorage.removeItem(JOURNAL_KEY);
  }
  return true;
}
