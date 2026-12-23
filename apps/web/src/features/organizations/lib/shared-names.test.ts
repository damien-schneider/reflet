import { describe, expect, it } from "vitest";
import { sharedNames } from "@/features/organizations/lib/shared-names";

describe("sharedNames", () => {
  it("finds the names two workspaces have", () => {
    const names = ["Acme", "Beta", "Acme", "Acme"].map((name) => ({ name }));
    expect([...sharedNames(names)]).toEqual(["Acme"]);
  });

  it("finds none when every name is its own", () => {
    expect(sharedNames([{ name: "Acme" }, { name: "Beta" }]).size).toBe(0);
  });
});
