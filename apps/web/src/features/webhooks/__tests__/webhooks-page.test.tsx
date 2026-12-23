import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { WebhooksPage } from "@/features/webhooks/components/webhooks-page";
import { ALL_EVENTS } from "@/features/webhooks/lib/webhook-events";
import type { Delivery, Webhook } from "@/features/webhooks/lib/webhook-facts";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { deliveries, mutations, queries } = api.webhooks;
const HOOK_ID = toId("organizationWebhooks", "bridge");
const DELIVERY_ID = toId("webhookDeliveries", "first");

const aWebhook = (edits: Partial<Webhook> = {}): Webhook => ({
  _creationTime: 0,
  _id: HOOK_ID,
  consecutiveFailures: 0,
  createdAt: 0,
  description: "Slack bridge",
  events: ALL_EVENTS,
  isActive: true,
  lastDelivery: null,
  organizationId: ORG_ID,
  pausedAutomatically: false,
  updatedAt: 0,
  url: "https://hooks.acme.com/reflet",
  ...edits,
});

const FAILED: Delivery = {
  _creationTime: 0,
  _id: DELIVERY_ID,
  attempts: 5,
  createdAt: 0,
  event: "feedback.created",
  lastError: "HTTP 500",
  organizationId: ORG_ID,
  status: "failed",
  webhookId: HOOK_ID,
};

/** The new webhook is in the list by the time its secret arrives. */
const creates = () =>
  answer(mutations.create, () => {
    answer(queries.list, [aWebhook()]);
    return { secret: "whsec_1", webhookId: HOOK_ID };
  });

const press = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/project/webhooks");
  answer(deliveries.list, { continueCursor: "", isDone: true, page: [FAILED] });
});

it("has one way to start when there is no webhook", () => {
  answer(queries.list, []);
  renderInWorkspace(<WebhooksPage />);
  expect(screen.getAllByRole("button", { name: "New webhook" })).toHaveLength(
    1
  );
});

it("wants a whole address, then shows the signing secret once", async () => {
  answer(queries.list, []);
  creates();
  renderInWorkspace(<WebhooksPage />);
  press("New webhook");
  const dialog = within(screen.getByRole("dialog", { name: "New webhook" }));

  const url = dialog.getByRole("textbox", { name: "Endpoint" });
  fireEvent.change(url, { target: { value: "hooks.acme.com" } });
  fireEvent.click(dialog.getByRole("button", { name: "Create webhook" }));
  expect(url).toHaveAccessibleDescription(/^Enter the whole address/);
  expect(allSent()).toEqual([]);

  fireEvent.change(url, { target: { value: "https://hooks.acme.com/a " } });
  fireEvent.click(dialog.getByRole("button", { name: "Create webhook" }));
  expect(await screen.findByText("whsec_1")).toBeVisible();
  expect(sentTo(mutations.create)).toEqual([
    {
      description: undefined,
      events: ALL_EVENTS,
      organizationId: ORG_ID,
      url: "https://hooks.acme.com/a",
    },
  ]);
});

it("opens the only webhook, so a failure is there to send again", () => {
  answer(queries.list, [aWebhook({ lastDelivery: FAILED })]);
  renderInWorkspace(<WebhooksPage />);
  press(/^Send New request of .* again$/);
  expect(sentTo(deliveries.redeliver)).toEqual([{ deliveryId: DELIVERY_ID }]);
});

it("says why a webhook is off when nobody turned it off", () => {
  answer(queries.list, [
    aWebhook({ isActive: false, pausedAutomatically: true }),
  ]);
  renderInWorkspace(<WebhooksPage />);
  expect(
    screen.getByRole("switch", { name: "Slack bridge is active" })
  ).not.toBeChecked();
  expect(screen.getAllByText(/turned (it )?off/i)[0]).toBeVisible();
});

it("leaves alone what a teammate changes while one is edited", async () => {
  answer(queries.list, [aWebhook()]);
  renderInWorkspace(<WebhooksPage />);
  press("Edit");
  const form = within(screen.getByRole("dialog", { name: "Edit webhook" }));
  fireEvent.change(form.getByRole("textbox", { name: "Name, optional" }), {
    target: { value: "Slack" },
  });
  answer(queries.list, [aWebhook({ url: "https://hooks.acme.com/new" })]);
  fireEvent.click(form.getByRole("button", { name: "Save webhook" }));

  await waitFor(() =>
    expect(sentTo(mutations.update)).toEqual([
      expect.objectContaining({
        description: "Slack",
        url: "https://hooks.acme.com/new",
      }),
    ])
  );
});

it("turns one off at once and offers the way back", async () => {
  answer(queries.list, [aWebhook()]);
  renderInWorkspace(<WebhooksPage />);
  fireEvent.click(
    screen.getByRole("switch", { name: "Slack bridge is active" })
  );
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() =>
    expect(sentTo(mutations.update)).toEqual([
      { isActive: false, webhookId: HOOK_ID },
      { isActive: true, webhookId: HOOK_ID },
    ])
  );
});

it("deletes only after saying what is lost", async () => {
  answer(queries.list, [aWebhook()]);
  renderInWorkspace(<WebhooksPage />);
  press("Delete");
  const dialog = screen.getByRole("alertdialog", {
    name: "Delete Slack bridge?",
  });
  expect(allSent()).toEqual([]);
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Delete webhook" })
  );
  await waitFor(() =>
    expect(sentTo(mutations.remove)).toEqual([{ webhookId: HOOK_ID }])
  );
});

it("keeps what is typed when a teammate deletes the webhook", async () => {
  answer(queries.list, [aWebhook()]);
  refuse(mutations.update, new ConvexError("This webhook no longer exists."));
  renderInWorkspace(<WebhooksPage />);
  press("Edit");
  const form = within(screen.getByRole("dialog", { name: "Edit webhook" }));
  const name = form.getByRole("textbox", { name: "Name, optional" });
  fireEvent.change(name, { target: { value: "Slack" } });
  answer(queries.list, []);
  expect(name).toHaveValue("Slack");

  fireEvent.click(form.getByRole("button", { name: "Save webhook" }));
  expect(await form.findByText("This webhook no longer exists.")).toBeVisible();
  expect(name).toHaveValue("Slack");
});

it("puts the signing secret away with its webhook", async () => {
  answer(queries.list, []);
  creates();
  renderInWorkspace(<WebhooksPage />);
  press("New webhook");
  const form = within(screen.getByRole("dialog", { name: "New webhook" }));
  fireEvent.change(form.getByRole("textbox", { name: "Endpoint" }), {
    target: { value: "https://hooks.acme.com/a" },
  });
  fireEvent.click(form.getByRole("button", { name: "Create webhook" }));
  expect(await screen.findByText("whsec_1")).toBeVisible();

  answer(queries.list, []);
  expect(screen.queryByText("whsec_1")).not.toBeInTheDocument();
});

it("tells a member who can help", () => {
  renderInWorkspace(<WebhooksPage />, "member");
  expect(screen.getByText(/add or change a webhook/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "New webhook" })
  ).not.toBeInTheDocument();
});
