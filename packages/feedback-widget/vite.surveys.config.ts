import { defineConfig } from "vite";
import { scriptBundle } from "../widget-core/bundling/script-bundle";

export default defineConfig(({ mode }) =>
  scriptBundle({
    directory: import.meta.dirname,
    entry: "src/surveys.ts",
    globalName: "RefletSurveyScript",
    mode,
    publicName: "reflet-surveys.v1.js",
  })
);
