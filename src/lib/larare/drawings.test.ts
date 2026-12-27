import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DrawingCard } from "@/components/larare/drawing-card";
import { placeLengths, placePointLabels, stackLabels } from "./drawing-layout";
import { isDrawing, isInteractive, isInvalid, parseToolCall, textMessage } from "./conversation";
import { angleBetween, DRAWING_TOOL_NAMES, measureOf, niceStep, parseDrawing, type DrawingToolName } from "./drawings";
import { compileExpression } from "./expression";
import { validateLarareRequest } from "./request";
import { LARARE_TOOLS, TOOL_NAMES } from "./tools";

const common = { titel: "Bild", beskrivning: "En bild." };
const draw = (name: DrawingToolName, input: Record<string, unknown>) => parseDrawing(name, { ...common, ...input });
const errorOf = (name: DrawingToolName, input: Record<string, unknown>) => {
  const d = draw(name, input);
  return "error" in d ? d.error : null;
};
const html = (name: DrawingToolName, input: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(DrawingCard, { name, input: { ...common, ...input } }));

const triangle = {
  punkter: [
    { namn: "A", x: 0, y: 0 },
    { namn: "B", x: 4, y: 0 },
    { namn: "C", x: 0, y: 3 },
  ],
  strackor: [
    { fran: "A", till: "B", etikett: "4 cm" },
    { fran: "A", till: "C", etikett: "3 cm" },
    { fran: "B", till: "C", etikett: "5 cm" },
  ],
  vinklar: [{ horn: "A", ben1: "B", ben2: "C", ratvinklig: true }],
};
const graph = { x_min: -4, x_max: 4, y_min: -4, y_max: 6 };
const line = { min: 0, max: 10, steg: 1 };

describe("uttryck i x", () => {
  it.each([
    ["2x + 1", 3, 7],
    ["y = 2x+1", 3, 7],
    ["f(x) = x^2 - 3", -2, 1],
    ["-x^2", 3, -9],
    ["x² − 4", 3, 5],
    ["2(x+1)(x-1)", 3, 16],
    ["1/(2x)", 2, 0.25],
    ["0,5x", 4, 2],
    ["√x + sqrt(4)", 9, 5],
    ["√2x", 3, Math.SQRT2 * 3],
    ["abs(x-5)", 2, 3],
    ["2^-x", 2, 0.25],
    ["2^3^2", 0, 512],
    ["sin(pi*x)", 0.5, 1],
    ["lg(x)", 100, 2],
    ["10-4-3", 0, 3],
  ])("%s för x = %d", (source, x, y) => {
    expect(compileExpression(source)(x)).toBeCloseTo(y, 9);
  });

  it.each(["", "2x +", "(x", "x)", "a + b", "alert(1)", "constructor", "x; x", "window.x", "1".repeat(200), "sin", "x^^2", "1.2.3"])(
    "nekar %j",
    (source) => {
      expect(() => compileExpression(source)).toThrow();
    },
  );
});

describe("geometrisk figur", () => {
  it("godkänner en 3-4-5-triangel, även i en annan skala", () => {
    expect(errorOf("rita_figur", triangle)).toBeNull();
    const larger = { ...triangle, punkter: triangle.punkter.map((p) => ({ ...p, x: p.x * 7, y: p.y * 7 })) };
    expect(errorOf("rita_figur", larger)).toBeNull();
  });

  it("nekar en triangel vars mått inte går ihop och säger vilket", () => {
    const wrong = { ...triangle, strackor: triangle.strackor.map((s, i) => (i === 2 ? { ...s, etikett: "7 cm" } : s)) };
    expect(errorOf("rita_figur", wrong)).toMatch(/BC är märkt 7 men blir 5/);
  });

  it("nekar vinklar som inte stämmer med koordinaterna", () => {
    const angle = (v: object) => errorOf("rita_figur", { ...triangle, vinklar: [v] });
    expect(angle({ horn: "B", ben1: "A", ben2: "C", ratvinklig: true })).toMatch(/90° men blir 36,87°/);
    expect(angle({ horn: "B", ben1: "A", ben2: "C", etikett: "60°" })).toMatch(/60°/);
    expect(angle({ horn: "B", ben1: "A", ben2: "C", etikett: "37°" })).toBeNull();
    expect(angle({ horn: "B", ben1: "A", ben2: "C", etikett: "v" })).toBeNull();
  });

  it("kontrollerar inte okända mått som x, och förstår rötter", () => {
    expect(measureOf("x")).toBeNull();
    expect(measureOf("2a")).toBeNull();
    expect(measureOf("")).toBeNull();
    expect(measureOf("3√2 cm")).toBeCloseTo(4.243, 3);
    expect(measureOf("r = 2,5")).toBe(2.5);
    expect(angleBetween({ x: 0, y: 0 }, { x: -1, y: 0.1 }, { x: -1, y: -0.1 })).toBeCloseTo(11.42, 1);
  });

  it("nekar okända punkter, dubbla namn, tomma figurer och platta ytor", () => {
    expect(errorOf("rita_figur", { ...triangle, strackor: [{ fran: "A", till: "D" }] })).toMatch(/"D" finns inte/);
    expect(errorOf("rita_figur", { punkter: [triangle.punkter[0], triangle.punkter[0]] })).toMatch(/samma namn/);
    expect(errorOf("rita_figur", { punkter: triangle.punkter })).toMatch(/tom/);
    expect(errorOf("rita_figur", { ...triangle, ytor: [{ horn: ["A", "B", "A"] }] })).toMatch(/rät linje/);
    expect(errorOf("rita_figur", { ...triangle, punkter: [{ namn: "A", x: Infinity, y: 0 }] })).toMatch(/ett tal/);
  });
});

