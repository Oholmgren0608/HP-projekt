/**
 * Var allt hamnar i Sherpans bilder, utan något ritande. Webben
 * (`components/larare/drawing-card.tsx`) och iOS-appen ritar från samma mått.
 */
import {
  niceStep,
  type GeometryDrawing,
  type GraphDrawing,
  type NumberLineDrawing,
  type PartsDrawing,
  type Point,
} from "./drawings";

/** Bredden är 360 så att texten går att läsa även på en smal mobil. */
export const W = 360;
export const FONT = 14;
export const DASHES = [undefined, "9 5", "2 5", "12 4 2 4"];
export const fmt = (v: number) => String(Number(v.toPrecision(6))).replace(".", ",").replace("-", "−");
export const textWidth = (text: string, size = FONT) => text.length * size * 0.56;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// ---- Geometri ----

export function layoutGeometry(drawing: GeometryDrawing) {
  const { punkter, cirklar, strackor } = drawing;
  const xs = [...punkter.map((p) => p.x), ...cirklar.flatMap((k) => [k.mitt.x - k.radie, k.mitt.x + k.radie])];
  const ys = [...punkter.map((p) => p.y), ...cirklar.flatMap((k) => [k.mitt.y - k.radie, k.mitt.y + k.radie])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // Långa mått vid sidan av figuren behöver mer plats än hörnens namn.
  const padX = clamp(Math.max(...strackor.map((s) => textWidth(s.etikett)), 0) + 16, 32, 90);
  const padY = 32;
  const scale = Math.min((W - 2 * padX) / (x1 - x0 || 1), (270 - 2 * padY) / (y1 - y0 || 1));
  const height = (y1 - y0) * scale + 2 * padY;
  const left = (W - (x1 - x0) * scale) / 2;
  const at = (p: Point): Point => ({ x: left + (p.x - x0) * scale, y: padY + (y1 - p.y) * scale });
  const corners = punkter.map(at);
  const center = {
    x: corners.reduce((s, p) => s + p.x, 0) / corners.length,
    y: corners.reduce((s, p) => s + p.y, 0) / corners.length,
  };
  /** Punkten `by` pixlar från p, i riktning bort från figurens mitt. */
  const outward = (p: Point, by: number): Point => {
    const d = Math.hypot(p.x - center.x, p.y - center.y);
    return d < 1 ? { x: p.x - by * 0.7, y: p.y + by * 0.7 } : { x: p.x + ((p.x - center.x) / d) * by, y: p.y + ((p.y - center.y) / d) * by };
  };

  const lengths = placeLengths(
    strackor.map((s) => ({ a: at(s.fran), b: at(s.till), text: s.etikett })),
    punkter.flatMap((p, i) => (p.visa ? [{ ...outward(corners[i], 17), text: p.namn }] : [])),
    center,
  );

  return { height, scale, at, corners, outward, lengths };
}

type Placed = Point & { text: string };

/** Punkter tätt längs hela texten, så att ingen linje kan gå emellan dem. */
function probesOf(spot: Point, half: number): Point[] {
  const n = Math.max(2, Math.ceil(half / 4));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: spot.x - half + (2 * half * i) / n, y: spot.y }));
}

/** Avståndet från en punkt till en sträcka. */
function toSegment(p: Point, a: Point, b: Point): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 === 0 ? 0 : clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2, 0, 1);
  return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
}

/**
 * Lägger varje mått intill sin sträcka: helst mitt på utsidan, annars på den
 * plats där det är längst till andra linjer och texter.
 */
export function placeLengths(lines: { a: Point; b: Point; text: string }[], taken: Placed[], center: Point): Placed[] {
  const placed: Placed[] = [];
  lines.forEach((line, index) => {
    if (!line.text) return;
    const { a, b, text } = line;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
    const half = textWidth(text) / 2;
    const by = 13 + Math.abs(normal.x) * (half - 3);
    let best: { score: number; x: number; y: number } | null = null;
    for (const t of [0.5, 0.35, 0.65]) {
      for (const side of [1, -1]) {
        const mid = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        const spot = { x: mid.x + side * normal.x * by, y: mid.y + side * normal.y * by };
        const probes = probesOf(spot, half);
        const toLines = lines.flatMap((o, n) => (n === index ? [] : probes.map((p) => toSegment(p, o.a, o.b))));
        const toTexts = [...taken, ...placed].map((o) =>
          Math.max(Math.abs(o.x - spot.x) - half - textWidth(o.text) / 2, Math.abs(o.y - spot.y) - FONT) + 8,
        );
        const free = Math.min(12, ...toLines, ...toTexts);
        const outside = side * (normal.x * (mid.x - center.x) + normal.y * (mid.y - center.y)) >= 0;
        const score = free + (outside ? 1.5 : 0) + (t === 0.5 ? 1 : 0);
        if (!best || score > best.score) best = { score, ...spot };
      }
    }
    if (best) placed.push({ x: best.x, y: best.y, text });
  });
  return placed;
}

