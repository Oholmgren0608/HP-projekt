"use client";

import { memo, useId, type ReactNode } from "react";
import { DtkFigure } from "@/components/dtk-figure";
import {
  parseDrawing,
  type DrawingToolName,
  type GeometryDrawing,
  type GraphDrawing,
  type NumberLineDrawing,
  type PartsDrawing,
  type Point,
} from "@/lib/larare/drawings";
import {
  clamp,
  DASHES,
  fmt,
  FONT,
  layoutAngle,
  layoutGeometry,
  layoutGraph,
  layoutNumberLine,
  layoutParts,
  W,
} from "@/lib/larare/drawing-layout";

/**
 * Sherpans bildförklaringar (verktygen rita_*). Allt ritas från kontrollerade
 * värden; inget från modellen når sidan som kod. Måtten räknas ut i
 * `lib/larare/drawing-layout.ts`, som iOS-appen också använder.
 */
const COLORS = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)", "var(--viz-4)"];
const SWATCHES = ["bg-[var(--viz-1)]", "bg-[var(--viz-2)]", "bg-[var(--viz-3)]", "bg-[var(--viz-4)]"];
/** Kant i kortets färg runt text, så att den går att läsa ovanpå linjer. */
const halo = { stroke: "var(--card)", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;
const label = { fontSize: FONT, fill: "var(--ink)", textAnchor: "middle", dominantBaseline: "central", ...halo } as const;
const muted = { ...label, fontSize: 12, fill: "var(--ink-soft)" } as const;

const path = (points: Point[]) => points.map((p) => `${p.x},${p.y}`).join(" ");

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
  const { height, scale, at, corners, outward, lengths } = layoutGeometry(drawing);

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

function Angle({ corner, legs, text, right }: { corner: Point; legs: [Point, Point]; text: string; right: boolean }) {
  const { d, x, y } = layoutAngle(corner, legs, right);
  return (
    <g>
      <path d={d} fill="none" stroke="var(--brand)" strokeWidth={2} />
      {text && !(right && /^90/.test(text)) ? (
        <text x={x} y={y} {...label} fontSize={13}>
          {text}
        </text>
      ) : null}
    </g>
  );
}

// ---------------------------------------------------------------------------

function Graph({ drawing }: { drawing: GraphDrawing }) {
  const clip = useId();
  const { H, pad, px, py, xs, ys, axisX, axisY, yLabelsRight, xLabelsAbove, helpers, pointLabels } = layoutGraph(drawing);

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

function NumberLine({ drawing }: { drawing: NumberLineDrawing }) {
  const { punkter, intervall } = drawing;
  const { x, inside, labels, rows, line, ticks, every } = layoutNumberLine(drawing);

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
  const { barH, rows } = layoutParts(drawing);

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