describe("koordinatsystem", () => {
  it("räknar ut y för en punkt på kurvan och nekar en punkt bredvid", () => {
    const f = { ...graph, funktioner: [{ uttryck: "x^2 - 3", etikett: "" }] };
    const d = draw("rita_graf", { ...f, punkter: [{ x: 2, y: null, pa_funktion: 0, etikett: "P" }] });
    expect(d).toMatchObject({ punkter: [{ x: 2, y: 1 }], kurvor: [{ etikett: "y = x^2 - 3" }] });
    expect(errorOf("rita_graf", { ...f, punkter: [{ x: 2, y: 3, pa_funktion: 0, etikett: "" }] })).toMatch(/ligger inte på/);
  });

  it("delar kurvan vid en asymptot och där den saknar värde", () => {
    const parts = (uttryck: string) => {
      const d = draw("rita_graf", { ...graph, funktioner: [{ uttryck, etikett: "" }] });
      return "kurvor" in d ? d.kurvor[0].delar : [];
    };
    expect(parts("1/x")).toHaveLength(2);
    expect(parts("2x")).toHaveLength(1);
    expect(parts("sqrt(x)")[0][0].x).toBeCloseTo(0, 5);
  });

  it("nekar kurvor och punkter som inte syns, och trasiga uttryck", () => {
    expect(errorOf("rita_graf", { ...graph, funktioner: [{ uttryck: "x + 100" }] })).toMatch(/syns inte/);
    expect(errorOf("rita_graf", { ...graph, punkter: [{ x: 9, y: 0 }] })).toMatch(/utanför/);
    expect(errorOf("rita_graf", { ...graph, funktioner: [{ uttryck: "2y" }] })).toMatch(/"y"/);
    expect(errorOf("rita_graf", { ...graph, x_max: -4 })).toMatch(/större än/);
    expect(errorOf("rita_graf", graph)).toMatch(/tomt/);
  });
});

describe("tallinje, delar och diagram", () => {
  it("tallinjen nekar värden utanför, omvända intervall och för många streck", () => {
    expect(errorOf("rita_tallinje", { ...line, intervall: [{ fran: 2, till: null }] })).toBeNull();
    expect(errorOf("rita_tallinje", { ...line, punkter: [{ varde: 11 }] })).toMatch(/utanför/);
    expect(errorOf("rita_tallinje", { ...line, intervall: [{ fran: 5, till: 2 }] })).toMatch(/mindre än/);
    expect(errorOf("rita_tallinje", { ...line, steg: 0.01, punkter: [{ varde: 1 }] })).toMatch(/24 streck/);
    expect(errorOf("rita_tallinje", { ...line, steg: 0, punkter: [{ varde: 1 }] })).toMatch(/större än 0/);
  });

  it("delar måste vara större än 0", () => {
    expect(errorOf("rita_delar", { rader: [{ etikett: "", delar: [{ varde: 0 }] }] })).toMatch(/större än 0/);
    expect(errorOf("rita_delar", { rader: [] })).toMatch(/minst 1/);
  });

  it("diagram nekar fel antal värden och procent som inte blir 100", () => {
    const chart = { diagramtyp: "cirkel", kategorier: ["A", "B"], enhet: "Procent" };
    expect(errorOf("rita_diagram", { ...chart, serier: [{ namn: "S", varden: [40, 60] }] })).toBeNull();
    expect(errorOf("rita_diagram", { ...chart, serier: [{ namn: "S", varden: [40, 50] }] })).toMatch(/90 procent/);
    expect(errorOf("rita_diagram", { ...chart, serier: [{ namn: "S", varden: [40] }] })).toMatch(/1 värden men det finns 2/);
    expect(errorOf("rita_diagram", { ...chart, diagramtyp: "stapel", serier: [{ namn: "S", varden: ["a", 1] }] })).toMatch(/ett tal/);
    expect(errorOf("rita_diagram", { ...chart, diagramtyp: "tabell", serier: [{ namn: "S", varden: ["1/6", 1] }] })).toBeNull();
  });

  it("axeln får jämna steg och når över högsta värdet", () => {
    expect([niceStep(100, 5), niceStep(7, 5), niceStep(0.9, 5)]).toEqual([20, 2, 0.2]);
    const d = draw("rita_diagram", { diagramtyp: "stapel", kategorier: ["A"], serier: [{ namn: "S", varden: [0.9] }], enhet: "" });
    expect(d).toMatchObject({ figur: { parts: [{ axis: { max: 1, step: 0.2 }, decimals: 1 }] } });
  });
});

