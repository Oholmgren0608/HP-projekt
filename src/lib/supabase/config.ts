/** Supabase-projektet och hur sessionen hanteras. iOS-appen har en egen variant (apps/mobile/src/shims). */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Inloggningslänkar öppnar webbplatsen med sessionen i adressen. */
export const DETECT_SESSION_IN_URL = true;

/** Var sessionen sparas. Undefined: Supabase väljer själv webbläsarens localStorage. */
export const AUTH_STORAGE: Pick<Storage, "getItem" | "setItem" | "removeItem"> | undefined = undefined;
