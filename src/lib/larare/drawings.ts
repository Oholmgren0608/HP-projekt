import type { DtkFigureData } from "@/lib/content/dtk-figures";
import { compileExpression, ExpressionError } from "./expression";

/**
 * Sherpans bildförklaringar. Läraren skickar värden, aldrig kod eller SVG, och
 * appen räknar ut var allt hamnar. Här kontrolleras värdena: en figur vars mått
 * inte går ihop nekas med en förklaring, så att läraren kan rätta den.
 */

export const DRAWING_TOOL_NAMES = ["rita_figur", "rita_graf", "rita_tallinje", "rita_delar", "rita_diagram"] as const;
export type DrawingToolName = (typeof DRAWING_TOOL_NAMES)[number];

type Common = { titel: string; beskrivning: string };
export type Point = { x: number; y: number };

export type GeometryDrawing = Common & {
  typ: "figur";
  punkter: (Point & { namn: string; visa: boolean })[];
  ytor: { horn: Point[]; etikett: string }[];
  strackor: { fran: Point; till: Point; etikett: string; streckad: boolean; markerad: boolean }[];
  cirklar: { mitt: Point; radie: number }[];
  vinklar: { horn: Point; ben: [Point, Point]; etikett: string; rat: boolean }[];
};
export type GraphDrawing = Common & {
  typ: "graf";
  x: [number, number];
  y: [number, number];
  /** Varje kurva är ett antal obrutna delar, redan uträknade. */
  kurvor: { etikett: string; delar: Point[][] }[];
  punkter: (Point & { etikett: string })[];
  strackor: { fran: Point; till: Point; etikett: string }[];
};
export type NumberLineDrawing = Common & {
  typ: "tallinje";
  min: number;
  max: number;
  steg: number;
  punkter: { varde: number; etikett: string; ifylld: boolean }[];
  /** null = fortsätter utanför tallinjen. */
  intervall: { fran: number | null; till: number | null; franMed: boolean; tillMed: boolean; etikett: string }[];
};
export type PartsDrawing = Common & {
  typ: "delar";
  gemensamSkala: boolean;
  rader: { etikett: string; delar: { varde: number; etikett: string; markerad: boolean }[] }[];
};
export type ChartDrawing = Common & { typ: "diagram"; figur: DtkFigureData };

export type Drawing = GeometryDrawing | GraphDrawing | NumberLineDrawing | PartsDrawing | ChartDrawing;

export class DrawingError extends Error {}
const fail = (message: string): never => {
  throw new DrawingError(message);
};

// ---------------------------------------------------------------------------
// Läsa indata
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;

function num(v: unknown, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 1e9) return fail(`${what} måste vara ett tal.`);
  return v;
}
function str(v: unknown, max = 60): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
function list(v: unknown, what: string, max: number, min = 0): Raw[] {
  const items = v === undefined || v === null ? [] : v;
  if (!Array.isArray(items) || items.some((i) => typeof i !== "object" || i === null)) {
    return fail(`${what} måste vara en lista.`);
  }
  if (items.length < min) return fail(`${what} behöver minst ${min}.`);
  if (items.length > max) return fail(`${what} får ha högst ${max}.`);
  return items as Raw[];
}
const show = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",").replace("-", "−");

// ---------------------------------------------------------------------------
// Geometrisk figur
// ---------------------------------------------------------------------------

