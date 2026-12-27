import { memo, useId, type ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";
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
import {
  parseDrawing,
  type DrawingToolName,
  type GeometryDrawing,
  type GraphDrawing,
  type NumberLineDrawing,
  type PartsDrawing,
  type Point,
} from "@/lib/larare/drawings";
import { useTheme } from "~/theme/theme";
import { DtkFigure } from "./dtk-figure";
import { SvgText } from "./svg-text";
import { Card, Txt } from "./ui";
import { Zoomable } from "./zoomable";

/**
 * Sherpans bildförklaringar (verktygen rita_*). Allt ritas från värden som
 * `drawings.ts` har kontrollerat; inget från modellen visas som kod.
 */
export const DrawingCard = memo(function DrawingCard({ name, input }: { name: DrawingToolName; input: Record<string, unknown> }) {
  const drawing = parseDrawing(name, input);
  if ("error" in drawing) return null;
  if (drawing.typ === "diagram") return <DtkFigure figure={drawing.figur} />;
  return (
    <Card>
      {drawing.typ === "figur" ? <Geometry drawing={drawing} /> : null}
      {drawing.typ === "graf" ? <Graph drawing={drawing} /> : null}
      {drawing.typ === "tallinje" ? <NumberLine drawing={drawing} /> : null}
      {drawing.typ === "delar" ? <Parts drawing={drawing} /> : null}
      <Txt variant="small" tone="inkSoft" style={{ textAlign: "center" }}>
        {drawing.titel}
      </Txt>
    </Card>
  );
});

function Canvas({ height, text, title, children }: { height: number; text: string; title: string; children: ReactNode }) {
  return (
    <Zoomable label={title} ratio={height / W}>
      <View accessible role="img" aria-label={text}>
        <Svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ aspectRatio: W / height }}>
          {children}
        </Svg>
      </View>
    </Zoomable>
  );
}

/** Text ovanpå figuren, med en kant i kortets färg så att den går att läsa över linjer. */
function Label({ x, y, children, size = FONT, soft = false, bold, anchor }: { x: number; y: number; children: string; size?: number; soft?: boolean; bold?: boolean; anchor?: "start" | "end" }) {
  const { c } = useTheme();
  return children ? (
    <SvgText x={x} y={y} size={size} fill={soft ? c.inkSoft : c.ink} halo={c.card} middle bold={bold} anchor={anchor}>
      {children}
    </SvgText>
  ) : null;
}

const path = (points: Point[]) => points.map((p) => `${p.x},${p.y}`).join(" ");

function useSeries() {
  const { c } = useTheme();
  return [c.viz1, c.viz2, c.viz3, c.viz4];
}

function Geometry({ drawing }: { drawing: GeometryDrawing }) {
  const { c } = useTheme();
  const colors = useSeries();
  const { punkter, cirklar, strackor, vinklar, ytor } = drawing;
  const { height, scale, at, corners, outward, lengths } = layoutGeometry(drawing);
  return (
    <Canvas height={height} text={drawing.beskrivning} title={drawing.titel}>
      {ytor.map((y, i) => (
        <Polygon key={i} points={path(y.horn.map(at))} fill={colors[i % 4]} fillOpacity={0.18} />
      ))}
      {cirklar.map((k, i) => {
        const m = at(k.mitt);
        return <Circle key={i} cx={m.x} cy={m.y} r={k.radie * scale} fill="none" stroke={c.ink} strokeWidth={2} />;
      })}
      {strackor.map((s, i) => {
        const [a, b] = [at(s.fran), at(s.till)];
        return (
          <Line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={s.markerad ? c.brand : c.ink}
            strokeWidth={s.markerad ? 3.5 : 2}
            strokeDasharray={s.streckad ? "6 5" : undefined}
            strokeLinecap="round"
          />
        );
      })}
      {vinklar.map((v, i) => {
        const angle = layoutAngle(at(v.horn), [at(v.ben[0]), at(v.ben[1])], v.rat);
        return (
          <G key={i}>
            <Path d={angle.d} fill="none" stroke={c.brand} strokeWidth={2} />
            <Label x={angle.x} y={angle.y} size={13}>
              {v.rat && /^90/.test(v.etikett) ? "" : v.etikett}
            </Label>
          </G>
        );
      })}
      {ytor.map((y, i) => {
        const h = y.horn.map(at);
        return (
          <Label key={i} x={h.reduce((s, p) => s + p.x, 0) / h.length} y={h.reduce((s, p) => s + p.y, 0) / h.length}>
            {y.etikett}
          </Label>
        );
      })}
      {lengths.map((l, i) => (
        <Label key={i} x={l.x} y={l.y}>
          {l.text}
        </Label>
      ))}
      {punkter.map((p, i) => {
        if (!p.visa) return null;
        const spot = outward(corners[i], 17);
        return (
          <G key={p.namn}>
            <Circle cx={corners[i].x} cy={corners[i].y} r={3} fill={c.ink} />
            <Label x={spot.x} y={spot.y} bold>
              {p.namn}
            </Label>
          </G>
        );
      })}
    </Canvas>
  );
}

