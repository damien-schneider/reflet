// @vitest-environment node
import { expect, test } from "vitest";
import { modules } from "./test.helpers";

const NOT_A_MODULE =
  /\/_generated\/|\/__tests__\/|\.config\.|\.(?:test|fixtures?|helpers)\./;

/** What the server is told a function returns, or null for a plain export. */
const declaredReturns = (exported: unknown): string | null => {
  if (typeof exported !== "function" || !("exportReturns" in exported)) {
    return null;
  }
  const { exportReturns } = exported;
  return typeof exportReturns === "function" ? exportReturns() : null;
};

// Without it, a field added to a table later reaches the browser unnoticed.
test("every function says what it returns", async () => {
  const missing: string[] = [];
  for (const [path, load] of Object.entries(modules)) {
    if (NOT_A_MODULE.test(path)) {
      continue;
    }
    const loaded = await load();
    if (typeof loaded !== "object" || loaded === null) {
      continue;
    }
    for (const [name, exported] of Object.entries(loaded)) {
      if (declaredReturns(exported) === "null") {
        missing.push(`${path}:${name}`);
      }
    }
  }
  expect(missing).toEqual([]);
}, 120_000);
