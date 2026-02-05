// eslint.config.mjs
import prettierConfig from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * ESLint configuration
 * --------------------
 * Responsibilities:
 * - ESLint: correctness, safety, best practices
 * - Prettier: formatting ONLY
 */
export default defineConfig([
  // Next.js performance, React, hooks, accessibility rules
  ...nextVitals,

  // TypeScript-specific linting rules
  ...nextTs,

  // Disable ESLint formatting rules that conflict with Prettier
  // (Prettier becomes the single formatting authority)
  prettierConfig,

  // Ignore generated and build artifacts
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

