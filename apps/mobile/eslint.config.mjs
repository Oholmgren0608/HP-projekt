import hooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["node_modules/", "dist/", ".expo/", "generated/", "expo-env.d.ts"] },
  ...tseslint.configs.recommended,
  hooks.configs.flat.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-warning-comments": ["error", { terms: ["todo", "fixme", "hack", "xxx", "workaround", "for now", "tills vidare"], location: "anywhere" }],
    },
  },
  { files: ["*.config.js", "scripts/**"], rules: { "@typescript-eslint/no-require-imports": "off" } },
);
