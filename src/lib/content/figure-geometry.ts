/**
 * Beräkningarna bakom DTK-figurerna, utan något ritande. Webben
 * (`components/dtk-figure.tsx`) och iOS-appen ritar från samma mått.
 */
import type { RegionShape, SeriesData } from "./dtk-figures";

/** Svensk talformatering: decimalkomma, mellanslag som tusentalsavgränsare, riktigt minustecken. */
export function fmt(value: number, decimals = 0) {
  const [whole, fraction] = Math.abs(value).toFixed(decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${value < 0 ? "−" : ""}${grouped}${fraction ? `,${fraction}` : ""}`;
}

/** Decimaler på axeln: 0 för hela steg, 1 för 0,5 och så vidare. */
export const stepDecimals = (step: number) => (String(step).split(".")[1] ?? "").length;

export function ticks(min: number, max: number, step: number) {
  const out: number[] = [];
  for (let v = min; v <= max + 1e-9; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

/** Lodrät stapel med rundade hörn bara i den fria änden. */
export function roundedColumn(x: number, base: number, w: number, top: number) {
  const r = Math.min(3, Math.abs(base - top), w / 2);
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
}

/** Liggande stapel med rundade hörn bara i den fria änden. */
export function roundedBar(left: number, end: number, top: number, h: number) {
  const r = Math.min(3, end - left);
  return `M${left},${top} H${end - r} Q${end},${top} ${end},${top + r} V${top + h - r} Q${end},${top + h} ${end - r},${top + h} H${left} Z`;
}

/**
 * Ska linjediagrammets etikett stå under punkten? Med flera linjer hamnar den
 * på den sida där det är längst till nästa linje (eller till kanten), så att
 * närliggande värden inte skriver över varandra. Med en linje hamnar den
 * ovanför toppar och under dalar. Nära x-axeln skulle den krocka med
 * kategorinamnen.
 */
export function lineLabelBelow({
  series,
  si,
  i,
  y,
  floor,
}: {
  series: SeriesData[];
  si: number;
  i: number;
  y: (v: number) => number;
  floor: number;
}): boolean {
  const { values } = series[si];
  const v = values[i];
  if (y(v) + 16 > floor - 2) return false;
  if (series.length === 1) return v < ((values[i - 1] ?? v) + (values[i + 1] ?? v)) / 2;
  const others = series.map((o, oi) => ({ v: o.values[i], oi })).filter((o) => o.oi !== si);
  const isAbove = (o: { v: number; oi: number }) => o.v > v || (o.v === v && o.oi < si);
  const up = Math.min(y(v), ...others.filter(isAbove).map((o) => y(v) - y(o.v)));
  const down = Math.min(floor - y(v), ...others.filter((o) => !isAbove(o)).map((o) => y(o.v) - y(v)));
  return down > up;
}

/** Cirkeldiagrammets sektorer, från klockan 12 och medurs, med etikettens plats utanför. */
export function pieSlices<T extends { value: number }>(slices: T[], cx: number, cy: number, r: number) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const point = (angle: number, radius: number) => [
    cx + radius * Math.sin(angle),
    cy - radius * Math.cos(angle),
  ];
  return slices.map((slice, i) => {
    const start = slices.slice(0, i).reduce((sum, s) => sum + (s.value / total) * Math.PI * 2, 0);
    const angle = (slice.value / total) * Math.PI * 2;
    const [x1, y1] = point(start, r);
    const [x2, y2] = point(start + angle, r);
    const [lx, ly] = point(start + angle / 2, r + 14);
    return {
      slice,
      d: `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${angle > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`,
      lx,
      ly,
      right: Math.sin(start + angle / 2) >= 0,
    };
  });
}

/**
 * Kartans sex kommuner. Formerna delar hörn så att gränserna går ihop till
 * ett län; kartan är schematisk, inte skalenlig – arealen står i varje kommun.
 */
export const MAP_SHAPES: Record<RegionShape, { points: string; label: [number, number] }> = {
  nv: { points: "30,40 95,16 170,22 185,85 190,145 100,138 20,160 36,100", label: [102, 88] },
  n: { points: "170,22 250,42 322,34 305,95 310,165 250,172 190,145 185,85", label: [248, 100] },
  no: { points: "322,34 400,12 482,26 508,90 498,150 400,146 310,165 305,95", label: [408, 88] },
  sv: { points: "20,160 100,138 190,145 196,215 176,288 110,296 42,280 12,222", label: [104, 214] },
  s: { points: "190,145 250,172 310,165 318,220 334,276 255,268 176,288 196,215", label: [256, 222] },
  so: { points: "310,165 400,146 498,150 486,215 490,284 410,296 334,276 318,220", label: [410, 218] },
};
