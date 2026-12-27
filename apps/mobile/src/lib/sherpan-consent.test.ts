import { MemStorage } from "@/test/sync-world";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { giveConsent, hasConsent, withdrawConsent } from "./sherpan-consent";

describe("godkännandet för Sherpan", () => {
  beforeEach(() => void vi.stubGlobal("localStorage", new MemStorage()));

  it("saknas tills eleven har sagt ja, och går att ta tillbaka", () => {
    expect(hasConsent("a")).toBe(false);
    giveConsent("a");
    expect(hasConsent("a")).toBe(true);
    withdrawConsent("a");
    expect(hasConsent("a")).toBe(false);
  });

  it("gäller bara kontot som gav det", () => {
    giveConsent("a");
    expect(hasConsent("b")).toBe(false);
  });
});
