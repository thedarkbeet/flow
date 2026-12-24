import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["{app,components,hooks,lib}/**/*.test.ts"],
  },
});
