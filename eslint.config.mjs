// Lint real (A107, 17/12/2026): regras recomendadas do ESLint 9.
import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.js", "scripts/**/*.mjs", "tests/**/*.js"],
    languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: { ...globals.browser, ...globals.node } },
    rules: { "no-unused-vars": ["error", { argsIgnorePattern: "^_" }] },
  },
  {
    // k6 injeta __ENV no runtime de carga (tests/carga.k6.js).
    files: ["tests/**/*.k6.js"],
    languageOptions: { globals: { __ENV: "readonly" } },
  },
];
