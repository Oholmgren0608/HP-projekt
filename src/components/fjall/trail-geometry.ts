/** Geometrin för leden på Översikten: ren matematik, utan DOM. */

export type Point = readonly [number, number];

/** Ett kort på leden, mätt från ledens överkant. */
export type StepBox = { top: number; height: number };

export type TrailInput = {
  width: number;
  /** Var leden börjar, under rubriken. */
  start: number;
  /** Var leden slutar, på toppen. */
  end: number;
  steps: readonly StepBox[];
  /** Smal vy: leden går i en egen kant till vänster om korten. */
  narrow: boolean;
};

/** Ledens x i den smala vyn: mitt i kortens vänstermarginal (72 px i fjall.css). */
const NARROW_X = 30;

/**
 * Punkterna leden går genom, uppifrån och ner, och vilka av dem som är kortens
 * noder. På breda skärmar slingrar den sig mellan korten.
 */
export function trailPoints({ width, start, end, steps, narrow }: TrailInput): { points: Point[]; nodes: number[] } {
  const center = width / 2;
  const nodes: number[] = [];

  if (narrow) {
    const points: Point[] = [[NARROW_X, start]];
    steps.forEach((step, i) => {
      const bend = i % 2 ? -10 : 10;
      points.push([NARROW_X, step.top + 34]);
      nodes.push(points.length - 1);
      points.push([NARROW_X + bend, step.top + 34 + step.height * 0.34]);
      points.push([NARROW_X - bend, step.top + 34 + step.height * 0.7]);
    });
    points.push([center, end]);
    return { points, nodes };
  }

  const swing = Math.min(150, width * 0.135);
  const middle = steps.map((step) => step.top + step.height / 2);
  const points: Point[] = [[center, start]];
  middle.forEach((y, i) => {
    const side = i % 2 ? -1 : 1;
    const next = middle[i + 1] ?? end;
    const gap = next - y;
    const straight = Math.min(96, gap * 0.27);
    points.push([center, y]);
    nodes.push(points.length - 1);
    points.push([center, y + straight]);
    if (i < middle.length - 1) {
      points.push([center + side * swing, y + gap * 0.46], [center - side * swing, y + gap * 0.6], [center, next - straight]);
    } else {
      points.push([center + side * swing * 0.7, y + gap * 0.62], [center, next]);
    }
  });
  return { points, nodes };
}

/** En mjuk kurva genom punkterna, med lodräta tangenter. */
export function trailPath(points: readonly Point[]): string {
  return points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const pull = (y - py) * (Math.abs(x - px) > 150 ? 0.95 : 0.5);
    return `${d} C${px} ${py + pull} ${x} ${y - pull} ${x} ${y}`;
  }, "");
}

/** Hur långt längs leden (0–1) höjden `y` ligger. `samples` är jämnt fördelade punkter längs leden. */
export function progressAt(samples: readonly Point[], y: number): number {
  if (samples.length < 2 || y <= samples[0][1]) return 0;
  const i = samples.findIndex((point) => point[1] >= y);
  if (i < 0) return 1;
  const above = samples[i - 1][1];
  return (i - 1 + (y - above) / (samples[i][1] - above)) / (samples.length - 1);
}

/** En hållpunkt på leden: dess höjd och hur långt längs leden (0–1) den ligger. */
export type Stop = readonly [height: number, progress: number];

/**
 * Hur långt längs leden markören ska stå när läsaren är vid höjden `y`. Farten är jämn mellan hållpunkterna: i kurvorna går
 * leden nästan vågrätt, så en markör som höll exakt läsarens höjd skulle rusa genom dem. `lowest` är den höjd där sidan tar
 * slut. Ligger den ovanför toppen går markören lite fortare hela vägen, så att den ändå kommer fram.
 */
export function markerGoal(stops: readonly Stop[], y: number, lowest: number): number {
  const start = stops[0][0];
  const end = stops[stops.length - 1][0];
  if (y >= Math.min(lowest, end)) return 1;
  if (y <= start) return 0;
  const height = start + (y - start) * Math.max(1, (end - start) / (lowest - start));
  const i = stops.findIndex((stop) => stop[0] > height);
  if (i < 0) return 1;
  const [above, from] = stops[i - 1];
  const [below, to] = stops[i];
  return from + ((to - from) * (height - above)) / (below - above);
}

/** Punkten vid `progress` (0–1), även mellan två mätpunkter. */
export function pointAt(samples: readonly Point[], progress: number): Point {
  const position = progress * (samples.length - 1);
  const i = Math.min(Math.floor(position), samples.length - 2);
  const [x, y] = samples[i];
  const [nextX, nextY] = samples[i + 1];
  return [x + (nextX - x) * (position - i), y + (nextY - y) * (position - i)];
}

/**
 * Nästa läge på väg mot `goal` efter `ms` millisekunder. Tiden styr farten, så att den är lika på 60 och 120 Hz, och efter
 * cirka en tredjedels sekund är markören framme.
 */
export function follow(current: number, goal: number, ms: number): number {
  const next = goal + (current - goal) * Math.exp(-ms / 70);
  return Math.abs(goal - next) < 0.0001 ? goal : next;
}
