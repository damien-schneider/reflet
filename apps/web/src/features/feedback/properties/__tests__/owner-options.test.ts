import { describe, expect, it } from "vitest";
import { ownerOptions } from "@/features/feedback/properties/owner-options";
import { member } from "@/features/feedback/testing/people";

const MEMBERS = [
  member("user-2", "Theo Martin"),
  member("user-me", "Maya Chen"),
  member("user-3", "Ana Ruiz"),
];

describe("who can own a request", () => {
  it("starts with me, then my colleagues by name, then nobody", () => {
    expect(ownerOptions(MEMBERS, "user-me").map(({ label }) => label)).toEqual([
      "Assign to me",
      "Ana Ruiz",
      "Theo Martin",
      "No owner",
    ]);
  });

  it("still knows my name for the sentence that says who owns it", () => {
    const [me] = ownerOptions(MEMBERS, "user-me");
    expect(me).toMatchObject({ id: "user-me", name: "Maya Chen" });
  });

  it("lists everybody by name until we know who is looking", () => {
    expect(ownerOptions(MEMBERS, undefined).map(({ name }) => name)).toEqual([
      "Ana Ruiz",
      "Maya Chen",
      "Theo Martin",
      "Nobody",
    ]);
  });
});
