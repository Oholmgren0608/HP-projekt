import { describe, expect, it } from "vitest";
import { paceText, paceVerdict } from "./practice-pace";

describe("snitt per fråga", () => {
  it("delar tiden på frågorna och jämför med delprovets tempo", () => {
    const verdict = paceVerdict(420_000, 10, ["ord"]);
    expect(verdict).toEqual({ secPerQ: 42, cap: 50, over: false });
    expect(paceText(verdict!)).toBe("Snitt 0:42 per fråga, provtempo 0:50");
  });

  it("säger till när snittet är långsammare än provtempot", () => {
    expect(paceVerdict(600_000, 10, ["ord"])?.over).toBe(true);
  });

  it("ger inget snitt utan uppmätt tid", () => {
    expect(paceVerdict(0, 10, ["ord"])).toBeNull();
  });
});
