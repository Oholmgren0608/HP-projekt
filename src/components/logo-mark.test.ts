import { readFileSync } from "node:fs";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { logoFiles } from "../../scripts/logga";
import { LogoMark } from "./logo-mark";

const render = (count: number) =>
  renderToStaticMarkup(
    createElement(Fragment, null, ...Array.from({ length: count }, (_, i) => createElement(LogoMark, { key: i }))),
  );

describe("loggans märke", () => {
  it("två märken på samma sida får var sitt klipp-id och pekar på sitt eget", () => {
    const html = render(2);
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
    const refs = [...html.matchAll(/clip-path="url\(#([^)]+)\)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(refs).toEqual(ids);
  });

  it("är dekorativt, eftersom namnet står bredvid", () => {
    expect(render(1)).toMatch(/^<svg[^>]* aria-hidden="true"/);
  });

  it("filerna i docs/logga/ och src/app/ är ritade från samma get", () => {
    for (const [path, content] of Object.entries(logoFiles())) {
      const saved = readFileSync(new URL(`../../${path}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
      expect(saved === content, `${path} är gammal: kör npm run logga`).toBe(true);
    }
  });
});
