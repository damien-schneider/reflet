import { describe, expect, it } from "vitest";
import {
  emailsProblem,
  splitEmails,
} from "@/features/members/lib/invite-emails";
import type { Role } from "@/features/members/lib/member-access";
import { memberAccess } from "@/features/members/lib/member-access";
import { toId } from "@/lib/convex-helpers";

const person = (id: string, role: Role) => ({
  _id: toId("organizationMembers", id),
  role,
});

describe("the addresses to invite", () => {
  it("splits what people paste, and drops repeats", () => {
    expect(
      splitEmails('Ada@acme.com, tom@acme.com;\n"ada@acme.com" <lin@acme.com>')
    ).toEqual(["ada@acme.com", "tom@acme.com", "lin@acme.com"]);
  });

  it("names the one to fix, before anything is sent", () => {
    expect(emailsProblem([])).toBe("Write at least one email address.");
    expect(emailsProblem(["ada@acme.com", "tom@acme"])).toBe(
      "tom@acme is not an email address."
    );
    expect(emailsProblem(["ada@acme.com"])).toBeNull();
  });
});

describe("who can do what to a member", () => {
  const owner = person("maya", "owner");
  const admin = person("ada", "admin");
  const member = person("theo", "member");

  it.each([
    ["the owner on an admin", admin, owner, true, true],
    ["the owner on themselves", owner, owner, false, false],
    ["an admin on a member", member, admin, false, true],
    ["an admin on another admin", person("lin", "admin"), admin, false, false],
    ["an admin on the owner", owner, admin, false, false],
    ["a member on themselves", member, member, false, true],
    ["a member on another", person("lin", "member"), member, false, false],
    ["nobody on a member", member, null, false, false],
  ])("%s", (_case, target, viewer, canChangeRole, canRemove) => {
    expect(memberAccess(target, viewer)).toMatchObject({
      canChangeRole,
      canRemove,
    });
  });
});
