/** Appens variant av src/lib/supabase/config.ts. Bara publika värden (AGENTS.md regel 4). */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const DETECT_SESSION_IN_URL = false;

/** Supabase använder bara localStorage på egen hand när det finns en `document`, och det gör det inte på telefonen. */
export const AUTH_STORAGE: Pick<Storage, "getItem" | "setItem" | "removeItem"> | undefined = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key),
};
