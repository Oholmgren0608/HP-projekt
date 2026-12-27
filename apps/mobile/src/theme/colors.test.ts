import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { DARK, LIGHT } from "./colors";

const css = (file: string) => readFileSync(new URL(`../../../../src/app/${file}`, import.meta.url), "utf8");

/** Variablerna i det första blocket med `selector`. */
function block(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(`\n${selector} {`);
  const body = source.slice(start, source.indexOf("\n}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]+);/g)].map((m) => [m[1], m[2]]));
}

const toCss = (name: string) => name.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`).replace(/([a-z])(\d)$/, "$1-$2");

it("färgerna är samma som på webben", () => {
  const fjall = css("fjall.css");
  const globals = css("globals.css");
  const themes = [
    [LIGHT, { ...block(globals, ":root"), ...block(fjall, ".fjall") }],
    [DARK, { ...block(globals, ".dark"), ...block(fjall, ".dark .fjall") }],
  ] as const;
  for (const [theme, web] of themes) {
    for (const [name, value] of Object.entries(theme)) expect([name, value]).toEqual([name, web[toCss(name)]]);
  }
});
