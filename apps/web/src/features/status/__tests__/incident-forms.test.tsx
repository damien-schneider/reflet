import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aMonitor,
  anIncident,
  ORG_ID,
} from "@/features/status/__tests__/monitor-fixture";
import { ReportIncidentDialog } from "@/features/status/components/incidents/report-incident-dialog";
import { UpdateForm } from "@/features/status/components/incidents/update-form";
import type {
  Incident,
  Monitor,
} from "@/features/status/lib/health/health-types";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { createIncident, postIncidentUpdate } = api.status.incidents;
const FOLLOWERS = { count: 128, isCapped: false };

const SCOPE = {
  isAdmin: true,
  isPublic: true,
  organizationId: ORG_ID,
  orgSlug: "acme",
};

/** A page load of its own: only what the tab stored is still there. */
const renderPage = (page: ReactNode) =>
  render(<Provider store={createStore()}>{page}</Provider>);

beforeEach(() => {
  window.sessionStorage.clear();
  resetConvex();
  pretendLayout();
  answer(api.status.alertChannels.listAlertChannels, []);
  answer(api.status.subscriptions.getConfirmedSubscriberCount, FOLLOWERS);
});

describe("ReportIncidentDialog", () => {
  it("starts from what is failing and names who will be told", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderPage(
      <ReportIncidentDialog
        monitors={[
          aMonitor({ id: "ok", name: "Website" }),
          aMonitor({ id: "bad", name: "API", status: "major_outage" }),
        ]}
        onOpenChange={onOpenChange}
        open
        scope={SCOPE}
      />
    );
    expect(screen.getByRole("button", { name: "API" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    const publish = screen.getByRole("button", {
      name: "Publish and email 128 people",
    });
    const title = screen.getByLabelText("What is wrong");
    await user.click(publish);
    expect(title).toBeInvalid();
    expect(title).toHaveFocus();
    expect(sentTo(createIncident)).toEqual([]);

    await user.type(title, "Reports are slow");
    await user.type(
      screen.getByLabelText("What people should know"),
      "We are on it."
    );
    await user.keyboard("{Control>}{Enter}{/Control}");

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentTo(createIncident)).toEqual([
      {
        affectedMonitorIds: ["bad"],
        message: "We are on it.",
        organizationId: ORG_ID,
        severity: "major",
        title: "Reports are slow",
      },
    ]);
  });

  it("still holds the text after it was closed by accident, until it is sent", async () => {
    const user = userEvent.setup();
    const open = () =>
      renderPage(
        <ReportIncidentDialog
          monitors={[aMonitor({ id: "ok", name: "Website" })]}
          onOpenChange={vi.fn()}
          open
          scope={SCOPE}
        />
      );
    const first = open();
    await user.type(screen.getByLabelText("What is wrong"), "Reports are slow");
    await user.click(screen.getByRole("button", { name: "Website" }));
    first.unmount();

    const second = open();
    expect(screen.getByLabelText("What is wrong")).toHaveValue(
      "Reports are slow"
    );
    expect(screen.getByRole("button", { name: "Website" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await user.type(
      screen.getByLabelText("What people should know"),
      "We are on it."
    );
    await user.click(screen.getByRole("button", { name: /^Publish/ }));
    await waitFor(() => expect(sentTo(createIncident)).toHaveLength(1));
    second.unmount();

    open();
    expect(screen.getByLabelText("What is wrong")).toHaveValue("");
  });

  it("forgets a service that was deleted since", async () => {
    const user = userEvent.setup();
    const website = aMonitor({ id: "ok", name: "Website" });
    const open = (monitors: Monitor[]) =>
      renderPage(
        <ReportIncidentDialog
          monitors={monitors}
          onOpenChange={vi.fn()}
          open
          scope={SCOPE}
        />
      );
    const first = open([website, aMonitor({ id: "widget", name: "Widget" })]);
    await user.type(screen.getByLabelText("What is wrong"), "Reports are slow");
    await user.type(
      screen.getByLabelText("What people should know"),
      "We are on it."
    );
    await user.click(screen.getByRole("button", { name: "Widget" }));
    first.unmount();

    open([website]);
    expect(screen.queryByText(/only your team will see this/)).toBeNull();
    expect(screen.getByText(/What you picked was deleted/)).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Publish and email 128 people" })
    );
    expect(sentTo(createIncident)).toEqual([
      expect.objectContaining({ affectedMonitorIds: [] }),
    ]);
  });
});

describe("UpdateForm", () => {
  const audience = { channels: [], followers: FOLLOWERS, isPublicNotice: true };

  it("suggests the next stage and an all clear", async () => {
    const user = userEvent.setup();
    const incident = anIncident({ subscribersNotifiedAt: 1 });
    renderPage(<UpdateForm audience={audience} incident={incident} />);
    expect(screen.getByRole("button", { name: "Identified" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await user.click(screen.getByRole("button", { name: "Resolved" }));
    const field = screen.getByLabelText("Update on Reports are slow");
    expect(field).toHaveValue("Everything is back to normal.");
    await user.click(screen.getByRole("button", { name: "Post and resolve" }));

    expect(sentTo(postIncidentUpdate)).toEqual([
      {
        incidentId: incident._id,
        message: "Everything is back to normal.",
        status: "resolved",
      },
    ]);
  });

  it("keeps the text and the stage through a reload, and forgets them once posted", async () => {
    const user = userEvent.setup();
    const incident = anIncident();
    const open = () =>
      renderPage(<UpdateForm audience={audience} incident={incident} />);
    const field = () => screen.getByLabelText("Update on Reports are slow");
    const first = open();
    await user.click(screen.getByRole("button", { name: "Monitoring" }));
    await user.type(field(), "The fix is out.");
    first.unmount();

    const second = open();
    expect(field()).toHaveValue("The fix is out.");
    expect(screen.getByRole("button", { name: "Monitoring" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await user.click(screen.getByRole("button", { name: "Post update" }));
    await waitFor(() => expect(field()).toHaveValue(""));
    second.unmount();

    open();
    expect(field()).toHaveValue("");
  });

  it("posts the stage it was written for when a teammate moves the incident", async () => {
    const user = userEvent.setup();
    const store = createStore();
    const at = (status: Incident["status"]) => (
      <Provider store={store}>
        <UpdateForm audience={audience} incident={anIncident({ status })} />
      </Provider>
    );
    const { rerender } = render(at("investigating"));
    const field = screen.getByLabelText("Update on Reports are slow");
    await user.type(field, "Found the cause.");
    rerender(at("monitoring"));
    expect(screen.getByRole("button", { name: "Identified" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await user.type(field, " Reports still fail.");
    await user.keyboard("{Control>}{Enter}{/Control}");

    await waitFor(() => expect(field).toHaveValue(""));
    expect(sentTo(postIncidentUpdate)).toEqual([
      expect.objectContaining({
        message: "Found the cause. Reports still fail.",
        status: "identified",
      }),
    ]);
    expect(screen.getByRole("button", { name: "Resolved" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("follows the incident again once the words are gone", async () => {
    const user = userEvent.setup();
    const store = createStore();
    const at = (status: Incident["status"]) => (
      <Provider store={store}>
        <UpdateForm audience={audience} incident={anIncident({ status })} />
      </Provider>
    );
    const { rerender } = render(at("investigating"));
    const field = screen.getByLabelText("Update on Reports are slow");
    await user.type(field, "W");
    await user.clear(field);
    rerender(at("monitoring"));
    expect(screen.getByRole("button", { name: "Resolved" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await user.type(field, "All fixed.");
    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(sentTo(postIncidentUpdate)).toEqual([
      expect.objectContaining({ message: "All fixed.", status: "resolved" }),
    ]);
  });

  it("keeps a picked stage when the words are written again", async () => {
    const user = userEvent.setup();
    renderPage(<UpdateForm audience={audience} incident={anIncident()} />);
    const field = screen.getByLabelText("Update on Reports are slow");
    await user.click(screen.getByRole("button", { name: "Monitoring" }));
    await user.type(field, "The fix");
    await user.clear(field);
    expect(screen.getByRole("button", { name: "Monitoring" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("keeps the text when posting fails", async () => {
    refuse(postIncidentUpdate);
    const user = userEvent.setup();
    renderPage(<UpdateForm audience={audience} incident={anIncident()} />);
    const field = screen.getByLabelText("Update on Reports are slow");
    await user.type(field, "Found it.");
    await user.click(screen.getByRole("button", { name: "Post update" }));

    expect(await screen.findByText(/Your text is still here/)).toBeVisible();
    expect(field).toHaveValue("Found it.");
  });
});
