"use client";

import { memo, useId, type ReactNode } from "react";
import { DtkFigure } from "@/components/dtk-figure";
import {
  niceStep,
  parseDrawing,
  type DrawingToolName,
  type GeometryDrawing,
  type GraphDrawing,
  type NumberLineDrawing,
  type PartsDrawing,
  type Point,
} from "@/lib/larare/drawings";

/**
 * Sherpans bildförklaringar (verktygen rita_*). Allt ritas från kontrollerade
 * värden; inget från modellen når sidan som kod. Bredden är 360 så att texten
 * går att läsa även på en smal mobil.
 */
const W = 360;
const FONT = 14;
const COLORS = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)"];
const SWATCHES = ["bg-[var(--viz-1)]", "bg-[var(--viz-2)]", "bg-[var(--viz-3)]", "bg-[var(--viz-4)]"];
const DASHES = [undefined, "9 5", "2 5", "12 4 2 4"];
/** Kant i kortets färg runt text, så att den går att läsa ovanpå linjer. */
const halo = { stroke: "var(--card)", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;
const label = { fontSize: FONT, fill: "var(--ink)", textAnchor: "middle", dominantBaseline: "central", ...halo } as const;
const muted = { ...label, fontSize: 12, fill: "var(--ink-soft)" } as const;

const fmt = (v: number) => String(Number(v.toPrecision(6))).replace(".", ",").replace("-", "−");
const textWidth = (text: string, size = FONT) => text.length * size * 0.56;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** memo: samtalet ritas om för varje bit som strömmar in, men bilden är oförändrad. */
export const DrawingCard = memo(function DrawingCard({
  name,
  input,
}: {
  name: DrawingToolName;
  input: Record<string, unknown>;
}) {
  const drawing = parseDrawing(name, input);
  if ("error" in drawing) return null;
  if (drawing.typ === "diagram") {
    return (
      <div>
        <p className="sr-only">{drawing.beskrivning}</p>
        <div className="mx-auto max-w-md">
          <DtkFigure figure={drawing.figur} compact />
        </div>
      </div>
    );
  }
  return (
    <figure className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <div className="mx-auto max-w-md">
        {drawing.typ === "figur" ? <Geometry drawing={drawing} /> : null}
        {drawing.typ === "graf" ? <Graph drawing={drawing} /> : null}
        {drawing.typ === "tallinje" ? <NumberLine drawing={drawing} /> : null}
        {drawing.typ === "delar" ? <Parts drawing={drawing} /> : null}
      </div>
      <figcaption className="mt-3 text-center text-sm text-[var(--ink-soft)]">{drawing.titel}</figcaption>
    </figure>
  );
});

function Canvas({ height, text, children }: { height: number; text: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={text} className="h-auto w-full">
      {children}
    </svg>
  );
}

// ---------------------------------------------------------------------------

function Geometry({ drawing }: { drawing: GeometryDrawing }) {
  const { punkter, cirklar, strackor, vinklar, ytor } = drawing;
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
  const path = (points: Point[]) => points.map((p) => `${p.x},${p.y}`).join(" ");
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

  return (
    <Canvas height={height} text={drawing.beskrivning}>
      {ytor.map((y, i) => (
        <polygon key={i} points={path(y.horn.map(at))} fill={COLORS[i % 4]} fillOpacity={0.18} />
      ))}
      {cirklar.map((k, i) => {
        const m = at(k.mitt);
        return <circle key={i} cx={m.x} cy={m.y} r={k.radie * scale} fill="none" stroke="var(--ink)" strokeWidth={2} />;
      })}
      {strackor.map((s, i) => {
        const [a, b] = [at(s.fran), at(s.till)];
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={s.markerad ? "var(--brand)" : "var(--ink)"}
            strokeWidth={s.markerad ? 3.5 : 2}
            strokeDasharray={s.streckad ? "6 5" : undefined}
            strokeLinecap="round"
          />
        );
      })}
      {vinklar.map((v, i) => (
        <Angle key={i} corner={at(v.horn)} legs={[at(v.ben[0]), at(v.ben[1])]} text={v.etikett} right={v.rat} />
      ))}
      {ytor.map((y, i) => {
        const h = y.horn.map(at);
        const x = h.reduce((s, p) => s + p.x, 0) / h.length;
        return y.etikett ? (
          <text key={i} x={x} y={h.reduce((s, p) => s + p.y, 0) / h.length} {...label}>
            {y.etikett}
          </text>
        ) : null;
      })}
      {lengths.map((l, i) => (
        <text key={i} x={l.x} y={l.y} {...label}>
          {l.text}
        </text>
      ))}
      {punkter.map((p, i) => {
        if (!p.visa) return null;
        const c = corners[i];
        const t = outward(c, 17);
        return (
          <g key={p.namn}>
            <circle cx={c.x} cy={c.y} r={3} fill="var(--ink)" />
            <text x={t.x} y={t.y} {...label} fontWeight={600}>
              {p.namn}
            </text>
          </g>
        );
      })}
    </Canvas>
  );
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

function Angle({ corner, legs, text, right }: { corner: Point; legs: [Point, Point]; text: string; right: boolean }) {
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
  return (
    <g>
      <path d={d} fill="none" stroke="var(--brand)" strokeWidth={2} />
      {text && !(right && /^90/.test(text)) ? (
        <text x={corner.x + dir.x * away} y={corner.y + dir.y * away} {...label} fontSize={13}>
          {text}
        </text>
      ) : null}
    </g>
  );
}

// ---------------------------------------------------------------------------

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

function Graph({ drawing }: { drawing: GraphDrawing }) {
  const clip = useId();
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

  return (
    <>
      {drawing.kurvor.length > 0 ? (
        <ul className="mb-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-[var(--ink)]">
          {drawing.kurvor.map((k, i) => (
            <li key={i} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`inline-block h-1 w-4 rounded-full ${SWATCHES[i]}`} />
              {k.etikett}
            </li>
          ))}
        </ul>
      ) : null}
      <Canvas height={H} text={drawing.beskrivning}>
        <clipPath id={clip}>
          <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} />
        </clipPath>
        {xs.map((v) => (
          <line key={v} x1={px(v)} x2={px(v)} y1={pad} y2={H - pad} stroke="var(--line)" />
        ))}
        {ys.map((v) => (
          <line key={v} y1={py(v)} y2={py(v)} x1={pad} x2={W - pad} stroke="var(--line)" />
        ))}
        <line x1={axisX} x2={axisX} y1={pad} y2={H - pad} stroke="var(--ink-muted)" strokeWidth={1.5} />
        <line x1={pad} x2={W - pad} y1={axisY} y2={axisY} stroke="var(--ink-muted)" strokeWidth={1.5} />
        <g clipPath={`url(#${clip})`}>
          {drawing.kurvor.map((k, i) =>
            k.delar.map((d, n) => (
              <polyline
                key={`${i}-${n}`}
                points={d.map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={COLORS[i]}
                strokeWidth={2.5}
                strokeDasharray={DASHES[i]}
                strokeLinejoin="round"
              />
            )),
          )}
        </g>
        {xs.filter((v) => v !== 0).map((v) => (
          <text key={v} x={clamp(px(v), pad + 6, W - pad - 6)} y={axisY + (xLabelsAbove ? -10 : 11)} {...muted}>
            {fmt(v)}
          </text>
        ))}
        {ys.filter((v) => v !== 0).map((v) => (
          <text
            key={v}
            x={axisX + (yLabelsRight ? 5 : -5)}
            y={clamp(py(v), pad + 6, H - pad - 6)}
            {...muted}
            textAnchor={yLabelsRight ? "start" : "end"}
          >
            {fmt(v)}
          </text>
        ))}
        {helpers.map((h, i) => (
          <g key={i}>
            <line x1={h.a.x} y1={h.a.y} x2={h.b.x} y2={h.b.y} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 4" />
            {h.text ? (
              <text x={h.x} y={h.y} {...label}>
                {h.text}
              </text>
            ) : null}
          </g>
        ))}
        {drawing.punkter.map((p, i) => {
          const y = py(p.y);
          const spot = pointLabels[i];
          return (
            <g key={i}>
              <circle cx={px(p.x)} cy={y} r={5} fill="var(--ink)" stroke="var(--card)" strokeWidth={2} />
              <text x={spot.x} y={spot.y} {...label}>
                {p.etikett}
              </text>
            </g>
          );
        })}
      </Canvas>
    </>
  );
}

