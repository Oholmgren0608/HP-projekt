import { describe, expect, it } from "vitest";
import bank from "@/lib/content/fallback-bank.json";
import { mathSource, parseMath, type MathNode } from "./math-text";

/** Kort skrivsätt: [täljare|nämnare], v(rot) och ^{potens}. */
const show = (nodes: MathNode[]): string =>
  nodes
    .map((n) =>
      n.t === "text" ? n.src : n.t === "frac" ? `[${show(n.num)}|${show(n.den)}]` : n.t === "sqrt" ? `v(${show(n.body)})` : `^{${show(n.body)}}`,
    )
    .join("");

describe("bråk, rötter och potenser", () => {
  it.each([
    ["√(5/9)", "v([5|9])"],
    ["(40,1 · 397 · 88,1)/(39,8 · 8809 · 1,99)", "[40,1 · 397 · 88,1|39,8 · 8809 · 1,99]"],
    ["12 + x/5", "12 + [x|5]"],
    ["1/(1/3 − 3/4)", "[1|[1|3] − [3|4]]"],
    ["(3/8)/(11/6)", "[[3|8]|[11|6]]"],
    ["x√(y² − x²)/2", "[xv(y² − x²)|2]"],
    ["√9/3 = 1", "[v(9)|3] = 1"],
    ["3ay/(12x)", "[3ay|12x]"],
    ["(x²)⁴/x⁵", "[(x²)⁴|x⁵]"],
    ["2^(n + 2) − 2^n", "2^{n + 2} − 2^{n}"],
    ["10^−3", "10^{−3}"],
    ["1/8^(2/3)", "[1|8^{[2|3]}]"],
    ["210 000/0,10 = 2 100 000", "[210 000|0,10] = 2 100 000"],
    ["2 2/3 liter", "2 [2|3] liter"],
    ["Arean är AB/2, inte AB/CD.", "Arean är [AB|2], inte [AB|CD]."],
  ])("%s", (source, expected) => {
    expect(show(parseMath(source))).toBe(expected);
  });

  it.each([
    "72 km/h", "x m/s", "17 kr/m²", "20 km/0,5 h", "µg/l", "läsåret 2018/19", "1911/15", "2008/2009", "1999/00",
    "och/eller", "Mora/Rättvik", "försvagade / entydigt", "1/2x", "a/b/c", "höjd/2", "Cd/kg", "Etanolhybrid/E85",
  ])("lämnar %s som text", (source) => {
    expect(parseMath(source)).toEqual([{ t: "text", src: source }]);
  });

  it("ändrar inte ett enda tecken i banken", () => {
    const changed: string[] = [];
    let fractions = 0;
    for (const q of bank.questions as { id: string; prompt: string; passage?: string; options: string[]; explain: string }[]) {
      for (const source of [q.prompt, q.passage ?? "", ...q.options, q.explain]) {
        const nodes = parseMath(source);
        fractions += nodes.filter((n) => n.t === "frac").length;
        if (mathSource(nodes) !== source) changed.push(q.id);
      }
    }
    expect(changed).toEqual([]);
    expect(fractions).toBeGreaterThan(2000);
  });
});
