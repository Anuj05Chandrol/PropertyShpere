import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["backend/tests/**/*.test.ts", "frontend/**/*.test.tsx"],
    exclude: ["**/node_modules/**", "**/.next/**"],
    coverage: {
      provider: "v8",
      include: ["backend/src/**/*.ts", "frontend/features/**/*.tsx"],
      reporter: ["text", "json-summary", "lcov"],
      reportsDirectory: "reports/node-coverage",
    },
  },
});
