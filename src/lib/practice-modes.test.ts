import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemStorage } from "@/test/sync-world";
import { loadPracticeModeSettings, PRACTICE_MODE_STORAGE_KEY } from "./practice-modes";

describe("övningens sparade inställningar", () => {
  let storage: MemStorage;
  beforeEach(() => {
    storage = new MemStorage();
    vi.stubGlobal("window", { localStorage: storage });
    vi.stubGlobal("localStorage", storage);
  });
  afterEach(() => vi.unstubAllGlobals());

  const load = (saved: object) => {
    storage.setItem(PRACTICE_MODE_STORAGE_KEY, JSON.stringify(saved));
    return loadPracticeModeSettings();
  };

  it("har timern av från början", () => {
    expect(loadPracticeModeSettings()).toEqual({ timed: false, reveal: "immediate" });
  });

  it("gör om en gammal tidsgräns till timer på", () => {
    expect(load({ timeLimit: "normal", reveal: "after" })).toEqual({ timed: true, reveal: "after" });
    expect(load({ timeLimit: "extended" }).timed).toBe(true);
    expect(load({ timeLimit: "off" }).timed).toBe(false);
  });

  it("låter det nya valet gälla före det gamla", () => {
    expect(load({ timed: false, timeLimit: "normal" }).timed).toBe(false);
  });
});
