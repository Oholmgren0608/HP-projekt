import { describe, expect, it } from "vitest";
import { LIBRARY_TEXTS, libraryTextMinutes } from "./reading-library";

describe("läsbibliotekets tider", () => {
  it("följer textens längd", () => {
    const words = (n: number) => ({ body: [Array.from({ length: n }, () => "ord").join(" ")] });
    expect(libraryTextMinutes(words(100))).toBe(3);
    expect(libraryTextMinutes(words(780))).toBe(8);
  });

  it("lovar inte mer lästid än texterna ger", () => {
    for (const text of LIBRARY_TEXTS) {
      const count = text.body.join(" ").split(/\s+/).length;
      expect(libraryTextMinutes(text), text.id).toBeLessThanOrEqual(Math.ceil(count / 130) + 2);
    }
  });
});
