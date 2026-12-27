import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // Samma utbyten som i metro.config.js, men utan React Native.
      { find: /^@\/lib\/platform$/, replacement: at("./src/test/platform.ts") },
      { find: /^@\/lib\/content\/bank-cache$/, replacement: at("./src/shims/bank-cache.web.ts") },
      { find: /^@\/lib\/content\/bank-source$/, replacement: at("./src/shims/bank-source.ts") },
      { find: /^@\/lib\/supabase\/config$/, replacement: at("./src/shims/supabase-config.ts") },
      { find: /^@\//, replacement: `${at("../../src")}/` },
      { find: /^~\//, replacement: `${at("./src")}/` },
      { find: /^react$/, replacement: at("./node_modules/react") },
      { find: /^@supabase\/supabase-js$/, replacement: at("./node_modules/@supabase/supabase-js") },
    ],
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    environment: "node",
    env: { TZ: "UTC" },
    restoreMocks: true,
    testTimeout: 30_000,
  },
});