/** Måttet i en etikett: "5", "2,5 cm", "r = 4", "3√2", "√5". Annat ("x", "2a") ger null. */
export function measureOf(label: string): number | null {
  const m = /^(?:[a-zåäö]\s*=\s*)?(\d+(?:[.,]\d+)?)?\s*(?:√\s*\(?(\d+(?:[.,]\d+)?)\)?)?\s*(?:mm|cm|dm|m|km|l\.?e\.?|°|grader)?$/i.exec(
    label.trim(),
  );
  if (!m || (!m[1] && !m[2])) return null;
  const n = (s: string | undefined) => (s ? Number(s.replace(",", ".")) : 1);
  return n(m[1]) * (m[2] ? Math.sqrt(n(m[2])) : 1);
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function angleBetween(corner: Point, a: Point, b: Point): number {
  const d = Math.abs(Math.atan2(a.y - corner.y, a.x - corner.x) - Math.atan2(b.y - corner.y, b.x - corner.x));
  return (Math.min(d, 2 * Math.PI - d) * 180) / Math.PI;
}

/** Så mycket får ett utskrivet mått skilja sig från ritningen. */
const LENGTH_TOLERANCE = 0.04;
const ANGLE_TOLERANCE = 2;

function parseGeometry(i: Raw, common: Common): GeometryDrawing {
  const punkter = list(i.punkter, "punkter", 20, 1).map((p) => ({
    namn: str(p.namn, 8) || fail("Varje punkt behöver ett namn."),
    x: num(p.x, "Punktens x"),
    y: num(p.y, "Punktens y"),
    visa: p.visa_namn !== false,
  }));
  const byName = new Map(punkter.map((p) => [p.namn, p]));
  if (byName.size !== punkter.length) fail("Två punkter har samma namn.");
  const at = (name: unknown): Point => byName.get(str(name, 8)) ?? fail(`Punkten "${str(name, 8)}" finns inte i punkter.`);

  // Alla utskrivna längder ska ha samma skala i förhållande till ritningen.
  const measured: { what: string; label: number; drawn: number }[] = [];
  const strackor = list(i.strackor, "strackor", 30).map((s) => {
    const fran = at(s.fran);
    const till = at(s.till);
    const what = `${str(s.fran, 8)}${str(s.till, 8)}`;
    if (dist(fran, till) === 0) fail(`Sträckan ${what} har längden 0.`);
    const etikett = str(s.etikett, 24);
    const label = etikett.includes("°") ? null : measureOf(etikett);
    if (label !== null) measured.push({ what, label, drawn: dist(fran, till) });
    return { fran, till, etikett, streckad: s.streckad === true, markerad: s.markerad === true };
  });
  const cirklar = list(i.cirklar, "cirklar", 6).map((k) => {
    const radie = num(k.radie, "Cirkelns radie");
    if (radie <= 0) fail("Cirkelns radie måste vara större än 0.");
    return { mitt: at(k.mitt), radie };
  });
  if (measured.length > 1) {
    const scales = measured.map((m) => m.label / m.drawn).sort((a, b) => a - b);
    const scale = scales[Math.floor(scales.length / 2)];
    const wrong = measured.filter((m) => Math.abs(m.label / (m.drawn * scale) - 1) > LENGTH_TOLERANCE);
    if (wrong.length > 0) {
      fail(
        `Måtten går inte ihop med punkternas lägen: ${wrong
          .map((m) => `${m.what} är märkt ${show(m.label)} men blir ${show(m.drawn * scale)} i figurens skala`)
          .join("; ")}. Rätta koordinaterna eller måtten.`,
      );
    }
  }

  const vinklar = list(i.vinklar, "vinklar", 12).map((v) => {
    const horn = at(v.horn);
    const ben: [Point, Point] = [at(v.ben1), at(v.ben2)];
    if (dist(horn, ben[0]) === 0 || dist(horn, ben[1]) === 0) fail("En vinkel behöver tre olika punkter.");
    const etikett = str(v.etikett, 16);
    const rat = v.ratvinklig === true;
    const drawn = angleBetween(horn, ...ben);
    const label = rat ? 90 : /°|grader/i.test(etikett) ? measureOf(etikett) : null;
    if (label !== null && Math.abs(label - drawn) > ANGLE_TOLERANCE) {
      fail(`Vinkeln vid ${str(v.horn, 8)} är märkt ${show(label)}° men blir ${show(drawn)}° i figuren. Rätta koordinaterna.`);
    }
    return { horn, ben, etikett, rat };
  });
  const ytor = list(i.ytor, "ytor", 8).map((y) => {
    if (!Array.isArray(y.horn) || y.horn.length < 3 || y.horn.length > 12) fail("En yta behöver 3–12 hörn.");
    const horn = (y.horn as unknown[]).map(at);
    const area = horn.reduce((sum, p, n) => {
      const q = horn[(n + 1) % horn.length];
      return sum + p.x * q.y - q.x * p.y;
    }, 0);
    if (Math.abs(area) < 1e-9) fail("Ytans hörn ligger på en rät linje.");
    return { horn, etikett: str(y.etikett, 24) };
  });
  if (strackor.length + cirklar.length + ytor.length === 0) fail("Figuren är tom: lägg till sträckor, ytor eller cirklar.");
  return { ...common, typ: "figur", punkter, strackor, cirklar, vinklar, ytor };
}

// ---------------------------------------------------------------------------
// Koordinatsystem
// ---------------------------------------------------------------------------

const SAMPLES = 240;

/** Räknar ut kurvan och delar den där den saknar värde eller hoppar förbi en asymptot. */
export function sampleCurve(f: (x: number) => number, [x0, x1]: [number, number], [y0, y1]: [number, number]): Point[][] {
  const height = y1 - y0;
  const parts: Point[][] = [];
  let part: Point[] = [];
  const end = () => {
    if (part.length > 1) parts.push(part);
    part = [];
  };
  for (let n = 0; n <= SAMPLES; n++) {
    const x = x0 + ((x1 - x0) * n) / SAMPLES;
    const y = f(x);
    // En bit utanför rutan behövs för att linjen ska gå ända till kanten.
    if (!Number.isFinite(y) || y > y1 + 20 * height || y < y0 - 20 * height) {
      end();
      continue;
    }
    const prev = part[part.length - 1];
    if (prev && ((prev.y > y1 && y < y0) || (prev.y < y0 && y > y1))) {
      const mid = f((prev.x + x) / 2);
      const between = mid >= Math.min(prev.y, y) && mid <= Math.max(prev.y, y);
      if (!between) end();
    }
    part.push({ x, y });
  }
  end();
  return parts;
}

function range(min: unknown, max: unknown, what: string): [number, number] {
  const a = num(min, `${what}_min`);
  const b = num(max, `${what}_max`);
  if (b - a < 1e-6) fail(`${what}_max måste vara större än ${what}_min.`);
  return [a, b];
}

function parseGraph(i: Raw, common: Common): GraphDrawing {
  const x = range(i.x_min, i.x_max, "x");
  const y = range(i.y_min, i.y_max, "y");
  const inside = (p: Point) => p.x >= x[0] && p.x <= x[1] && p.y >= y[0] && p.y <= y[1];
  const functions = list(i.funktioner, "funktioner", 4).map((k) => {
    const uttryck = str(k.uttryck, 200);
    const f = compileExpression(uttryck);
    const delar = sampleCurve(f, x, y);
    if (!delar.some((d) => d.some(inside))) fail(`Kurvan ${uttryck} syns inte i det valda området.`);
    return { f, uttryck, etikett: str(k.etikett, 40) || `y = ${uttryck}`, delar };
  });
  const punkter = list(i.punkter, "punkter", 12).map((p) => {
    const px = num(p.x, "Punktens x");
    let py: number;
    if (p.pa_funktion === null || p.pa_funktion === undefined) {
      py = num(p.y, "Punktens y");
    } else {
      const on = functions[num(p.pa_funktion, "pa_funktion")] ?? fail("pa_funktion pekar på en funktion som inte finns.");
      py = on.f(px);
      if (!Number.isFinite(py)) fail(`${on.uttryck} har inget värde för x = ${show(px)}.`);
      if (typeof p.y === "number" && Math.abs(p.y - py) > (y[1] - y[0]) * 0.01) {
        fail(`Punkten (${show(px)}; ${show(p.y)}) ligger inte på ${on.uttryck}, som är ${show(py)} där.`);
      }
    }
    const point = { x: px, y: py, etikett: str(p.etikett, 24) };
    if (!inside(point)) fail(`Punkten (${show(px)}; ${show(py)}) ligger utanför det valda området.`);
    return point;
  });
  const strackor = list(i.strackor, "strackor", 12).map((s) => {
    const fran = { x: num(s.x1, "x1"), y: num(s.y1, "y1") };
    const till = { x: num(s.x2, "x2"), y: num(s.y2, "y2") };
    if (!inside(fran) || !inside(till)) fail("En sträcka ligger utanför det valda området.");
    return { fran, till, etikett: str(s.etikett, 24) };
  });
  if (functions.length + punkter.length + strackor.length === 0) fail("Koordinatsystemet är tomt.");
  return { ...common, typ: "graf", x, y, kurvor: functions.map(({ etikett, delar }) => ({ etikett, delar })), punkter, strackor };
}

// ---------------------------------------------------------------------------
// Tallinje
// ---------------------------------------------------------------------------

function parseNumberLine(i: Raw, common: Common): NumberLineDrawing {
  const [min, max] = range(i.min, i.max, "tallinjen");
  const steg = num(i.steg, "steg");
  if (steg <= 0 || (max - min) / steg > 24) fail("steg måste vara större än 0 och ge högst 24 streck.");
  const inside = (v: number, what: string) => {
    if (v < min || v > max) fail(`${what} ${show(v)} ligger utanför tallinjen.`);
    return v;
  };
  const punkter = list(i.punkter, "punkter", 10).map((p) => ({
    varde: inside(num(p.varde, "Punktens värde"), "Punkten"),
    etikett: str(p.etikett, 24),
    ifylld: p.ifylld !== false,
  }));
  const intervall = list(i.intervall, "intervall", 4).map((v) => {
    const fran = v.fran === null || v.fran === undefined ? null : inside(num(v.fran, "fran"), "Gränsen");
    const till = v.till === null || v.till === undefined ? null : inside(num(v.till, "till"), "Gränsen");
    if (fran !== null && till !== null && fran >= till) fail("Intervallets fran måste vara mindre än till.");
    return { fran, till, franMed: v.fran_med === true, tillMed: v.till_med === true, etikett: str(v.etikett, 40) };
  });
  if (punkter.length + intervall.length === 0) fail("Tallinjen är tom: lägg till en punkt eller ett intervall.");
  return { ...common, typ: "tallinje", min, max, steg, punkter, intervall };
}

// ---------------------------------------------------------------------------
// Delar (bråk, procent, förhållanden)
// ---------------------------------------------------------------------------

function parseParts(i: Raw, common: Common): PartsDrawing {
  const rader = list(i.rader, "rader", 5, 1).map((r) => ({
    etikett: str(r.etikett),
    delar: list(r.delar, "delar", 24, 1).map((d) => {
      const varde = num(d.varde, "Delens värde");
      if (varde <= 0) fail("Varje del måste vara större än 0.");
      return { varde, etikett: str(d.etikett, 24), markerad: d.markerad === true };
    }),
  }));
  return { ...common, typ: "delar", rader, gemensamSkala: i.gemensam_skala === true };
}

// ---------------------------------------------------------------------------
// Tabell och diagram: ritas av samma komponent som DTK-frågornas figurer
// ---------------------------------------------------------------------------

/** Jämnt steg (1, 2 eller 5 gånger en tiopotens) som ger ungefär `count` steg. */
export function niceStep(span: number, count: number): number {
  const rough = span / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const factor = [1, 2, 5, 10].find((f) => f * power >= rough * 0.999) ?? 10;
  return Number((factor * power).toPrecision(6));
}

const decimalsOf = (v: number) => (String(Math.round(v * 100) / 100).split(".")[1] ?? "").length;

function parseChart(i: Raw, common: Common): ChartDrawing {
  const kategorier = Array.isArray(i.kategorier) ? i.kategorier.map((k) => str(k, 30)) : [];
  if (kategorier.length < 1 || kategorier.length > 12 || kategorier.some((k) => !k)) fail("kategorier behöver 1–12 namn.");
  if (new Set(kategorier).size !== kategorier.length) fail("Två kategorier har samma namn.");
  const serier = list(i.serier, "serier", i.diagramtyp === "tabell" ? 6 : 4, 1).map((s) => {
    const varden = Array.isArray(s.varden) ? s.varden : [];
    if (varden.length !== kategorier.length) {
      fail(`Serien "${str(s.namn, 30)}" har ${varden.length} värden men det finns ${kategorier.length} kategorier.`);
    }
    return { namn: str(s.namn, 30), varden };
  });
  if (new Set(serier.map((s) => s.namn)).size !== serier.length) fail("Två serier har samma namn.");
  const enhet = str(i.enhet, 30);
  const base = { title: common.titel };

  if (i.diagramtyp === "tabell") {
    const cell = (v: unknown) => (typeof v === "number" ? show(v) : str(v, 30));
    const head = [str(i.kategorirubrik, 30), ...serier.map((s) => s.namn)];
    const rows = kategorier.map((k, n) => [k, ...serier.map((s) => cell(s.varden[n]))]);
    return { ...common, typ: "diagram", figur: { ...base, intro: enhet, parts: [{ kind: "table", title: "", head, rows }] } };
  }

  const series = serier.map((s) => ({ name: s.namn, values: s.varden.map((v) => num(v, `Värdena i "${s.namn}"`)) }));
  const values = series.flatMap((s) => s.values);
  const decimals = Math.max(...values.map(decimalsOf));

  if (i.diagramtyp === "cirkel") {
    if (series.length !== 1 || kategorier.length > 4) fail("Ett cirkeldiagram har en serie och högst 4 delar.");
    if (values.some((v) => v <= 0)) fail("Delarna i ett cirkeldiagram måste vara större än 0.");
    const sum = values.reduce((a, b) => a + b, 0);
    if (/procent|%/i.test(enhet) && Math.abs(sum - 100) > 1) fail(`Delarna blir ${show(sum)} procent, inte 100.`);
    if (kategorier.some((k) => k.length > 12)) fail("Korta namnen i cirkeldiagrammet till högst 12 tecken.");
    const slices = kategorier.map((name, n) => ({ name, value: values[n] }));
    return { ...common, typ: "diagram", figur: { ...base, intro: enhet, parts: [{ kind: "pie", slices, unit: enhet || "Värde", decimals }] } };
  }
  if (i.diagramtyp !== "stapel" && i.diagramtyp !== "linje") fail("diagramtyp ska vara tabell, stapel, linje eller cirkel.");
  if (i.diagramtyp === "linje" && kategorier.length < 2) fail("Ett linjediagram behöver minst två kategorier.");
  if (values.some((v) => v < 0)) fail("Stapel- och linjediagram kan bara visa värden från 0 och uppåt.");
  const top = Math.max(...values);
  const step = niceStep(top || 1, 5);
  const axis = { max: Number((Math.max(1, Math.ceil(top / step - 1e-9)) * step).toPrecision(6)), step };
  // Namn och värden ska få plats bredvid varandra (ritningen är 360 bred), annars läggs staplarna ner.
  const slot = 310 / kategorier.length;
  const namesFit = kategorier.every((k) => k.length * 6.2 < slot);
  const valueWidth = Math.max(...values.map((v) => v.toFixed(decimals).length)) * 6;
  const barsFit = (slot * 0.72) / series.length >= valueWidth * 0.9;
  if (i.diagramtyp === "linje" && !namesFit) fail("Kategorinamnen får inte plats under linjediagrammet. Korta dem eller ta färre.");
  if (i.diagramtyp === "stapel" && kategorier.some((k) => k.length > 17)) fail("Korta kategorinamnen till högst 17 tecken.");
  const kind = i.diagramtyp === "linje" ? "line" : namesFit && barsFit ? "columns" : "bars";
  return {
    ...common,
    typ: "diagram",
    figur: { ...base, intro: enhet, parts: [{ kind, title: "", categories: kategorier, series, axis, decimals }] },
  };
}

// ---------------------------------------------------------------------------

export function isDrawingTool(name: string): name is DrawingToolName {
  return (DRAWING_TOOL_NAMES as readonly string[]).includes(name);
}

/** Kontrollerar indata från läraren. Felet är skrivet så att läraren kan rätta sig. */
export function parseDrawing(name: DrawingToolName, input: Raw): Drawing | { error: string } {
  const common = { titel: str(input.titel, 120), beskrivning: str(input.beskrivning, 600) };
  try {
    if (!common.titel || !common.beskrivning) fail("titel och beskrivning behövs.");
    switch (name) {
      case "rita_figur":
        return parseGeometry(input, common);
      case "rita_graf":
        return parseGraph(input, common);
      case "rita_tallinje":
        return parseNumberLine(input, common);
      case "rita_delar":
        return parseParts(input, common);
      case "rita_diagram":
        return parseChart(input, common);
    }
  } catch (e) {
    if (e instanceof DrawingError || e instanceof ExpressionError) return { error: `Bilden visades inte. ${e.message}` };
    throw e;
  }
}
