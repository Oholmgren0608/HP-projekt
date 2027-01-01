import { beforeEach, describe, expect, it, vi } from "vitest";

let userId: string | null;
let files: Record<string, string[]>;
let documents: { storage_path: string }[];
let failList: string | null;
let failRemove: string | null;
let log: string[];

/** Som Storage: filer har id, undermappar saknar det. */
function list(bucket: string, folder: string, { limit, offset }: { limit: number; offset: number }) {
  if (failList === bucket) return { data: null, error: { message: "list-fel" } };
  const entries = new Map<string, { name: string; id: string | null }>();
  for (const path of files[bucket] ?? []) {
    if (!path.startsWith(`${folder}/`)) continue;
    const [name, ...rest] = path.slice(folder.length + 1).split("/");
    entries.set(name, { name, id: rest.length ? null : path });
  }
  return { data: [...entries.values()].slice(offset, offset + limit), error: null };
}

vi.mock("@/lib/supabase/server", () => ({
  verifyUser: async () => userId,
  createAdminClient: () => ({
    from: () => ({ select: () => ({ eq: async () => ({ data: documents, error: null }) }) }),
    storage: {
      from: (bucket: string) => ({
        list: async (folder: string, options: { limit: number; offset: number }) => list(bucket, folder, options),
        remove: async (paths: string[]) => {
          if (failRemove === bucket) return { data: null, error: { message: "remove-fel" } };
          log.push(`remove ${bucket} ${paths.length}`);
          files[bucket] = files[bucket].filter((p) => !paths.includes(p));
          return { data: [], error: null };
        },
      }),
    },
    auth: {
      admin: {
        deleteUser: async (id: string) => {
          log.push(`deleteUser ${id}`);
          return { error: null };
        },
      },
    },
  }),
}));

const { deleteAccount } = await import("./actions");

describe("deleteAccount", () => {
  beforeEach(() => {
    userId = "u1";
    files = { avatars: ["u1/a.webp", "u2/b.webp"], "expert-documents": ["u1/app/intyg.pdf"] };
    documents = [{ storage_path: "u1/app/intyg.pdf" }];
    failList = null;
    failRemove = null;
    log = [];
  });

  it("tar bort underlag och profilbild före kontot, och inget av andras", async () => {
    expect(await deleteAccount("t")).toEqual({ ok: true });
    expect(log).toEqual(["remove expert-documents 1", "remove avatars 1", "deleteUser u1"]);
    expect(files.avatars).toEqual(["u2/b.webp"]);
  });

  it("tar bort alla bilder även när de är fler än en sida", async () => {
    files.avatars = Array.from({ length: 2100 }, (_, i) => `u1/${i}.webp`);
    expect(await deleteAccount("t")).toEqual({ ok: true });
    expect(files.avatars).toEqual([]);
  });

  it("fungerar för ett konto utan filer", async () => {
    files = { avatars: [], "expert-documents": [] };
    documents = [];
    expect(await deleteAccount("t")).toEqual({ ok: true });
    expect(log).toEqual(["deleteUser u1"]);
  });

  it.each(["avatars", "expert-documents"])("behåller kontot när %s inte kan listas", async (bucket) => {
    failList = bucket;
    expect(await deleteAccount("t")).toEqual({ ok: false, error: "list-fel" });
    expect(log).not.toContain("deleteUser u1");
  });

  it.each(["avatars", "expert-documents"])("behåller kontot när filer i %s inte kan tas bort", async (bucket) => {
    failRemove = bucket;
    expect(await deleteAccount("t")).toEqual({ ok: false, error: "remove-fel" });
    expect(log).not.toContain("deleteUser u1");
  });

  it("gör ingenting utan inloggning", async () => {
    userId = null;
    expect(await deleteAccount("t")).toEqual({ ok: false, error: "NOT_AUTHENTICATED" });
    expect(log).toEqual([]);
  });
});
