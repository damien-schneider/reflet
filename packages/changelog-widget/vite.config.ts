import { defineConfig } from "vite";
import { scriptBundle } from "../widget-core/bundling/script-bundle";

export default defineConfig(({ mode }) =>
  scriptBundle({
    directory: import.meta.dirname,
    globalName: "RefletChangelogWidget",
    mode,
    publicName: "reflet-changelog.v1.js",
  })
);
