import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Svg, { Circle, G, Line, Path, Polygon, Polyline } from "react-native-svg";
import type { DtkFigureData, FigurePart, SeriesData } from "@/lib/content/dtk-figures";
import {
  fmt,
  lineLabelBelow,
  MAP_SHAPES,
  pieSlices,
  roundedBar,
  roundedColumn,
  stepDecimals,
  ticks,
} from "@/lib/content/figure-geometry";
import type { Colors } from "~/theme/colors";
import { useTheme } from "~/theme/theme";
import { SvgText } from "./svg-text";
import { Txt } from "./ui";
import { Zoomable } from "./zoomable";

/**
 * Ritar en DTK-figur från samma data och mått som webbens
 * `components/dtk-figure.tsx`. Varje diagram har sin data som text för
 * VoiceOver.
 */

const W = 360;
const seriesColors = (c: Colors) => [c.viz1, c.viz2, c.viz3, c.viz4];
const classColors = (c: Colors) => [c.vizSeq1, c.vizSeq2, c.vizSeq3, c.vizSeq4, c.vizSeq5];

export function DtkFigure({ figure }: { figure: DtkFigureData }) {
  const { c } = useTheme();
  return (
    <View style={{ borderWidth: 2, borderColor: c.line, borderRadius: 18, backgroundColor: c.card, padding: 14, gap: 16 }}>
      <View style={{ gap: 4 }}>
        <Txt variant="bold">{figure.title}</Txt>
        {figure.intro ? (
          <Txt variant="small" tone="inkSoft">
            {figure.intro}
          </Txt>
        ) : null}
      </View>
      {figure.parts.map((part, i) => (
        <Part key={i} part={part} figureTitle={figure.title} />
      ))}
    </View>
  );
}

function Part({ part, figureTitle }: { part: FigurePart; figureTitle: string }) {
  const { c } = useTheme();
  const title = "title" in part && part.title ? part.title : figureTitle;
  switch (part.kind) {
    case "table":
      return (
        <Section title={part.title}>
          <Table head={part.head} rows={part.rows} totalRow={part.totalRow} />
        </Section>
      );
    case "columns":
    case "line":
    case "bars": {
      const H = part.kind === "bars" ? barsHeight(part.categories.length, part.series.length) : 230;
      return (
        <Section title={part.title}>
          <Legend series={part.series} />
          <Chart label={title} data={seriesText(part.categories, part.series, part.decimals)} ratio={H / W}>
            {part.kind === "bars" ? <HorizontalBars {...part} /> : <VerticalChart {...part} kind={part.kind} />}
          </Chart>
        </Section>
      );
    }
    case "pie":
      return (
        <Section title={part.title}>
          <Chart label={title} data={part.slices.map((s) => `${s.name}: ${fmt(s.value, part.decimals)} ${part.unit}`)} ratio={240 / W}>
            <Pie slices={part.slices} decimals={part.decimals} />
          </Chart>
        </Section>
      );
    case "map":
      return (
        <Section title={part.title}>
          <Chart
            label={title}
            data={part.regions.map((r) => `${r.name}: ${r.detail ? `${part.detailLabel ?? "Uppgift"} ${r.detail}, ` : ""}klass ${r.cls}`)}
            ratio={310 / 520}
          >
            <ChoroplethMap regions={part.regions} />
          </Chart>
          {part.classes.map((text, i) => (
            <View key={text} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View aria-hidden style={{ width: 20, height: 12, borderRadius: 3, backgroundColor: classColors(c)[i] }} />
              <Txt variant="small" tone="inkSoft" style={{ flex: 1 }}>
                Klass {i + 1}: {text}
              </Txt>
            </View>
          ))}
        </Section>
      );
    case "note":
      return (
        <Txt variant="small" tone="inkSoft">
          {part.text}
        </Txt>
      );
  }
}

const seriesText = (categories: string[], series: SeriesData[], decimals?: number) =>
  categories.map((cat, i) => `${cat}: ${series.map((s) => `${series.length > 1 ? `${s.name} ` : ""}${fmt(s.values[i], decimals)}`).join(", ")}`);

/** Diagrammet läses som ett element: titeln och sedan alla värden. */
function Chart({ label, data, ratio, children }: { label: string; data: string[]; ratio: number; children: ReactNode }) {
  return (
    <Zoomable label={label} ratio={ratio}>
      <View accessible role="img" aria-label={`${label}. ${data.join(". ")}`}>
        {children}
      </View>
    </Zoomable>
  );
}

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      {title ? <Txt variant="smallBold">{title}</Txt> : null}
      {children}
    </View>
  );
}

