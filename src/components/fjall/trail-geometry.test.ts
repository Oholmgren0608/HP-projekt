import { describe, expect, it } from "vitest";
import { progressAt, trailPath, trailPoints, type Point } from "./trail-geometry";

const steps = [0, 1, 2].map((i) => ({ top: 200 + i * 400, height: 260 }));
const input = { width: 1000, start: 60, end: 1500, steps };

describe("leden på Översikten", () => {
  it.each([false, true])("har en nod per kort och går från rubriken till toppen (smal: %s)", (narrow) => {
    const { points, nodes } = trailPoints({ ...input, narrow });
    expect(nodes).toHaveLength(steps.length);
    expect(points[0][1]).toBe(input.start);
    expect(points.at(-1)).toEqual([500, input.end]);
  });

  it.each([false, true])("går alltid nedåt, så att markören aldrig vänder (smal: %s)", (narrow) => {
    const ys = trailPoints({ ...input, narrow }).points.map((p) => p[1]);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
  });

  it("håller sig i kortens marginal på smala skärmar", () => {
    const { points } = trailPoints({ ...input, width: 360, narrow: true });
    for (const [x] of points.slice(0, -1)) {
      expect(x).toBeGreaterThan(10);
      expect(x).toBeLessThan(60);
    }
  });

  it("ritar en kurva genom alla punkter", () => {
    const { points } = trailPoints({ ...input, narrow: false });
    const d = trailPath(points);
    expect(d.startsWith("M500 60")).toBe(true);
    expect(d.match(/C/g)).toHaveLength(points.length - 1);
    expect(d).not.toContain("NaN");
  });
});

describe("markörens läge", () => {
  const samples: Point[] = [[0, 100], [0, 200], [0, 300], [0, 400], [0, 500]];
  it("står i början före leden och på toppen efter den", () => {
    expect(progressAt(samples, 0)).toBe(0);
    expect(progressAt(samples, 9999)).toBe(1);
  });
  it("följer höjden däremellan", () => {
    expect(progressAt(samples, 300)).toBe(0.5);
  });
  it("klarar en led som inte har mätts än", () => {
    expect(progressAt([], 300)).toBe(0);
  });
});
