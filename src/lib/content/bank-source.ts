/**
 * Varifrån frågebanken läses på webben. iOS-appen har en egen variant
 * (apps/mobile/src/shims), som börjar med banken på telefonen.
 */

/** Sant: visa banken på enheten direkt och hämta den nya till nästa start. */
export const LOCAL_BANK_FIRST: boolean = false;

/** UHR:s kvantitativa frågor. Verbala UHR-frågor visas aldrig, oavsett värdet här. */
export const INCLUDE_UHR: boolean = true;

/** När den bundlade banken skapades (ms). En äldre cache används inte före den. */
export const BUNDLED_AT = 0;

export async function loadBundledBank(): Promise<{ questions: unknown[]; reflect: unknown[] }> {
  return (await import("@/lib/content/fallback-bank.json")).default;
}
