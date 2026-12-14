import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    __CONVEX_SITE_URL__: JSON.stringify("https://api.reflet.test"),
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    maxWorkers: 4,
  },
});
