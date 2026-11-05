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
    ".netlify/**",
    ".open-next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "tests/**",
  ]),
  {
    rules: {
      // Fluxos legados sincronizam estado de formulários após respostas de Server Actions.
      // Mantemos visível como dívida técnica sem bloquear validações e deploys existentes.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