// ---------------------------------------------------------------------------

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

function NumberLine({ drawing }: { drawing: NumberLineDrawing }) {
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

  const End = ({ cx, cy, filled }: { cx: number; cy: number; filled: boolean }) => (
    <circle cx={cx} cy={cy} r={5.5} fill={filled ? "var(--brand)" : "var(--card)"} stroke="var(--brand)" strokeWidth={2.5} />
  );
  const Arrow = ({ cx, cy, dir }: { cx: number; cy: number; dir: 1 | -1 }) => (
    <path d={`M${cx - dir * 8},${cy - 6} L${cx},${cy} L${cx - dir * 8},${cy + 6}`} fill="none" stroke="var(--brand)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  );

  return (
    <Canvas height={line + 30} text={drawing.beskrivning}>
      <line x1={8} x2={W - 8} y1={line} y2={line} stroke="var(--ink)" strokeWidth={2} />
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={line - 5} y2={line + 5} stroke="var(--ink)" strokeWidth={1.5} />
          {i % every === 0 ? (
            <text x={x(t)} y={line + 18} {...muted}>
              {fmt(t)}
            </text>
          ) : null}
        </g>
      ))}
      {intervall.map((v, i) => {
        const y = 32 + i * 38;
        const a = v.fran === null ? 10 : x(v.fran);
        const b = v.till === null ? W - 10 : x(v.till);
        return (
          <g key={i}>
            {/* Hjälplinjer ner till talen på linjen */}
            {[v.fran, v.till].map((g, n) =>
              g === null ? null : <line key={n} x1={x(g)} x2={x(g)} y1={y} y2={line} stroke="var(--line-strong)" strokeDasharray="3 4" />,
            )}
            <line x1={a} x2={b} y1={y} y2={y} stroke="var(--brand)" strokeWidth={4} />
            {v.fran === null ? <Arrow cx={a} cy={y} dir={-1} /> : <End cx={a} cy={y} filled={v.franMed} />}
            {v.till === null ? <Arrow cx={b} cy={y} dir={1} /> : <End cx={b} cy={y} filled={v.tillMed} />}
            <text x={inside((a + b) / 2, v.etikett)} y={y - 16} {...label}>
              {v.etikett}
            </text>
          </g>
        );
      })}
      {punkter.map((p, i) => (
        <g key={i}>
          <End cx={x(p.varde)} cy={line} filled={p.ifylld} />
          <text x={labels[i].x} y={line - 18 - rows[i] * 18} {...label}>
            {p.etikett}
          </text>
        </g>
      ))}
    </Canvas>
  );
}

