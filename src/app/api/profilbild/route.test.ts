import { beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({
  attempts: { count: 0 as number | null, error: null as { message: string } | null },
  insertError: null as { message: string } | null,
  moderate: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  verifyUser: async () => "user-1",
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ gte: async () => hoisted.attempts }) }),
      insert: async () => ({ error: hoisted.insertError }),
    }),
  }),
}));
vi.mock("@/lib/avatar/reencode", () => ({
  reencodeAvatar: async () => ({ ok: true, webp: new Uint8Array([1]) }),
}));
vi.mock("@/lib/avatar/moderation", () => ({ moderateAvatar: hoisted.moderate }));

import { AVATAR_DAILY_LIMIT } from "@/lib/avatar/upload";
import { POST } from "./route";

function upload() {
  const form = new FormData();
  form.set("file", new File([new Uint8Array([1, 2, 3])], "bild.png", { type: "image/png" }));
  return POST(new Request("https://exempel.test/api/profilbild", { method: "POST", body: form }));
}

describe("dagsgränsen för profilbilder", () => {
  beforeEach(() => {
    hoisted.attempts = { count: 0, error: null };
    hoisted.insertError = null;
    hoisted.moderate.mockReset();
    hoisted.moderate.mockResolvedValue({ decision: "rejected", category: "other", reason: "Test" });
  });

  it("släpper igenom bilden till kontrollen under gränsen", async () => {
    expect((await upload()).status).toBe(422);
    expect(hoisted.moderate).toHaveBeenCalledTimes(1);
  });

  it("stoppar när gränsen är nådd", async () => {
    hoisted.attempts = { count: AVATAR_DAILY_LIMIT, error: null };
    expect((await upload()).status).toBe(429);
    expect(hoisted.moderate).not.toHaveBeenCalled();
  });

  it("stoppar när antalet försök inte går att läsa", async () => {
    hoisted.attempts = { count: null, error: { message: "timeout" } };
    expect((await upload()).status).toBe(503);
    expect(hoisted.moderate).not.toHaveBeenCalled();
  });

  it("stoppar när försöket inte går att spara", async () => {
    hoisted.insertError = { message: "timeout" };
    expect((await upload()).status).toBe(503);
    expect(hoisted.moderate).not.toHaveBeenCalled();
  });
});
