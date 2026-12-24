import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "coverage/**",
      "drizzle/**",
      "next-env.d.ts",
      // Local research inputs: Notion HTML exports and their asset bundles.
      "*.html",
      "*_files/**",
      "docs/**",
    ],
  },
];

export default eslintConfig;
