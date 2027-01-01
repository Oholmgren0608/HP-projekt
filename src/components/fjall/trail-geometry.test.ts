import { describe, expect, it } from "vitest";
import { follow, markerGoal, pointAt, progressAt, trailPath, trailPoints, type Point } from "./trail-geometry";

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
  it("flyttar sig för varje pixel man skrollar, även mellan mätpunkterna", () => {
    const heights = [201, 202, 203, 204].map((y) => pointAt(samples, progressAt(samples, y))[1]);
    heights.forEach((height, i) => expect(height).toBeCloseTo(201 + i));
  });
  it("når ledens båda ändar", () => {
    expect(pointAt(samples, 0)).toEqual(samples[0]);
    expect(pointAt(samples, 1)).toEqual(samples.at(-1));
  });
});

describe("markörens mål när man skrollar", () => {
  // Lika långt mellan punkterna längs leden, men mellan 200 och 203 går den nästan vågrätt.
  const samples = [0, 100, 200, 201, 202, 203, 303, 403].map((y): Point => [0, y]);
  const stops = [0, 100, 403].map((y) => [y, progressAt(samples, y)] as const);
  const biggestStep = (lowest: number) => {
    const goals = Array.from({ length: 404 }, (_, y) => markerGoal(stops, y, lowest));
    return Math.max(...goals.slice(1).map((goal, i) => goal - goals[i]));
  };
  it("rusar inte genom kurvorna", () => {
    expect(progressAt(samples, 201) - progressAt(samples, 200)).toBeGreaterThan(0.1);
    expect(biggestStep(1000)).toBeLessThan(0.004);
  });
  it("är framme vid varje nod när läsaren är det", () => {
    for (const [height, progress] of stops) expect(markerGoal(stops, height, 1000)).toBeCloseTo(progress);
  });
  it("når toppen utan hopp när sidan tar slut före leden", () => {
    expect(markerGoal(stops, 300, 300)).toBe(1);
    expect(biggestStep(300)).toBeLessThan(0.006);
  });
  it("står på toppen när hela leden syns och sidan är slut", () => {
    expect(markerGoal(stops, -50, -50)).toBe(1);
    expect(markerGoal(stops, -50, 1000)).toBe(0);
  });
});

describe("markörens väg till nytt läge", () => {
  const walk = (hz: number, frames: number) =>
    Array.from({ length: frames }).reduce<number>((progress) => follow(progress, 1, 1000 / hz), 0);
  it("är lika snabb på 60 och 120 Hz", () => {
    expect(walk(60, 6)).toBeCloseTo(walk(120, 12), 5);
  });
  it("delar upp ett långt hopp, passerar aldrig målet och kommer fram", () => {
    expect(walk(60, 1)).toBeLessThan(0.25);
    expect(walk(60, 21)).toBeGreaterThan(0.99);
    expect(walk(60, 60)).toBe(1);
  });
});
