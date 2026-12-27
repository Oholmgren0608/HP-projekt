/** Appens variant av src/lib/content/bank-source.ts. */
import bank from "../../generated/bank.json";
import meta from "../../generated/bank-meta.json";

/** Banken på telefonen visas direkt; en ny hämtas till nästa start. */
export const LOCAL_BANK_FIRST: boolean = true;

/** Av tills UHR har svarat skriftligt om appar (docs/juridik/uhr-tillstand-kvant.md). */
export const INCLUDE_UHR: boolean = false;

export const BUNDLED_AT = meta.bundledAt;

export async function loadBundledBank(): Promise<{ questions: unknown[]; reflect: unknown[] }> {
  return bank;
}
