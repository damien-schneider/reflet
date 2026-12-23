import { describe, expect, it } from "vitest";
import {
  accountPageHref,
  findAccountPage,
} from "@/features/account/lib/account-pages";

describe("findAccountPage", () => {
  it.each([
    ["notifications", "Notifications"],
    ["devtools", "Connected apps"],
    ["profile", "Profile"],
    ["email", "Profile"],
    ["password", "Profile"],
    ["nope", "Profile"],
    [null, "Profile"],
  ])("opens ?tab=%s on %s", (tab, label) => {
    expect(findAccountPage(tab).label).toBe(label);
  });
});

it("keeps the address of the first page short", () => {
  expect(accountPageHref("profile")).toBe("/dashboard/account");
  expect(accountPageHref("notifications")).toBe(
    "/dashboard/account?tab=notifications"
  );
});