describe("bilderna i lektionen", () => {
  it("text från läraren blir aldrig HTML", () => {
    const evil = "<script>alert(1)</script>";
    const out = html("rita_figur", { ...triangle, titel: evil, beskrivning: evil, ytor: [{ horn: ["A", "B", "C"], etikett: "<img src=x>" }] });
    expect(out).not.toMatch(/<script|<img/);
    expect(out).toContain("&lt;script&gt;");
  });

  it("alla bildtyper har en beskrivning för skärmläsare och inga trasiga tal", () => {
    const inputs: Record<DrawingToolName, Record<string, unknown>> = {
      rita_figur: { ...triangle, cirklar: [{ mitt: "A", radie: 2 }] },
      rita_graf: { ...graph, funktioner: [{ uttryck: "1/x", etikett: "" }], strackor: [{ x1: 0, y1: 0, x2: 0, y2: 2, etikett: "2" }] },
      rita_tallinje: { ...line, punkter: [{ varde: 3, etikett: "x" }], intervall: [{ fran: null, till: 3 }] },
      rita_delar: { rader: [{ etikett: "3/4", delar: [{ varde: 1, etikett: "lång text som inte får plats i rutan" }, { varde: 1 }] }] },
      rita_diagram: { diagramtyp: "linje", kategorier: ["A", "B"], serier: [{ namn: "S", varden: [1, 2] }], enhet: "" },
    };
    for (const name of DRAWING_TOOL_NAMES) {
      const out = html(name, inputs[name]);
      expect(out, name).toContain("En bild.");
      expect(out, name).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it("en nekad bild visas inte för eleven", () => {
    expect(html("rita_figur", { punkter: [] })).toBe("");
  });

  it("höjdens mått krockar inte med sidans", () => {
    const [a, b, c, d] = [{ x: 60, y: 230 }, { x: 260, y: 230 }, { x: 130, y: 60 }, { x: 130, y: 230 }];
    const [side, height] = placeLengths([{ a, b: c, text: "13" }, { a: c, b: d, text: "h = 12" }, { a: b, b: c, text: "15" }], [], { x: 145, y: 190 });
    expect(side.x).toBeLessThan(95);
    expect(height.x).toBeGreaterThan(130);
  });

  it("punktens namn undviker kurvan, hjälplinjen och dess mått", () => {
    const point = { x: 150, y: 150, text: "(1; 3)" };
    const curve: [{ x: number; y: number }, { x: number; y: number }] = [{ x: 90, y: 270 }, { x: 210, y: 30 }];
    const [free] = placePointLabels([point], [curve], [], 280);
    expect(free.x).toBeLessThan(150);
    const measure = { x: 190, y: 163, text: "Δx = 2" };
    const [spot, second] = placePointLabels([point, { ...point, x: 152 }], [curve, [point, { x: 230, y: 150 }]], [measure], 280);
    expect(spot.x).toBeLessThan(150);
    expect(Math.abs(second.y - spot.y) >= 14 || Math.abs(second.x - spot.x) > 40).toBe(true);
  });

  it("staplar läggs ner när namnen inte får plats", () => {
    const kind = (kategorier: string[]) => {
      const d = draw("rita_diagram", { diagramtyp: "stapel", kategorier, serier: [{ namn: "S", varden: kategorier.map(() => 5) }], enhet: "" });
      return "figur" in d ? d.figur.parts[0].kind : d;
    };
    expect(kind(["Mån", "Tis"])).toBe("columns");
    expect(kind(["Göteborg", "Stockholm", "Malmö", "Linköping", "Uppsala", "Umeå"])).toBe("bars");
  });

  it("etiketter nära varandra hamnar på olika rader", () => {
    expect(stackLabels([{ x: 100, text: "x = 3" }, { x: 110, text: "x = 4" }, { x: 300, text: "x = 9" }])).toEqual([0, 1, 0]);
  });
});

describe("bilderna i samtalet", () => {
  it("varje verktyg finns i listan och bilder väntar inte på svar", () => {
    expect(LARARE_TOOLS.map((t) => t.name)).toEqual([...TOOL_NAMES]);
    const call = parseToolCall({ type: "tool_use", id: "a", name: "rita_figur", input: { ...common, ...triangle } });
    if (isInvalid(call)) throw new Error(call.error);
    expect([isDrawing(call), isInteractive(call)]).toEqual([true, false]);
  });

  it("elevens text skickas med resultaten när läraren slutade med bilder", () => {
    const drawing = { type: "tool_use", id: "a", name: "rita_figur", input: triangle };
    const message = textMessage("Jag fattar inte", [{ id: "a" }], { a: { content: "Bilden visas för eleven." } });
    expect((message.content as { type: string }[]).map((b) => b.type)).toEqual(["tool_result", "text"]);
    const messages = [{ role: "user", content: "Hej" }, { role: "assistant", content: [drawing] }, message];
    expect(validateLarareRequest({ mode: "lektion", context: "", messages }).ok).toBe(true);
    expect(textMessage("Hej", [], {}).content).toBe("Hej");
  });
});
