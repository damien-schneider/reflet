import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MilestonesPage } from "@/features/roadmap/components/milestones/milestones-page";
import { makeMilestone } from "@/features/roadmap/lib/testing/board-fixtures";
import { toOrgId } from "@/lib/convex-helpers";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { READER_ZONES } from "@/testing/time-zones";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const JANUARY_8 = Date.UTC(2027, 0, 8);

const openPage = () => {
  render(
    <MilestonesPage isAdmin organizationId={toOrgId("org")} orgSlug="acme" />
  );
  return userEvent.setup();
};

beforeEach(() => {
  resetConvex();
  pretendLayout();
  return () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  };
});

describe.each(READER_ZONES)("a milestone in %s", (zone) => {
  beforeEach(() => {
    vi.stubEnv("TZ", zone);
    vi.useFakeTimers({ now: new Date(2027, 0, 4, 21), toFake: ["Date"] });
  });

  it("shows the day that was picked, wherever that was", () => {
    answer(api.organizations.milestones.list, [
      makeMilestone("4.2", { targetDate: JANUARY_8 }),
    ]);
    openPage();
    expect(screen.getByText("Jan 8, in 4 days")).toBeVisible();
    expect(screen.getByText(/4\.2 is due in 4 days, on Jan 8/)).toBeVisible();
  });

  it("keeps the day that is picked as that day", async () => {
    answer(api.organizations.milestones.list, []);
    const user = openPage();
    await user.click(screen.getByRole("button", { name: "New milestone" }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "4.2");
    const field = screen.getByRole("combobox", { name: /Target date/ });
    await user.click(field);
    await user.click(screen.getByRole("button", { name: /January 8th, 2027/ }));
    expect(field).toHaveTextContent("Jan 8");

    await user.click(field);
    expect(
      screen.getByRole("button", { name: /January 8th, 2027, selected/ })
    ).toBeVisible();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Create milestone" }));
    expect(sentTo(api.organizations.milestones.create)).toEqual([
      expect.objectContaining({ name: "4.2", targetDate: JANUARY_8 }),
    ]);
  });
});

it("takes the date off, and leaves alone what a teammate changes", async () => {
  answer(api.organizations.milestones.list, [
    makeMilestone("4.2", { targetDate: JANUARY_8 }),
  ]);
  const user = openPage();
  await user.click(screen.getByRole("button", { name: "Change 4.2" }));
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  await user.click(screen.getByRole("combobox", { name: /Target date/ }));
  await user.click(screen.getByRole("button", { name: "No date" }));
  answer(api.organizations.milestones.list, [
    makeMilestone("4.2", { description: "Speed", targetDate: JANUARY_8 }),
  ]);
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(sentTo(api.organizations.milestones.update)).toEqual([
    expect.objectContaining({
      clearTargetDate: true,
      description: "Speed",
      targetDate: undefined,
    }),
  ]);
});

it("keeps the form open when a teammate moves the milestone to later", async () => {
  answer(api.organizations.milestones.list, [
    makeMilestone("4.2"),
    makeMilestone("4.3"),
  ]);
  const user = openPage();
  await user.click(screen.getByRole("button", { name: "Change 4.2" }));
  await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
  const about = screen.getByRole("textbox", { name: /What it is about/ });
  await user.type(about, "Speed");
  answer(api.organizations.milestones.list, [
    makeMilestone("4.2", { timeHorizon: "future" }),
    makeMilestone("4.3"),
  ]);
  expect(about).toBeVisible();
  expect(about).toHaveValue("Speed");
});