/** Bredd per kolumn efter den längsta cellen, så att kolumnerna står rakt under varandra. */
function columnWidths(head: string[], rows: string[][]): number[] {
  return head.map((cell, i) => {
    const words = cell.split(" ").map((w) => w.length);
    const longest = Math.max(...words, ...rows.map((r) => (r[i] ?? "").length));
    return Math.min(i === 0 ? 150 : 130, Math.max(56, longest * 8.4 + 18));
  });
}

function Table({ head, rows, totalRow }: { head: string[]; rows: string[][]; totalRow?: boolean }) {
  const { c } = useTheme();
  const widths = columnWidths(head, rows);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ paddingBottom: 8 }}>
      <View>
        <View aria-hidden style={{ flexDirection: "row", alignItems: "flex-end", borderBottomWidth: 2, borderColor: c.lineStrong }}>
          {head.map((cell, i) => (
            <Txt key={i} variant="smallBold" tone="inkSoft" style={{ width: widths[i], padding: 6, paddingLeft: i ? 6 : 0, textAlign: i ? "right" : "left" }}>
              {cell}
            </Txt>
          ))}
        </View>
        {rows.map((row, r) => {
          const total = totalRow && r === rows.length - 1;
          return (
            <View
              key={r}
              accessible
              aria-label={row.map((cell, i) => (i === 0 ? cell : `${head[i]} ${cell}`)).join(", ")}
              style={{ flexDirection: "row", borderTopWidth: total ? 2 : 0, borderBottomWidth: total ? 0 : 1, borderColor: total ? c.lineStrong : c.line }}
            >
              {row.map((cell, i) => (
                <Txt
                  key={i}
                  variant={total ? "smallBold" : "small"}
                  style={{ width: widths[i], padding: 6, paddingLeft: i ? 6 : 0, textAlign: i ? "right" : "left", fontVariant: ["tabular-nums"] }}
                >
                  {cell}
                </Txt>
              ))}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

function Legend({ series }: { series: SeriesData[] }) {
  const { c } = useTheme();
  if (series.length < 2) return null;
  return (
    <View aria-hidden style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 }}>
      {series.map((s, i) => (
        <View key={s.name} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: seriesColors(c)[i] }} />
          <Txt variant="small" tone="inkSoft">
            {s.name}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const canvas = (height: number, width = W) => ({ viewBox: `0 0 ${width} ${height}`, width: "100%", style: { aspectRatio: width / height } }) as const;

function VerticalChart({ kind, categories, series, axis, decimals }: {
  kind: "columns" | "line";
  categories: string[];
  series: SeriesData[];
  axis: { min?: number; max: number; step: number };
  decimals?: number;
}) {
  const { c } = useTheme();
  const colors = seriesColors(c);
  const H = 230;
  const pad = { top: 18, right: 8, bottom: 26, left: 40 };
  const plotH = H - pad.top - pad.bottom;
  const min = axis.min ?? 0;
  const y = (v: number) => pad.top + ((axis.max - v) / (axis.max - min)) * plotH;
  const slot = (W - pad.left - pad.right) / categories.length;
  const center = (i: number) => pad.left + (i + 0.5) * slot;
  const base = y(Math.max(min, 0));
  const gap = 2;
  const barW = Math.min(26, (slot * 0.72 - gap * (series.length - 1)) / series.length);
  const groupW = barW * series.length + gap * (series.length - 1);
  // Täta staplar: mindre siffror i stället för att de skriver över varandra.
  const widest = Math.max(...series.flatMap((s) => s.values.map((v) => fmt(v, decimals).length)));
  const valueSize = kind === "columns" ? Math.min(10.5, Math.max(6.5, (series.length > 1 ? barW + gap : slot) / (widest * 0.58))) : 10.5;

  return (
    <Svg {...canvas(H)}>
      {ticks(min, axis.max, axis.step).map((t) => (
        <G key={t}>
          <Line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? c.lineStrong : c.line} />
          <SvgText x={pad.left - 6} y={y(t)} size={11} fill={c.inkMuted} anchor="end" middle>
            {fmt(t, stepDecimals(axis.step))}
          </SvgText>
        </G>
      ))}
      {categories.map((cat, i) => (
        <SvgText key={cat} x={center(i)} y={H - 8} size={Math.min(11, Math.max(7, slot / (cat.length * 0.55)))} fill={c.inkMuted}>
          {cat}
        </SvgText>
      ))}
      {kind === "columns"
        ? series.map((s, si) =>
            s.values.map((v, i) => {
              const x = center(i) - groupW / 2 + si * (barW + gap);
              return (
                <G key={`${si}-${i}`}>
                  <Path d={roundedColumn(x, base, barW, y(v))} fill={colors[si]} />
                  <SvgText x={x + barW / 2} y={y(v) - 4} size={valueSize} fill={c.inkSoft}>
                    {fmt(v, decimals)}
                  </SvgText>
                </G>
              );
            }),
          )
        : series.map((s, si) => (
            <G key={s.name}>
              <Polyline points={s.values.map((v, i) => `${center(i)},${y(v)}`).join(" ")} fill="none" stroke={colors[si]} strokeWidth={2} strokeLinejoin="round" />
              {s.values.map((v, i) => {
                const below = lineLabelBelow({ series, si, i, y, floor: H - pad.bottom });
                return (
                  <G key={i}>
                    <Circle cx={center(i)} cy={y(v)} r={4} fill={colors[si]} stroke={c.card} strokeWidth={2} />
                    <SvgText x={center(i)} y={below ? y(v) + 16 : y(v) - 9} size={valueSize} fill={c.inkSoft}>
                      {fmt(v, decimals)}
                    </SvgText>
                  </G>
                );
              })}
            </G>
          ))}
    </Svg>
  );
}

const BAR = { h: 14, gap: 2, groupGap: 12, top: 6, bottom: 22 };
const rowHeight = (series: number) => series * BAR.h + (series - 1) * BAR.gap + BAR.groupGap;
const barsHeight = (categories: number, series: number) => BAR.top + categories * rowHeight(series) - BAR.groupGap + 8 + BAR.bottom;

function HorizontalBars({ categories, series, axis, decimals }: {
  categories: string[];
  series: SeriesData[];
  axis: { max: number; step: number };
  decimals?: number;
}) {
  const { c } = useTheme();
  const colors = seriesColors(c);
  const rowH = rowHeight(series.length);
  const H = barsHeight(categories.length, series.length);
  const left = 112;
  const x = (v: number) => left + (v / axis.max) * (W - left - 44);
  const axisY = H - BAR.bottom;
  return (
    <Svg {...canvas(H)}>
      {ticks(0, axis.max, axis.step).map((t) => (
        <G key={t}>
          <Line x1={x(t)} x2={x(t)} y1={BAR.top - 2} y2={axisY} stroke={t === 0 ? c.lineStrong : c.line} />
          <SvgText x={x(t)} y={axisY + 15} size={11} fill={c.inkMuted}>
            {fmt(t, stepDecimals(axis.step))}
          </SvgText>
        </G>
      ))}
      {categories.map((cat, i) => {
        const rowTop = BAR.top + i * rowH;
        return (
          <G key={cat}>
            <SvgText x={left - 8} y={rowTop + (rowH - BAR.groupGap) / 2} size={Math.min(12, (left - 10) / (cat.length * 0.55))} fill={c.ink} anchor="end" middle>
              {cat}
            </SvgText>
            {series.map((s, si) => {
              const top = rowTop + si * (BAR.h + BAR.gap);
              return (
                <G key={s.name}>
                  <Path d={roundedBar(left, x(s.values[i]), top, BAR.h)} fill={colors[si]} />
                  <SvgText x={x(s.values[i]) + 4} y={top + BAR.h / 2} size={10.5} fill={c.inkSoft} anchor="start" middle>
                    {fmt(s.values[i], decimals)}
                  </SvgText>
                </G>
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}

function Pie({ slices, decimals }: { slices: { name: string; value: number }[]; decimals?: number }) {
  const { c } = useTheme();
  const colors = seriesColors(c);
  return (
    <Svg {...canvas(240)}>
      {pieSlices(slices, W / 2, 120, 66).map(({ slice, d, lx, ly, right }, i) => (
        <G key={slice.name}>
          <Path d={d} fill={colors[i % 4]} stroke={c.card} strokeWidth={2} />
          <SvgText x={lx} y={ly} size={12} fill={c.ink} anchor={right ? "start" : "end"} middle>
            {`${slice.name}: ${fmt(slice.value, decimals)}`}
          </SvgText>
        </G>
      ))}
    </Svg>
  );
}

function ChoroplethMap({ regions }: { regions: Extract<FigurePart, { kind: "map" }>["regions"] }) {
  const { c } = useTheme();
  return (
    <Svg {...canvas(310, 520)}>
      {regions.map((r) => (
        <Polygon key={r.name} points={MAP_SHAPES[r.shape].points} fill={classColors(c)[r.cls - 1]} stroke={c.card} strokeWidth={2.5} strokeLinejoin="round" />
      ))}
      {regions.map((r) => {
        const [lx, ly] = MAP_SHAPES[r.shape].label;
        return (
          <G key={r.name}>
            <SvgText x={lx} y={ly - 2} size={16} fill={c.ink} bold halo={c.card}>
              {r.name}
            </SvgText>
            {r.detail ? (
              <SvgText x={lx} y={ly + 17} size={14.5} fill={c.ink} halo={c.card}>
                {r.detail}
              </SvgText>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
}
