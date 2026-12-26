import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Goat, type GoatPose } from "./goat";
import { HeroLandscape, TRAIL_STOPS } from "./landscape";
import { SummitTrail } from "./summit-trail";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("../../app/fjall.css").replace(/\/\*[\s\S]*?\*\//g, "");
const variables = (selector: string) => {
  const body = css.match(new RegExp(`(?:^|\\n)${selector.replace(".", "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";
  return new Set([...body.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
};
const light = variables(".fjall");
const dark = variables(".dark .fjall");

describe("temat Fjäll", () => {
  it("alla färger som bilderna använder finns i fjall.css", () => {
    const files = readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".tsx"));
    const used = files.flatMap((f) => [...read(`./${f}`).matchAll(/var\((--[\w-]+)\)|\bc\("([\w-]+)"\)/g)]);
    const names = used.map((m) => m[1] ?? `--goat-${m[2]}`);
    expect(names.length).toBeGreaterThan(30);
    expect(names.filter((name) => !light.has(name))).toEqual([]);
  });

  it("sitter på <body>, så att alla sidor och firandet får det", () => {
    expect(read("../../app/layout.tsx")).toMatch(/<body className="fjall /);
  });

  it("knappar, fält och kort ligger i components-lagret, så att Tailwinds klasser kan justera dem", () => {
    const layers = [...css.matchAll(/@layer components \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("");
    const outside = css.replace(/@layer components \{[\s\S]*?\n\}/g, "").replace(/@media[^{]*\{[\s\S]*?\n\}/g, "");
    for (const name of ["kort", "fjall-btn", "fjall-input"]) {
      expect(layers).toMatch(new RegExp(`\\.${name} \\{`));
      expect(outside).not.toContain(`.${name}`);
    }
  });

  it("det mörka läget byter bara färger som finns i det ljusa", () => {
    expect(dark.size).toBeGreaterThan(30);
    expect([...dark].filter((name) => !light.has(name))).toEqual([]);
  });
});

describe("geten", () => {
  const svg = (pose: GoatPose) => renderToStaticMarkup(createElement(Goat, { pose }));

  it("ser olika ut när den väntar, vid rätt svar och vid fel svar", () => {
    expect(new Set((["ready", "cheer", "reflect"] as const).map(svg)).size).toBe(3);
  });

  it("är dekorativ för skärmläsare", () => {
    expect(svg("cheer")).toMatch(/^<svg [^>]*aria-hidden="true"/);
  });
});

describe("leden på Översikten", () => {
  const html = renderToStaticMarkup(createElement(HeroLandscape));

  it("varje stopp leder till en sida som finns", () => {
    for (const { href } of TRAIL_STOPS) {
      const [path] = href.split("#");
      expect(existsSync(new URL(`../../app${path}${path.endsWith("/") ? "" : "/"}page.tsx`, import.meta.url)), href).toBe(true);
    }
  });

  it("korten längre ner har samma mål i samma ordning", () => {
    const trail = renderToStaticMarkup(createElement(SummitTrail));
    const targets = [...trail.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect([...new Set(targets)]).toEqual(TRAIL_STOPS.map((stop) => stop.href));
  });

  it("den breda och den smala bilden delar inga id:n", () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
