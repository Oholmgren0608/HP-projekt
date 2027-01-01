import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RpcError = { message: string; code?: string };
let avatarError: RpcError | null;
let removeError: RpcError | null;
let removed: Record<string, string[]>;
let calls: string[];

const results: Record<string, unknown> = {
  expert_documents_due: [{ id: "d1", storage_path: "u1/app/gammal.pdf" }],
  expert_documents_mark_deleted: 1,
  expert_storage_orphans: [{ name: "u1/app/lost.pdf" }],
  expert_retention_purge: { applications: 2, audit_log_rows: 3 },
  avatar_storage_orphans: [{ name: "borta/a.webp" }],
};

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: () => ({
    rpc: async (name: string) => {
      calls.push(name);
      if (name === "avatar_storage_orphans" && avatarError) return { data: null, error: avatarError };
      return { data: results[name], error: null };
    },
    storage: {
      from: (bucket: string) => ({
        remove: async (paths: string[]) => {
          if (bucket === "avatars" && removeError) return { error: removeError };
          removed[bucket] = [...(removed[bucket] ?? []), ...paths];
          return { error: null };
        },
      }),
    },
  }),
}));

const { GET } = await import("./route");
const call = (token = "hemlig") =>
  GET(new Request("http://x/api/cron/studiehjalp-purge", { headers: { authorization: `Bearer ${token}` } }));

const earlier = { purged: 1, orphansRemoved: 1, applicationsRemoved: 2, auditLogRowsRemoved: 3 };

describe("api/cron/studiehjalp-purge", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "hemlig");
    avatarError = null;
    removeError = null;
    removed = {};
    calls = [];
  });
  afterEach(() => vi.unstubAllEnvs());

  it("tar bort ägarlösa profilbilder", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...earlier, avatarsRemoved: 1 });
    expect(removed.avatars).toEqual(["borta/a.webp"]);
  });

  it.each(["PGRST202", "42883"])("hoppar över steget när funktionen saknas (%s)", async (code) => {
    avatarError = { message: "saknas", code };
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ...earlier, avatarsRemoved: 0 });
    expect(removed.avatars).toBeUndefined();
  });

  it("svarar 500 med det som gjordes när uppslaget misslyckas", async () => {
    avatarError = { message: "trasigt", code: "XX000" };
    const res = await call();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "trasigt", ...earlier });
  });

  it("svarar 500 med det som gjordes när borttagningen misslyckas", async () => {
    removeError = { message: "nekad" };
    const res = await call();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "nekad", ...earlier });
  });

  it("nekar fel hemlighet", async () => {
    expect((await call("fel")).status).toBe(401);
    expect(calls).toEqual([]);
  });
});
