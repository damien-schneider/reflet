import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aMonitor,
  anIncident,
  ORG_ID,
} from "@/features/status/__tests__/monitor-fixture";
import { ReportIncidentDialog } from "@/features/status/components/incidents/report-incident-dialog";
import { UpdateForm } from "@/features/status/components/incidents/update-form";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { createIncident, postIncidentUpdate } = api.status.incidents;
const FOLLOWERS = { count: 128, isCapped: false };

beforeEach(() => {
  resetConvex();
  pretendLayout();
  answer(api.status.alertChannels.listAlertChannels, []);
  answer(api.status.subscriptions.getConfirmedSubscriberCount, FOLLOWERS);
});

describe("ReportIncidentDialog", () => {
  it("starts from what is failing and names who will be told", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <ReportIncidentDialog
        monitors={[
          aMonitor({ id: "ok", name: "Website" }),
          aMonitor({ id: "bad", name: "API", status: "major_outage" }),
        ]}
        onOpenChange={onOpenChange}
        open
        scope={{
          isAdmin: true,
          isPublic: true,
          organizationId: ORG_ID,
          orgSlug: "acme",
        }}
      />
    );
    expect(screen.getByRole("button", { name: "API" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    const publish = screen.getByRole("button", {
      name: "Publish and email 128 people",
    });
    expect(publish).toBeDisabled();

    await user.type(screen.getByLabelText("What is wrong"), "Reports are slow");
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
});

describe("UpdateForm", () => {
  const audience = { channels: [], followers: FOLLOWERS, isPublicNotice: true };

  it("suggests the next stage and an all clear", async () => {
    const user = userEvent.setup();
    const incident = anIncident({ subscribersNotifiedAt: 1 });
    render(<UpdateForm audience={audience} incident={incident} />);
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

  it("keeps the text when posting fails", async () => {
    refuse(postIncidentUpdate);
    const user = userEvent.setup();
    render(<UpdateForm audience={audience} incident={anIncident()} />);
    const field = screen.getByLabelText("Update on Reports are slow");
    await user.type(field, "Found it.");
    await user.click(screen.getByRole("button", { name: "Post update" }));

    expect(await screen.findByText(/Your text is still here/)).toBeVisible();
    expect(field).toHaveValue("Found it.");
  });
});