export function layoutAngle(corner: Point, legs: [Point, Point], right: boolean) {
  const unit = (p: Point) => {
    const d = Math.hypot(p.x - corner.x, p.y - corner.y);
    return { x: (p.x - corner.x) / d, y: (p.y - corner.y) / d, d };
  };
  const [u, v] = legs.map(unit);
  const angle = Math.acos(clamp(u.x * v.x + u.y * v.y, -1, 1));
  const bisector = { x: u.x + v.x, y: u.y + v.y };
  const size = Math.hypot(bisector.x, bisector.y);
  // Rak vinkel: bisektrisen är vinkelrät mot benen, rita uppåt.
  const dir = size < 0.01 ? { x: 0, y: -1 } : { x: bisector.x / size, y: bisector.y / size };
  const r = Math.min(right ? 12 : 24, u.d * 0.45, v.d * 0.45);
  const away = Math.min(clamp(13 / Math.sin(angle / 2), r + 14, 70), Math.max(u.d, v.d) * 0.8);
  const start = { x: corner.x + u.x * r, y: corner.y + u.y * r };
  const end = { x: corner.x + v.x * r, y: corner.y + v.y * r };
  const sweep = u.x * v.y - u.y * v.x > 0 ? 1 : 0;
  const d = right
    ? `M${start.x},${start.y} L${start.x + v.x * r},${start.y + v.y * r} L${end.x},${end.y}`
    : `M${start.x},${start.y} A${r},${r} 0 0 ${sweep} ${end.x},${end.y}`;
  return { d, x: corner.x + dir.x * away, y: corner.y + dir.y * away };
}

// ---- Graf ----