// ---------------------------------------------------------------------------

function Parts({ drawing }: { drawing: PartsDrawing }) {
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

  return (
    <div role="img" aria-label={drawing.beskrivning} className="space-y-4">
      {rows.map(({ rad, parts, fits, below }, i) => (
        <div key={i} aria-hidden>
          {rad.etikett ? <p className="mb-1.5 text-sm font-medium text-[var(--ink)]">{rad.etikett}</p> : null}
          <svg viewBox={`0 0 ${W} ${barH + 4}`} className="h-auto w-full">
            {parts.map((p, n) => (
              <g key={n}>
                <rect
                  x={p.x}
                  y={2}
                  width={p.w}
                  height={barH}
                  fill={p.markerad ? "var(--brand)" : "var(--mist)"}
                  stroke={p.markerad ? "var(--card)" : "var(--ink-muted)"}
                  strokeWidth={1.5}
                />
                {fits ? (
                  <text
                    x={p.x + p.w / 2}
                    y={2 + barH / 2}
                    fontSize={FONT}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={p.markerad ? "var(--card)" : "var(--ink)"}
                  >
                    {p.etikett}
                  </text>
                ) : null}
              </g>
            ))}
          </svg>
          {below ? <p className="mt-1 text-sm text-[var(--ink-soft)]">{below}</p> : null}
        </div>
      ))}
    </div>
  );
}
