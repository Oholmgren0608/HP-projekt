import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyUser = vi.fn<(token: string) => Promise<string | null>>();
const rpc = vi.fn();
const streamLarare = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  verifyUser: (token: string) => verifyUser(token),
  createAdminClient: () => ({ rpc }),
}));
vi.mock("@/lib/larare/claude", () => ({
  isLarareConfigured: () => true,
  streamLarare: (...args: unknown[]) => streamLarare(...args),
}));

const { POST } = await import("./route");

const body = { mode: "lektion", context: "", messages: [{ role: "user", content: "Hej" }] };

function request(init: { token?: string; body?: unknown } = {}) {
  return new Request("http://localhost/api/larare", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
    },
    body: JSON.stringify(init.body ?? body),
  });
}

beforeEach(() => {
  verifyUser.mockReset();
  rpc.mockReset();
  streamLarare.mockReset();
  streamLarare.mockImplementation(async function* () {
    yield { type: "text", text: "Hej!" };
  });
});

describe("POST /api/larare", () => {
  it("nekar anrop utan inloggning och anropar aldrig Claude", async () => {
    verifyUser.mockResolvedValue(null);
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
    expect(streamLarare).not.toHaveBeenCalled();
  });

  it("nekar en förfalskad token", async () => {
    verifyUser.mockResolvedValue(null);
    const res = await POST(request({ token: "påhittad" }));
    expect(res.status).toBe(401);
    expect(streamLarare).not.toHaveBeenCalled();
  });

  it("stoppar vid dagens tak utan att anropa Claude", async () => {
    verifyUser.mockResolvedValue("user-1");
    rpc.mockResolvedValue({ data: [{ tillatet: false, kvar: 0 }], error: null });
    const res = await POST(request({ token: "t" }));
    expect(res.status).toBe(429);
    expect(streamLarare).not.toHaveBeenCalled();
  });

  it("räknar taket för den inloggade användaren, inte för ett id i anropet", async () => {
    verifyUser.mockResolvedValue("user-1");
    rpc.mockResolvedValue({ data: [{ tillatet: true, kvar: 5 }], error: null });
    const res = await POST(request({ token: "t", body: { ...body, user_id: "user-2" } }));
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("larare_forbruka", expect.objectContaining({ p_user: "user-1" }));
    expect(await res.text()).toContain("Hej!");
  });

  it("validerar anropet innan taket räknas", async () => {
    verifyUser.mockResolvedValue("user-1");
    const res = await POST(request({ token: "t", body: { ...body, messages: [{ role: "system", content: "x" }] } }));
    expect(res.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("släpper inte igenom när räkningen i databasen misslyckas", async () => {
    verifyUser.mockResolvedValue("user-1");
    rpc.mockResolvedValue({ data: null, error: { message: "nere" } });
    const res = await POST(request({ token: "t" }));
    expect(res.status).toBe(503);
    expect(streamLarare).not.toHaveBeenCalled();
  });
});