/** Lägger varje punkts namn i det hörn runt punkten där det är längst till linjer och andra texter. */
export function placePointLabels(points: Placed[], lines: [Point, Point][], texts: Placed[], height: number): Placed[] {
  const taken = [...texts];
  return points.map((p) => {
    const half = textWidth(p.text) / 2;
    const spots = [[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([sx, sy]) => {
      const x = clamp(p.x + sx * (half + 7), half + 4, W - half - 4);
      const y = clamp(p.y + sy * 14, 10, height - 10);
      const probes = probesOf({ x, y }, half);
      const free = Math.min(
        14,
        ...lines.map(([a, b]) => Math.min(...probes.map((q) => toSegment(q, a, b)))),
        ...taken.map((t) => Math.max(Math.abs(t.x - x) - half - textWidth(t.text) / 2, Math.abs(t.y - y) - FONT) + 8),
      );
      return { x, y, free };
    });
    const best = spots.reduce((b, c) => (c.free > b.free + 0.5 ? c : b));
    const placed = { x: best.x, y: best.y, text: p.text };
    if (p.text) taken.push(placed);
    return placed;
  });
}

function tickValues(min: number, max: number, step: number): number[] {
  const out: number[] = [];
  for (let n = Math.ceil(min / step - 1e-9); n * step <= max + step * 1e-9; n++) out.push(Number((n * step).toPrecision(10)));
  return out;
}

export function layoutGraph(drawing: GraphDrawing) {
  const H = 280;
  const pad = 14;
  const [x0, x1] = drawing.x;
  const [y0, y1] = drawing.y;
  const px = (v: number) => pad + ((v - x0) / (x1 - x0)) * (W - 2 * pad);
  const py = (v: number) => pad + ((y1 - v) / (y1 - y0)) * (H - 2 * pad);
  const xs = tickValues(x0, x1, niceStep(x1 - x0, 8));
  const ys = tickValues(y0, y1, niceStep(y1 - y0, 7));
  // Axlarna går genom origo när det syns, annars längs kanten.
  const axisX = px(clamp(0, x0, x1));
  const axisY = py(clamp(0, y0, y1));
  const yLabelsRight = axisX < pad + 26;
  const xLabelsAbove = axisY > H - pad - 14;

  const toPx = (p: Point): Point => ({ x: px(p.x), y: py(p.y) });
  const helpers = drawing.strackor.map((s) => {
    const [a, b] = [toPx(s.fran), toPx(s.till)];
    const vertical = Math.abs(a.x - b.x) < Math.abs(a.y - b.y);
    const w = textWidth(s.etikett) / 2;
    return {
      a,
      b,
      text: s.etikett,
      x: clamp((a.x + b.x) / 2 + (vertical ? w + 8 : 0), w + 4, W - w - 4),
      y: (a.y + b.y) / 2 + (vertical ? 0 : 13),
    };
  });
  const pointLabels = placePointLabels(
    drawing.punkter.map((p) => ({ ...toPx(p), text: p.etikett })),
    [
      ...drawing.kurvor.flatMap((k) => k.delar.flatMap((d) => d.slice(1).map((p, n) => [toPx(d[n]), toPx(p)] as [Point, Point]))),
      ...helpers.map((h) => [h.a, h.b] as [Point, Point]),
    ],
    [
      ...ys.map((v) => ({ x: axisX + (yLabelsRight ? 14 : -14), y: py(v), text: fmt(v) })),
      ...xs.map((v) => ({ x: px(v), y: axisY + (xLabelsAbove ? -10 : 11), text: fmt(v) })),
      ...helpers.filter((h) => h.text),
    ],
    H,
  );

  return { H, pad, px, py, xs, ys, axisX, axisY, yLabelsRight, xLabelsAbove, helpers, pointLabels };
}

// ---- Tallinje ----

/** Lägger etiketter på rader så att de inte skriver över varandra. */
export function stackLabels(items: { x: number; text: string }[]): number[] {
  const rowEnds: number[] = [];
  const rows = new Array<number>(items.length).fill(0);
  const order = items.map((_, i) => i).sort((a, b) => items[a].x - items[b].x);
  for (const i of order) {
    const half = textWidth(items[i].text) / 2 + 4;
    let row = rowEnds.findIndex((end) => end <= items[i].x - half);
    if (row < 0) row = rowEnds.length;
    rowEnds[row] = items[i].x + half;
    rows[i] = row;
  }
  return rows;
}

export function layoutNumberLine(drawing: NumberLineDrawing) {
  const { min, max, steg, punkter, intervall } = drawing;
  const pad = 26;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (W - 2 * pad);
  const inside = (cx: number, text: string) => clamp(cx, textWidth(text) / 2 + 2, W - textWidth(text) / 2 - 2);
  const labels = punkter.map((p) => ({ x: inside(x(p.varde), p.etikett), text: p.etikett }));
  const rows = stackLabels(labels);
  const labelHeight = punkter.some((p) => p.etikett) ? (Math.max(...rows) + 1) * 18 : 0;
  const line = 10 + intervall.length * 38 + labelHeight + 12;
  const ticks: number[] = [];
  for (let n = 0; min + n * steg <= max + steg * 1e-6; n++) ticks.push(Number((min + n * steg).toPrecision(10)));
  const widest = Math.max(...ticks.map((t) => textWidth(fmt(t), 12))) + 6;
  const needed = widest / (x(min + steg) - x(min));
  const every = [1, 2, 5, 10].find((n) => n >= needed) ?? 25;

  return { x, inside, labels, rows, line, ticks, every };
}

// ---- Delar ----

export function layoutParts(drawing: PartsDrawing) {
  const sums = drawing.rader.map((r) => r.delar.reduce((s, d) => s + d.varde, 0));
  const largest = Math.max(...sums);
  const pad = 2;
  const barH = 38;
  const rows = drawing.rader.map((rad, i) => {
    const width = (W - 2 * pad) * (drawing.gemensamSkala ? sums[i] / largest : 1);
    const parts = rad.delar.map((d, n) => {
      const before = rad.delar.slice(0, n).reduce((s, e) => s + e.varde, 0);
      return { ...d, x: pad + (before / sums[i]) * width, w: (d.varde / sums[i]) * width };
    });
    // Får inte all text plats i rutorna står den som en rad under i stället.
    const fits = parts.every((p) => textWidth(p.etikett) + 6 <= p.w);
    return { rad, parts, fits, below: fits ? "" : rad.delar.map((d) => d.etikett).filter(Boolean).join(" · ") };
  });

  return { barH, rows };
}
