/**
 * Dagligt tak för AI-läraren: antal anrop per användare och dygn (svensk tid).
 * Ett anrop är ett svar från läraren, även när eleven bara svarat på en fråga.
 * Kan ändras med LARARE_DAGLIGT_TAK på servern utan ny deploy av koden.
 */
export const DEFAULT_LARARE_DAILY_LIMIT = 60;

export function larareDailyLimit(env: string | undefined = process.env.LARARE_DAGLIGT_TAK): number {
  if (env === undefined || env.trim() === "") return DEFAULT_LARARE_DAILY_LIMIT;
  const n = Number(env);
  return Number.isInteger(n) && n >= 0 && n <= 10_000 ? n : DEFAULT_LARARE_DAILY_LIMIT;
}
