import { MemStorage } from "@/test/sync-world";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "hp-lift-auth";
let storage: MemStorage;
let online: boolean;

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** Startar appen på nytt. Som på telefonen finns `window` och `localStorage` men ingen `document`. */
async function client() {
  vi.resetModules();
  const { getSupabase } = await import("@/lib/supabase/client");
  const supabase = getSupabase();
  if (!supabase) throw new Error("Ingen klient");
  return supabase;
}

beforeEach(() => {
  storage = new MemStorage();
  online = true;
  vi.stubEnv("EXPO_PUBLIC_SUPABASE_URL", "http://supabase.test");
  vi.stubEnv("EXPO_PUBLIC_SUPABASE_ANON_KEY", "test");
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("fetch", async () => {
    if (!online) throw new TypeError("Network request failed");
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const user = { id: "anna", aud: "authenticated", email: "a@test.test" };
    const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "anna", exp })}.x`;
    return Response.json({ access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("inloggningen på telefonen", () => {
  it("finns kvar när appen startas om", async () => {
    expect(typeof document).toBe("undefined");
    await (await client()).auth.signInWithPassword({ email: "a@test.test", password: "losenord1" });
    expect(storage.getItem(KEY)).not.toBeNull();

    const { data } = await (await client()).auth.getSession();
    expect(data.session?.user.id).toBe("anna");
  });

  it("försvinner vid utloggning även utan nät", async () => {
    const supabase = await client();
    await supabase.auth.signInWithPassword({ email: "a@test.test", password: "losenord1" });
    online = false;
    const { signOutHere } = await import("@/lib/supabase/client");
    await signOutHere();
    expect(storage.getItem(KEY)).toBeNull();
  });
});
