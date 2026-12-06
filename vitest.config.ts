import { configDefaults, defineConfig } from "vitest/config";

// Root test run (`pnpm test`). Only adds exclusions to Vitest's defaults:
// a pnpm store left inside the checkout must never be scanned for tests.
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "**/.pnpm-store/**"],
  },
});
