import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aMonitor,
  monitorId,
  ORG_ID,
} from "@/features/status/__tests__/monitor-fixture";
import { MonitorsSection } from "@/features/status/components/monitors/monitors-section";
import { MonitorSettings } from "@/features/status/components/sheet/monitor-settings";
import type { Monitor } from "@/features/status/lib/health/health-types";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { deleteMonitor, updateMonitor } = api.status.monitors;

const SCOPE = {
  isAdmin: true,
  isPublic: true,
  organizationId: ORG_ID,
  orgSlug: "acme",
};

beforeEach(() => {
  resetConvex();
  pretendLayout();
  visit("/dashboard/acme/health?monitor=monitor");
});

describe("the settings of a monitor", () => {
  const settings = (change: Partial<Monitor> = {}) => (
    <MonitorSettings
      groupNames={[]}
      isPro
      monitor={{ ...aMonitor(), ...change }}
      plansHref="/plans"
    />
  );
  const name = () => screen.getByLabelText("Name");
  const save = () =>
    userEvent.click(screen.getByRole("button", { name: "Save changes" }));

  it("leave alone what a teammate changed meanwhile", async () => {
    const { rerender } = render(settings());
    await userEvent.type(name(), " of reports");
    rerender(settings({ url: "https://new.example.com" }));
    expect(screen.getByLabelText("Address")).toHaveValue(
      "https://new.example.com"
    );
    await save();
    expect(sentTo(updateMonitor)).toEqual([
      { monitorId: monitorId("monitor"), name: "API of reports" },
    ]);
  });

  it("forget what was discarded while it was saved", async () => {
    const finish = answerLater(updateMonitor);
    const { rerender } = render(settings());
    await userEvent.type(name(), " of reports");
    await save();
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    rerender(settings({ name: "API of reports" }));
    await finish(null);
    expect(name()).toHaveValue("API of reports");
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  it("have nothing to save once they are saved", async () => {
    const { rerender } = render(settings());
    await userEvent.type(name(), " of reports ");
    await save();
    rerender(settings({ name: "API of reports" }));
    expect(name()).toHaveValue("API of reports");
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });
});

describe("a monitor that a teammate deletes", () => {
  const section = (monitors: Monitor[]) => (
    <MonitorsSection monitors={monitors} onOpenDay={vi.fn()} scope={SCOPE} />
  );

  it("says so, and keeps what is typed in its settings", async () => {
    const other = aMonitor({ id: "other", name: "Website" });
    const { rerender } = render(section([aMonitor(), other]));
    const name = await screen.findByLabelText("Name");
    await userEvent.type(name, " of reports");
    rerender(section([other]));
    expect(screen.getByText(/^This monitor no longer exists/)).toBeVisible();
    expect(name).toHaveValue("API of reports");
    expect(screen.queryByRole("button", { name: "Delete monitor" })).toBeNull();
  });

  it("has no sheet under an old link", () => {
    render(section([aMonitor({ id: "other", name: "Website" })]));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("deleting a monitor from its sheet", () => {
  const deleteIt = async () => {
    let finish: () => void = () => undefined;
    const deleted = new Promise<null>((resolve) => {
      finish = () => resolve(null);
    });
    answer(deleteMonitor, () => deleted);
    render(
      <MonitorsSection
        monitors={[aMonitor(), aMonitor({ id: "other", name: "Website" })]}
        onOpenDay={vi.fn()}
        scope={SCOPE}
      />
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete monitor" })
    );
    const [confirm] = await screen
      .findAllByRole("button", { name: "Delete monitor" })
      .then((buttons) => buttons.slice(-1));
    if (confirm) {
      await userEvent.click(confirm);
    }
    return () => act(async () => finish());
  };

  it("closes the sheet", async () => {
    const finish = await deleteIt();
    await finish();
    expect(currentAddress()).toBe("/dashboard/acme/health");
  });

  it("leaves the monitor alone that was opened meanwhile", async () => {
    const finish = await deleteIt();
    visit("/dashboard/acme/health?monitor=other");
    await finish();
    expect(currentAddress()).toBe("/dashboard/acme/health?monitor=other");
  });

  it("leaves somebody alone who went elsewhere", async () => {
    const finish = await deleteIt();
    visit("/dashboard/acme/surveys");
    await finish();
    expect(currentAddress()).toBe("/dashboard/acme/surveys");
  });
});
