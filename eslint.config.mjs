import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // En ursäktad genväg i en kommentar kopieras av nästa agent (AGENTS.md, avsnitt 8).
    rules: {
      "no-warning-comments": [
        "error",
        {
          location: "anywhere",
          terms: [
            "todo",
            "fixme",
            "hack",
            "fulhack",
            "snabbfix",
            "quick fix",
            "nödlösning",
            "tillfällig lösning",
            "temporary fix",
            "workaround",
            "shortcut:",
            "tills vidare",
            "for now",
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // iOS-appen har egna kontroller (apps/mobile/eslint.config.mjs).
    "apps/**",
    // Bygg- och typutdata från vinext och Cloudflare.
    ".cloudflare/**",
    ".vinext/**",
    "dist/**",
  ]),
]);

export default eslintConfig;
