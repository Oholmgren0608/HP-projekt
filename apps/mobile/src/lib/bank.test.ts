import { beforeEach, expect, it, vi } from "vitest";
import webBank from "@/lib/content/fallback-bank.json";
import { MemStorage } from "@/test/sync-world";
import { isUhrQuestionId as isUhr } from "@/lib/uhr";
import bank from "../../generated/bank.json";

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("localStorage", new MemStorage());
});



it("den inbyggda banken har alla egna frågor och inga från UHR", () => {
  const own = webBank.questions.filter((q) => !isUhr(q.id)).map((q) => q.id);
  expect(webBank.questions.some((q) => isUhr(q.id))).toBe(true);
  expect(bank.questions.map((q) => q.id).sort()).toEqual(own.sort());
});

it("UHR-frågor ur en sparad bank visas aldrig, varken verbala eller kvantitativa", async () => {
  const base = { prompt: "p", options: ["a", "b"], correctIndex: 0, explain: "e" };
  const uhrId = webBank.questions.find((q) => isUhr(q.id))!.id;
  const own = { ...base, id: "egen", kind: "ord" };
  vi.doMock("@/lib/content/bank-cache", () => ({
    readCacheValue: async () => ({
      fetchedAt: Date.now() + 1e9,
      reflect: [],
      questions: [own, { ...base, id: uhrId, kind: "xyz" }, { ...base, id: uhrId, kind: "ord" }],
    }),
    writeCacheValue: async () => true,
  }));
  const { loadQuestions } = await import("@/lib/content/questions-provider");
  expect((await loadQuestions()).questions.map((q) => q.id)).toEqual(["egen"]);
  vi.doUnmock("@/lib/content/bank-cache");
});

it("samma frö ger samma provpass varje gång", async () => {
  const { loadQuestions } = await import("@/lib/content/questions-provider");
  await loadQuestions();
  const { buildProvpass } = await import("@/lib/practice-modes");
  const all = { ord: 99, las: 99, mek: 99, elf: 99, xyz: 99, kva: 99, nog: 99, dtk: 99 };
  for (const block of ["verbal", "kvant"] as const) {
    const ids = buildProvpass(block, "provpass:42", all).map((q) => q.id);
    localStorage.clear();
    expect(ids).toHaveLength(40);
    expect(new Set(ids).size).toBe(40);
    expect(buildProvpass(block, "provpass:42", all).map((q) => q.id)).toEqual(ids);
  }
});

it("minnet av visade UHR-frågor ligger kvar när appen visar egna frågor", async () => {
  const uhrIds = webBank.questions.filter((q) => isUhr(q.id) && q.kind === "xyz").slice(0, 3).map((q) => q.id);
  expect(uhrIds).toHaveLength(3);
  const { SEEN_QUESTIONS_KEY, rememberShownQuestions } = await import("@/lib/practice");
  const { loadQuestions } = await import("@/lib/content/questions-provider");
  const { questions } = await loadQuestions();
  const shown = questions.find((q) => q.kind === "xyz")!;
  rememberShownQuestions([shown]);
  const saved = JSON.parse(localStorage.getItem(SEEN_QUESTIONS_KEY)!);
  localStorage.setItem(SEEN_QUESTIONS_KEY, JSON.stringify({ ...saved, xyz: [...uhrIds, "borttagen-fraga"] }));
  rememberShownQuestions([shown]);
  const after = localStorage.getItem(SEEN_QUESTIONS_KEY)!;
  for (const id of uhrIds) expect(after).toContain(id);
  expect(after).toContain(shown.id);
  expect(after).not.toContain("borttagen-fraga");
});
