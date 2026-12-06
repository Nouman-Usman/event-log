import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Throwaway-style check scripts, not app code.
    "lib/*.check.ts",
    "scripts/**",
  ]),
  // Plain apostrophes in JSX text are fine in React; forcing &apos; just makes copy harder to read.
  { rules: { "react/no-unescaped-entities": "off" } },
]);

export default eslintConfig;
