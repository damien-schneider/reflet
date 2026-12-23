import { defineConfig } from "vite";
import { scriptBundle } from "../widget-core/bundling/script-bundle";

export default defineConfig(({ mode }) =>
  scriptBundle({
    directory: import.meta.dirname,
    globalName: "RefletWidget",
    mode,
    publicName: "reflet-widget.v1.js",
  })
);
