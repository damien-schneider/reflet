import { api } from "@reflet/backend/convex/_generated/api";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { MembersPage } from "@/features/members/components/members-page";
import type { Member, Role } from "@/features/members/lib/member-access";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aBillingStatus } from "@/features/project/testing/workspace-fixture";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const aMember = (name: string, role: Role): Member => ({
  _creationTime: 0,
  _id: toId("organizationMembers", name),
  createdAt: 0,
  organizationId: ORG_ID,
  role,
  user: {
    email: `${name.toLowerCase()}@acme.com`,
    image: null,
    name,
  },
  userId: name,
});

const MAYA = aMember("Maya", "owner");
const ADA = aMember("Ada", "admin");
const THEO = aMember("Theo", "member");

const openAs = (viewer: Member) => {
  answer(api.organizations.members.getMembership, viewer);
  return renderInWorkspace(<MembersPage />, viewer.role);
};

const inviteField = () =>
  screen.getByRole("textbox", { name: "Invite people" });

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/project/members");
  answer(api.organizations.members.list, [THEO, ADA, MAYA]);
  answer(api.organizations.invitations.listPending, []);
  answer(
    api.billing.queries.getStatus,
    aBillingStatus({ limits: PLAN_LIMITS.pro, tier: "pro" })
  );
});

it("lists the owner first, by name", () => {
  openAs(MAYA);
  const rows = within(
    screen.getByRole("list", { name: "Members" })
  ).getAllByRole("listitem");
  expect(
    rows.map((row) => row.textContent?.match(/Maya|Ada|Theo/)?.[0])
  ).toEqual(["Maya", "Ada", "Theo"]);
});

it("gives each person only what the server would accept", () => {
  const page = openAs(ADA);
  expect(
    screen.queryByRole("combobox", { name: "Role of Theo" })
  ).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Remove Theo" })).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Remove Maya" })
  ).not.toBeInTheDocument();
  page.unmount();

  openAs(THEO);
  expect(
    screen.queryByRole("textbox", { name: "Invite people" })
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Leave this workspace" })
  ).toBeVisible();
});

it("invites a whole team at once, and keeps the ones that failed", async () => {
  answer(api.organizations.invitations.create, ({ email }) => {
    if (email.startsWith("bad@")) {
      throw new ConvexError("Already a member");
    }
    return {
      invitationId: toId("invitations", email),
      token: "token",
    };
  });
  openAs(MAYA);
  fireEvent.change(inviteField(), {
    target: { value: "lin@acme.com, bad@acme.com, zoe@acme.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "bad@acme.com: Already a member"
  );
  expect(inviteField()).toHaveValue("bad@acme.com, zoe@acme.com");
  expect(sentTo(api.organizations.invitations.create)).toHaveLength(2);
});

it("says what is wrong before sending anything", () => {
  openAs(MAYA);
  fireEvent.change(inviteField(), { target: { value: "lin@acme" } });
  fireEvent.click(screen.getByRole("button", { name: "Send invite" }));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "lin@acme is not an email address."
  );
  expect(allSent()).toEqual([]);
});

it("explains the full free plan in place of the form", () => {
  answer(api.billing.queries.getStatus, aBillingStatus());
  openAs(MAYA);
  expect(screen.getByText(/seats of the free plan are taken/)).toBeVisible();
  expect(
    screen.queryByRole("textbox", { name: "Invite people" })
  ).not.toBeInTheDocument();
});

const askToLeave = () =>
  fireEvent.click(screen.getByRole("button", { name: "Leave this workspace" }));

const confirmLeaving = () =>
  fireEvent.click(
    within(
      screen.getByRole("alertdialog", { name: "Leave this workspace?" })
    ).getByRole("button", { name: "Leave workspace" })
  );

it("asks before leaving, then goes to the other workspaces", async () => {
  openAs(THEO);
  askToLeave();
  expect(allSent()).toEqual([]);
  confirmLeaving();
  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard")
  );
  expect(sentTo(api.organizations.members.remove)).toEqual([
    { memberId: THEO._id, organizationId: ORG_ID },
  ]);
});

it("does not take them out of the workspace they went on to", async () => {
  const finish = answerLater(api.organizations.members.remove);
  openAs(THEO);
  askToLeave();
  confirmLeaving();
  visit("/dashboard/apex/roadmap");
  await finish(true);
  expect(await screen.findByText("You left the workspace")).toBeVisible();
  expect(currentAddress()).toBe("/dashboard/apex/roadmap");
});

it("does not leave them on another page of the workspace they left", async () => {
  const finish = answerLater(api.organizations.members.remove);
  openAs(THEO);
  askToLeave();
  confirmLeaving();
  visit("/dashboard/acme/roadmap");
  await finish(true);
  expect(currentAddress()).toBe("/dashboard");
});
