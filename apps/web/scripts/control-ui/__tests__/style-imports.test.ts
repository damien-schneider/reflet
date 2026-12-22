import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { controlUiStyleImports } from "../style-imports.ts";

const COMMITTED = readFileSync(
  resolve(import.meta.dirname, "../../../src/styles/control-ui.css"),
  "utf8"
);

describe("the Control UI styles we ship", () => {
  it("are the ones our components can wear (run scripts/control-ui/write-style-imports.ts)", () => {
    expect(COMMITTED).toBe(controlUiStyleImports());
  });

  it("follow a component's own imports", () => {
    expect(COMMITTED).toContain("recipes/popup-lists.css");
    expect(COMMITTED).toContain("recipes/spinner.css");
  });

  it("leave out what no page shows", () => {
    expect(COMMITTED).not.toContain("recipes/tool-approval.css");
  });
});
