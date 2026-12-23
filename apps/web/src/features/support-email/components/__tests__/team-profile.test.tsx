import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { testId } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { ProjectContext } from "@/features/project/components/project-context";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";
import { TeamProfile } from "@/features/support-email/components/profile/team-profile";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const ORG = testId("organizations", "org");
const { getSettings } = api.support.profile.queries;
const { update } = api.support.profile.mutations;

const member = (userId: string, name: string) => ({
  _creationTime: 0,
  _id: testId("organizationMembers", userId),
  createdAt: 0,
  organizationId: ORG,
  role: "member" as const,
  user: { email: `${userId}@acme.com`, image: null, name },
  userId,
});

const showProfile = (
  profile: { hoursText?: string; shownMemberIds?: string[] } = {}
) => {
  answer(getSettings, {
    hoursText: profile.hoursText,
    maximumShownMembers: 2,
    medianFirstReplyMs: undefined,
    minimumAnsweredConversations: 10,
    shownMemberIds: profile.shownMemberIds ?? [],
  });
  answer(api.organizations.queries.getBySlug, aWorkspace({ name: "Acme" }));
  render(
    <ProjectContext
      value={{
        isAdmin: true,
        isOwner: true,
        organizationId: ORG,
        orgSlug: "acme",
      }}
    >
      <TeamProfile />
    </ProjectContext>
  );
};

beforeEach(() => {
  resetConvex();
  answer(api.organizations.members.list, [
    member("maya", "Maya Chen"),
    member("sam", "Sam Ortiz"),
    member("theo", "Theo Martin"),
    member("ana", "ana@acme.com"),
  ]);
});

describe("TeamProfile", () => {
  it("reads like the support page does", () => {
    showProfile({
      hoursText: "Weekdays, 9 to 6",
      shownMemberIds: ["sam", "maya"],
    });
    expect(screen.getByRole("figure")).toHaveTextContent(
      "Sam Ortiz and Maya Chen replyWeekdays, 9 to 6"
    );
  });

  it("shows nobody until somebody is picked", async () => {
    showProfile();
    expect(screen.getByText("The team of Acme replies")).toBeVisible();
    await userEvent.click(screen.getByRole("checkbox", { name: /Maya Chen/ }));
    expect(sentTo(update)).toEqual([
      { organizationId: ORG, shownMemberIds: ["maya"] },
    ]);
  });

  it("stops at the most the page can show, and never offers an email address", () => {
    showProfile({ shownMemberIds: ["maya", "sam"] });
    expect(screen.getByRole("checkbox", { name: /Theo/ })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByRole("checkbox", { name: /Maya/ })).not.toHaveAttribute(
      "aria-disabled"
    );
    expect(
      screen.getByRole("checkbox", { name: /ana@acme.com needs a name first/ })
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("saves the hours, and keeps what was typed when that fails", async () => {
    showProfile();
    const hours = screen.getByRole("textbox", { name: "When you answer" });
    refuse(update, new ConvexError("Hours is too long."));
    await userEvent.type(hours, "Weekdays{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Hours is too long."
    );
    expect(hours).toHaveValue("Weekdays");
    answer(update, null);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sentTo(update)).toEqual([
      { hoursText: "Weekdays", organizationId: ORG },
      { hoursText: "Weekdays", organizationId: ORG },
    ]);
  });
});
