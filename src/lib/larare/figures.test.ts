import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import bank from "@/lib/content/fallback-bank.json";
import type { ChoiceQuestion } from "@/lib/practice";
import { toolResultMessage } from "./conversation";
import { attachFigures, isFigurePath, MAX_FIGURES } from "./figures";
import { loadFigure } from "./load-figure";
import { practiceResult } from "./practice-pick";
import { validateLarareRequest } from "./request";
import type { LarareMessage } from "./types";

vi.mock("server-only", () => ({}));

const QUESTIONS = Object.values(bank).flat() as unknown as ChoiceQuestion[];
const FIGURE = "/uhr/hp-2012-10-27/p1-s16.webp";
const withFigure = (figur: unknown, id = "t"): LarareMessage =>
  ({ role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "Svar", figur }] }) as LarareMessage;
const request = (message: unknown) => ({ mode: "ovning", context: "", messages: [message] });

describe("figurer till Sherpan", () => {
  it("alla figurer i frågebanken går att skicka och finns som fil", () => {
    const paths = [...new Set(QUESTIONS.flatMap((q) => q.figureUrl ?? []))];
    expect(paths.length).toBeGreaterThan(300);
    expect(paths.filter((p) => !isFigurePath(p) || !existsSync(`public${p}`))).toEqual([]);
  });

  it("figuren följer med från frågan till det färdiga anropet", async () => {
    const question = QUESTIONS.find((q) => q.figureUrl === FIGURE)!;
    const result = practiceResult(question, { index: 0, sakerhet: 80 });
    const validated = validateLarareRequest(request(toolResultMessage([{ id: "t" }], { t: result })));
    if (!validated.ok) throw new Error(validated.error);
    const [message] = await attachFigures(validated.request.messages, loadFigure);
    const [block] = message.content as { content: { type: string; source?: { data: string } }[] }[];
    expect(block.content.map((c) => c.type)).toEqual(["text", "image"]);
    expect(Buffer.from(block.content[1].source!.data, "base64").subarray(8, 12).toString()).toBe("WEBP");
    expect(block).not.toHaveProperty("figur");
  });

  it.each([
    "https://example.com/bild.webp",
    "//example.com/uhr/hp-2012-10-27/p1-s16.webp",
    "/uhr/hp-2012-10-27/../../../.env.local",
    "/uhr/hp-2012-10-27/%2e%2e/x.webp",
    "/uhr/hp-2012-10-27/p1-s16.webp?x=1",
    "/uhr/hp-2012-10-27/p1-s16.webp\n",
    "/icon.svg",
    { url: FIGURE },
    null,
  ])("nekar en annan sökväg: %j", async (figur) => {
    expect(validateLarareRequest(request(withFigure(figur))).ok).toBe(false);
    expect(await loadFigure(figur as string)).toBeNull();
  });

  it("släpper inte igenom en bild som klienten själv skickar", () => {
    const image = { type: "image", source: { type: "base64", media_type: "image/webp", data: "AAAA" } };
    const message = { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: [image] }] };
    expect(validateLarareRequest(request(message)).ok).toBe(false);
  });

  it("samtalet fortsätter utan bild om figuren inte går att ladda", async () => {
    for (const load of [async () => null, async () => Promise.reject(new Error("nere"))]) {
      const [message] = await attachFigures([withFigure(FIGURE)], load);
      expect(JSON.stringify(message)).toContain("kan inte se den just nu");
      expect(JSON.stringify(message)).not.toContain('"image"');
    }
  });

  it("skickar bara de senaste figurerna och laddar samma figur en gång", async () => {
    const messages = Array.from({ length: MAX_FIGURES + 2 }, (_, i) => withFigure(FIGURE, `t${i}`));
    const load = vi.fn(async () => "AAAA");
    const out = await attachFigures(messages, load);
    const hasImage = out.map((m) => JSON.stringify(m).includes('"image"'));
    expect(hasImage).toEqual([false, false, ...Array(MAX_FIGURES).fill(true)]);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
