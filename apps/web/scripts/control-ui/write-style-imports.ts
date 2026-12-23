import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { controlUiStyleImports } from "./style-imports.ts";

writeFileSync(
  resolve(import.meta.dirname, "../../src/styles/control-ui.css"),
  controlUiStyleImports()
);
