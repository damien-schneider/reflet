import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { monitorId, ORG_ID } from "@/features/status/__tests__/monitor-fixture";
import { AddMonitorDialog } from "@/features/status/components/add-monitor/add-monitor-dialog";
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { createMonitor, updateMonitor } = api.status.monitors;
const { testMonitor } = api.status.monitorTest;
const GOOD = {
  failureReason: null,
  isUp: true,
  responseTimeMs: 142,
  statusCode: 200,
};

const setup = () => {
  const onOpenChange = vi.fn();
  const dialog = (open: boolean) => (
    <AddMonitorDialog
      groupNames={[]}
      isPro
      onOpenChange={onOpenChange}
      open={open}
      organizationId={ORG_ID}
      plansHref="/plans"
    />
  );
  const { rerender } = render(dialog(true));
  return {
    close: () => rerender(dialog(false)),
    onOpenChange,
    user: userEvent.setup(),
  };
};

const address = () => screen.getByLabelText("Address to check");

beforeEach(() => {
  resetConvex();
  answer(createMonitor, monitorId("new"));
  answer(testMonitor, GOOD);
});

describe("AddMonitorDialog", () => {
  it("asks the address first and saves it when it answers", async () => {
    const { onOpenChange, user } = setup();
    await user.type(address(), "httpbin.org/get");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    await waitFor(() =>
      expect(sentTo(createMonitor)).toEqual([
        expect.objectContaining({
          degradedResponseTimeMs: 500,
          isPublic: false,
          name: "httpbin.org/get",
          url: "https://httpbin.org/get",
        }),
      ])
    );
    expect(sentTo(testMonitor)).toEqual([
      expect.objectContaining({ url: "https://httpbin.org/get" }),
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("adds nothing when it is closed while the address is asked", async () => {
    const arrive = answerLater(testMonitor);
    const { close, user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    close();
    await arrive(GOOD);
    expect(sentTo(createMonitor)).toEqual([]);
  });

  it("saves what the form says once the address has answered", async () => {
    const arrive = answerLater(testMonitor);
    const { onOpenChange, user } = setup();
    const isPublic = screen.getByRole("switch", {
      name: "Show on the public page",
    });
    await user.type(address(), "admin.example.com");
    await user.type(screen.getByLabelText("Name"), "Admin");
    await user.click(isPublic);
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await user.click(isPublic);
    await user.type(screen.getByLabelText("Name"), " panel");
    await arrive(GOOD);

    expect(sentTo(createMonitor)).toEqual([
      expect.objectContaining({
        degradedResponseTimeMs: 500,
        isPublic: false,
        name: "Admin panel",
      }),
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps a slow limit picked while the address was asked", async () => {
    const arrive = answerLater(testMonitor);
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await user.click(screen.getByRole("button", { name: "How it is checked" }));
    await user.click(screen.getByRole("combobox", { name: "Call it slow" }));
    await user.click(
      await screen.findByRole("option", { name: "Over 5 seconds" })
    );
    await arrive(GOOD);

    expect(sentTo(createMonitor)).toEqual([
      expect.objectContaining({ degradedResponseTimeMs: 5000 }),
    ]);
  });

  it("sends on what was changed while the monitor was being stored", async () => {
    const store = answerLater(createMonitor);
    const { onOpenChange, user } = setup();
    await user.type(address(), "admin.example.com");
    await user.type(screen.getByLabelText("Name"), "Admin panel");
    const isPublic = screen.getByRole("switch", {
      name: "Show on the public page",
    });
    await user.click(isPublic);
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await waitFor(() => expect(sentTo(createMonitor)).toHaveLength(1));
    await user.click(isPublic);
    await store(monitorId("new"));

    expect(sentTo(updateMonitor)).toEqual([
      { isPublic: false, monitorId: monitorId("new") },
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not add a public monitor whose name was taken away meanwhile", async () => {
    const arrive = answerLater(testMonitor);
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await user.click(
      screen.getByRole("switch", { name: "Show on the public page" })
    );
    await arrive(GOOD);

    expect(sentTo(createMonitor)).toEqual([]);
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      /such as Website/
    );
  });

  it("waits for another press when the address changed while it was asked", async () => {
    const arrive = answerLater(testMonitor);
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await user.type(address(), "/v2");
    await arrive(GOOD);
    expect(sentTo(createMonitor)).toEqual([]);
    expect(address()).toHaveValue("api.example.com/v2");

    answer(testMonitor, GOOD);
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await waitFor(() =>
      expect(sentTo(createMonitor)).toEqual([
        expect.objectContaining({ url: "https://api.example.com/v2" }),
      ])
    );
  });

  it("says why it failed and leaves the choice to the person", async () => {
    answer(testMonitor, {
      failureReason: "Answered with 503",
      isUp: false,
      responseTimeMs: 80,
      statusCode: 503,
    });
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    expect(await screen.findByText(/Answered with 503/)).toBeVisible();
    expect(sentTo(createMonitor)).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Add anyway" }));
    expect(sentTo(createMonitor)).toHaveLength(1);
  });

  it("asks for a name visitors know before the monitor can be public", async () => {
    const { user } = setup();
    await user.type(address(), "api.example.com/health");
    await user.click(
      screen.getByRole("switch", { name: "Show on the public page" })
    );
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    const name = screen.getByLabelText("Name");
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription(/such as Website/);
    expect(sentTo(testMonitor)).toEqual([]);

    await user.type(name, "api.example.com");
    expect(name).toHaveAccessibleDescription(/instead of the address/);
    await user.clear(name);
    await user.type(name, "Public API");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));
    await waitFor(() =>
      expect(sentTo(createMonitor)).toEqual([
        expect.objectContaining({ isPublic: true, name: "Public API" }),
      ])
    );
  });

  it("warns that customers would see it in trouble at once", async () => {
    answer(testMonitor, { ...GOOD, failureReason: "No answer", isUp: false });
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Test" }));
    await screen.findByText(/No answer/);
    expect(screen.queryByText(/in trouble at once/)).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("switch", { name: "Show on the public page" })
    );
    expect(screen.getByText(/in trouble at once/)).toBeVisible();
  });

  it("forgets the answer once the address changes", async () => {
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Test" }));
    expect(await screen.findByText(/142 ms/)).toBeVisible();

    await user.type(address(), "/v2");
    expect(screen.queryByText(/142 ms/)).not.toBeInTheDocument();
  });

  it("keeps the form when the server refuses it", async () => {
    refuse(createMonitor);
    const { onOpenChange, user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    await waitFor(() => expect(sentTo(createMonitor)).toHaveLength(1));
    expect(address()).toHaveValue("api.example.com");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