function Graph({ drawing }: { drawing: GraphDrawing }) {
  const { c } = useTheme();
  const colors = useSeries();
  const clip = `clip${useId().replace(/\W/g, "")}`;
  const { H, pad, px, py, xs, ys, axisX, axisY, yLabelsRight, xLabelsAbove, helpers, pointLabels } = layoutGraph(drawing);
  return (
    <>
      {drawing.kurvor.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 16, rowGap: 4 }}>
          {drawing.kurvor.map((k, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View aria-hidden style={{ width: 16, height: 4, borderRadius: 2, backgroundColor: colors[i] }} />
              <Txt variant="small">{k.etikett}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      <Canvas height={H} text={drawing.beskrivning} title={drawing.titel}>
        <Defs>
          <ClipPath id={clip}>
            <Rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} />
          </ClipPath>
        </Defs>
        {xs.map((v) => (
          <Line key={`x${v}`} x1={px(v)} x2={px(v)} y1={pad} y2={H - pad} stroke={c.line} />
        ))}
        {ys.map((v) => (
          <Line key={`y${v}`} y1={py(v)} y2={py(v)} x1={pad} x2={W - pad} stroke={c.line} />
        ))}
        <Line x1={axisX} x2={axisX} y1={pad} y2={H - pad} stroke={c.inkMuted} strokeWidth={1.5} />
        <Line x1={pad} x2={W - pad} y1={axisY} y2={axisY} stroke={c.inkMuted} strokeWidth={1.5} />
        <G clipPath={`url(#${clip})`}>
          {drawing.kurvor.map((k, i) =>
            k.delar.map((d, n) => (
              <Polyline
                key={`${i}-${n}`}
                points={d.map((p) => `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={colors[i]}
                strokeWidth={2.5}
                strokeDasharray={DASHES[i]}
                strokeLinejoin="round"
              />
            )),
          )}
        </G>
        {xs.filter((v) => v !== 0).map((v) => (
          <Label key={`tx${v}`} x={clamp(px(v), pad + 6, W - pad - 6)} y={axisY + (xLabelsAbove ? -10 : 11)} size={12} soft>
            {fmt(v)}
          </Label>
        ))}
        {ys.filter((v) => v !== 0).map((v) => (
          <Label key={`ty${v}`} x={axisX + (yLabelsRight ? 5 : -5)} y={clamp(py(v), pad + 6, H - pad - 6)} size={12} soft anchor={yLabelsRight ? "start" : "end"}>
            {fmt(v)}
          </Label>
        ))}
        {helpers.map((h, i) => (
          <G key={i}>
            <Line x1={h.a.x} y1={h.a.y} x2={h.b.x} y2={h.b.y} stroke={c.ink} strokeWidth={2} strokeDasharray="5 4" />
            <Label x={h.x} y={h.y}>
              {h.text}
            </Label>
          </G>
        ))}
        {drawing.punkter.map((p, i) => (
          <G key={i}>
            <Circle cx={px(p.x)} cy={py(p.y)} r={5} fill={c.ink} stroke={c.card} strokeWidth={2} />
            <Label x={pointLabels[i].x} y={pointLabels[i].y}>
              {p.etikett}
            </Label>
          </G>
        ))}
      </Canvas>
    </>
  );
}

function End({ cx, cy, filled }: { cx: number; cy: number; filled: boolean }) {
  const { c } = useTheme();
  return <Circle cx={cx} cy={cy} r={5.5} fill={filled ? c.brand : c.card} stroke={c.brand} strokeWidth={2.5} />;
}

function Arrow({ cx, cy, dir }: { cx: number; cy: number; dir: 1 | -1 }) {
  const { c } = useTheme();
  return (
    <Path
      d={`M${cx - dir * 8},${cy - 6} L${cx},${cy} L${cx - dir * 8},${cy + 6}`}
      fill="none"
      stroke={c.brand}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function NumberLine({ drawing }: { drawing: NumberLineDrawing }) {
  const { c } = useTheme();
  const { punkter, intervall } = drawing;
  const { x, inside, labels, rows, line, ticks, every } = layoutNumberLine(drawing);
  return (
    <Canvas height={line + 30} text={drawing.beskrivning} title={drawing.titel}>
      <Line x1={8} x2={W - 8} y1={line} y2={line} stroke={c.ink} strokeWidth={2} />
      {ticks.map((t, i) => (
        <G key={t}>
          <Line x1={x(t)} x2={x(t)} y1={line - 5} y2={line + 5} stroke={c.ink} strokeWidth={1.5} />
          <Label x={x(t)} y={line + 18} size={12} soft>
            {i % every === 0 ? fmt(t) : ""}
          </Label>
        </G>
      ))}
      {intervall.map((v, i) => {
        const y = 32 + i * 38;
        const a = v.fran === null ? 10 : x(v.fran);
        const b = v.till === null ? W - 10 : x(v.till);
        return (
          <G key={i}>
            {[v.fran, v.till].map((g, n) =>
              g === null ? null : <Line key={n} x1={x(g)} x2={x(g)} y1={y} y2={line} stroke={c.lineStrong} strokeDasharray="3 4" />,
            )}
            <Line x1={a} x2={b} y1={y} y2={y} stroke={c.brand} strokeWidth={4} />
            {v.fran === null ? <Arrow cx={a} cy={y} dir={-1} /> : <End cx={a} cy={y} filled={v.franMed} />}
            {v.till === null ? <Arrow cx={b} cy={y} dir={1} /> : <End cx={b} cy={y} filled={v.tillMed} />}
            <Label x={inside((a + b) / 2, v.etikett)} y={y - 16}>
              {v.etikett}
            </Label>
          </G>
        );
      })}
      {punkter.map((p, i) => (
        <G key={i}>
          <End cx={x(p.varde)} cy={line} filled={p.ifylld} />
          <Label x={labels[i].x} y={line - 18 - rows[i] * 18}>
            {p.etikett}
          </Label>
        </G>
      ))}
    </Canvas>
  );
}

function Parts({ drawing }: { drawing: PartsDrawing }) {
  const { c } = useTheme();
  const { barH, rows } = layoutParts(drawing);
  return (
    <View accessible role="img" aria-label={drawing.beskrivning} style={{ gap: 16 }}>
      {rows.map(({ rad, parts, fits, below }, i) => (
        <View key={i} style={{ gap: 4 }}>
          {rad.etikett ? <Txt variant="smallBold">{rad.etikett}</Txt> : null}
          <Svg viewBox={`0 0 ${W} ${barH + 4}`} width="100%" style={{ aspectRatio: W / (barH + 4) }}>
            {parts.map((p, n) => (
              <G key={n}>
                <Rect x={p.x} y={2} width={p.w} height={barH} fill={p.markerad ? c.brand : c.mist} stroke={p.markerad ? c.card : c.inkMuted} strokeWidth={1.5} />
                {fits && p.etikett ? (
                  <SvgText x={p.x + p.w / 2} y={2 + barH / 2} size={FONT} middle fill={p.markerad ? c.card : c.ink}>
                    {p.etikett}
                  </SvgText>
                ) : null}
              </G>
            ))}
          </Svg>
          {below ? (
            <Txt variant="small" tone="inkSoft">
              {below}
            </Txt>
          ) : null}
        </View>
      ))}
    </View>
  );
}
