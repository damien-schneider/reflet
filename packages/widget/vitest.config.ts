import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    __CONVEX_URL__: JSON.stringify("https://convex.reflet.test"),
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    maxWorkers: 4,
  },
});
