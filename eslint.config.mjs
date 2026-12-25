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
    ".next-e2e/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated Prisma client (~100MB) -- linting it is pointless and was by
    // far the slowest part of a lint run.
    "app/generated/**",
    // Raw Discord export archive: ~13GB across ~9500 files. ESLint does not
    // read .gitignore, so without this it walks the whole tree and a lint run
    // takes many minutes.
    "market-research/**",
  ]),
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}"],
    ignores: ["lib/time/**", "**/*.test.ts"],
    rules: {
      // These all read the server's or browser's own time zone, which is how
      // news times and trading days drifted apart. Use lib/time instead.
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name=/^(getHours|setHours|toTimeString)$/]",
          message: "Depends on the machine's time zone. Use lib/time.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "date-fns",
              importNames: ["format", "startOfDay", "endOfDay", "isToday", "isSameDay"],
              message: "Depends on the machine's time zone. Use formatEt, formatDay or formatInZone from lib/time/format.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
