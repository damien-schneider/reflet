import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aMaintenance,
  aMonitor,
  monitorId,
  ORG_ID,
} from "@/features/status/__tests__/monitor-fixture";
import {
  EditMaintenanceDialog,
  NewMaintenanceDialog,
} from "@/features/status/components/maintenance/maintenance-dialog";
import type {
  Maintenance,
  Monitor,
} from "@/features/status/lib/health/health-types";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { scheduleMaintenance, updateMaintenance } = api.status.maintenances;

const API = aMonitor();
const WEBSITE = aMonitor({ id: "website", name: "Website" });
const WIDGET = aMonitor({ id: "widget", name: "Widget" });
const at = (hours: number, minutes = 0) =>
  new Date(2026, 11, 18, hours, minutes).getTime();
const PLANNED = aMaintenance({
  endsAt: at(3),
  startsAt: at(2),
  title: "Database upgrade",
});

interface Opened {
  maintenance?: Maintenance;
  monitors?: readonly Monitor[];
}

const SCOPE = {
  isAdmin: true,
  isPublic: true,
  organizationId: ORG_ID,
  orgSlug: "acme",
};

const page = ({
  maintenance,
  monitors = [API, WEBSITE, WIDGET],
}: Opened = {}) =>
  maintenance ? (
    <EditMaintenanceDialog
      editing={{
        isOpen: true,
        onOpenChange: vi.fn(),
        open: vi.fn(),
        record: maintenance,
      }}
      monitors={monitors}
      scope={SCOPE}
    />
  ) : (
    <NewMaintenanceDialog
      monitors={monitors}
      onOpenChange={vi.fn()}
      open
      scope={SCOPE}
    />
  );

/** A page load of its own: only what the tab stored is still there. */
const open = (opened?: Opened) => {
  const store = createStore();
  const { rerender, unmount } = render(
    <Provider store={store}>{page(opened)}</Provider>
  );
  return {
    teammateSaves: (next: Opened) =>
      rerender(<Provider store={store}>{page(next)}</Provider>),
    unmount,
  };
};

const title = () => screen.getByLabelText("What is planned");
const message = () => screen.getByLabelText(/What people should know/);
const endTime = () => screen.getByLabelText("Ends, time");
const service = (name: string) => screen.getByRole("button", { name });
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Save changes" }));

beforeEach(() => {
  window.sessionStorage.clear();
  resetConvex();
  pretendLayout();
  answer(api.status.alertChannels.listAlertChannels, []);
  answer(api.status.subscriptions.getConfirmedSubscriberCount, {
    count: 128,
    isCapped: false,
  });
});

describe("a planned maintenance that is new", () => {
  it("is kept until it is scheduled", async () => {
    const first = open();
    await userEvent.type(title(), "Database upgrade");
    first.unmount();

    const second = open();
    expect(title()).toHaveValue("Database upgrade");
    await userEvent.click(screen.getByRole("button", { name: /^Schedule/ }));
    await waitFor(() => expect(sentTo(scheduleMaintenance)).toHaveLength(1));
    second.unmount();

    open();
    expect(title()).toHaveValue("");
  });

  it("forgets a service that was deleted since", async () => {
    const first = open();
    await userEvent.type(title(), "Database upgrade");
    await userEvent.click(service("Widget"));
    await userEvent.click(service("Website"));
    first.unmount();

    open({ monitors: [API, WEBSITE] });
    await userEvent.click(screen.getByRole("button", { name: /^Schedule/ }));
    expect(sentTo(scheduleMaintenance)).toEqual([
      expect.objectContaining({ affectedMonitorIds: [WEBSITE._id] }),
    ]);
  });

  it("says what picking no service means without calling it an incident", () => {
    open();
    expect(
      screen.getByText("If you pick none, it counts for all of them.")
    ).toBeVisible();
  });
});

describe("a planned maintenance that is edited", () => {
  it("is kept through a stray click, and given up on Cancel", async () => {
    const first = open({ maintenance: PLANNED });
    await userEvent.type(title(), " to 18");
    first.unmount();

    const second = open({ maintenance: PLANNED });
    expect(title()).toHaveValue("Database upgrade to 18");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    second.unmount();

    open({ maintenance: PLANNED });
    expect(title()).toHaveValue("Database upgrade");
  });

  it("follows a teammate in every field nobody touched, also when reopened", async () => {
    const first = open({ maintenance: PLANNED });
    await userEvent.type(message(), "Reports stay readable.");
    first.unmount();

    const { teammateSaves } = open({
      maintenance: { ...PLANNED, endsAt: at(5) },
    });
    expect(endTime()).toHaveValue("05:00");
    teammateSaves({ maintenance: { ...PLANNED, endsAt: at(6) } });
    expect(endTime()).toHaveValue("06:00");

    await save();
    expect(sentTo(updateMaintenance)).toEqual([
      {
        maintenanceId: PLANNED._id,
        message: "Reports stay readable.",
        notifySubscribers: false,
      },
    ]);
  });

  it("keeps a window that was moved without a word", async () => {
    const first = open({ maintenance: PLANNED });
    await userEvent.clear(endTime());
    await userEvent.type(endTime(), "04:30");
    first.unmount();

    open({ maintenance: PLANNED });
    expect(endTime()).toHaveValue("04:30");
    await save();
    expect(sentTo(updateMaintenance)).toEqual([
      {
        endsAt: at(4, 30),
        maintenanceId: PLANNED._id,
        notifySubscribers: false,
      },
    ]);
  });

  it("counts a service that was picked and taken back as untouched", async () => {
    const both = {
      ...PLANNED,
      affectedMonitorIds: [WEBSITE._id, API._id],
    };
    open({ maintenance: both });
    await userEvent.click(service("API"));
    await userEvent.click(service("API"));
    await userEvent.type(title(), " to 18");
    await save();
    expect(sentTo(updateMaintenance)).toEqual([
      {
        maintenanceId: PLANNED._id,
        notifySubscribers: false,
        title: "Database upgrade to 18",
      },
    ]);
  });

  it("forgets a service that was deleted since", async () => {
    const first = open({ maintenance: PLANNED });
    await userEvent.click(service("Widget"));
    await userEvent.click(service("Website"));
    first.unmount();

    open({ maintenance: PLANNED, monitors: [API, WEBSITE] });
    await save();
    expect(sentTo(updateMaintenance)).toEqual([
      {
        affectedMonitorIds: [monitorId("monitor"), WEBSITE._id],
        maintenanceId: PLANNED._id,
        notifySubscribers: false,
      },
    ]);
  });

  it("no longer moves a start that has passed", async () => {
    const first = open({ maintenance: PLANNED });
    const startTime = screen.getByLabelText("Starts, time");
    await userEvent.clear(startTime);
    await userEvent.type(startTime, "02:30");
    await userEvent.type(title(), " to 18");
    first.unmount();

    open({ maintenance: { ...PLANNED, isActive: true } });
    expect(screen.getByLabelText("Starts, time")).toHaveValue("02:00");
    await save();
    expect(sentTo(updateMaintenance)).toEqual([
      {
        maintenanceId: PLANNED._id,
        notifySubscribers: false,
        title: "Database upgrade to 18",
      },
    ]);
  });
});
