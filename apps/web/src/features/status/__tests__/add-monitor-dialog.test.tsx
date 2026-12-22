import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ORG_ID } from "@/features/status/__tests__/monitor-fixture";
import { AddMonitorDialog } from "@/features/status/components/add-monitor/add-monitor-dialog";

const createMonitor = vi.fn();
const testMonitor = vi.fn();

vi.mock("convex/react", () => ({
  useAction: (reference: Parameters<typeof getFunctionName>[0]) => {
    expect(getFunctionName(reference)).toBe("status/monitorTest:testMonitor");
    return testMonitor;
  },
  useMutation: () => createMonitor,
}));

const GOOD = {
  failureReason: null,
  isUp: true,
  responseTimeMs: 142,
  statusCode: 200,
};

const setup = () => {
  const onOpenChange = vi.fn();
  render(
    <AddMonitorDialog
      groupNames={[]}
      isPro
      onOpenChange={onOpenChange}
      open
      organizationId={ORG_ID}
      plansHref="/plans"
    />
  );
  return { onOpenChange, user: userEvent.setup() };
};

const address = () => screen.getByLabelText("Address to check");

beforeEach(() => {
  createMonitor.mockReset().mockResolvedValue("new");
  testMonitor.mockReset().mockResolvedValue(GOOD);
});

describe("AddMonitorDialog", () => {
  it("asks the address first and saves it when it answers", async () => {
    const { onOpenChange, user } = setup();
    await user.type(address(), "httpbin.org/get");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    await waitFor(() => expect(createMonitor).toHaveBeenCalledOnce());
    expect(testMonitor).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://httpbin.org/get" })
    );
    expect(createMonitor).toHaveBeenCalledWith(
      expect.objectContaining({
        degradedResponseTimeMs: 500,
        name: "httpbin.org/get",
        url: "https://httpbin.org/get",
      })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("says why it failed and leaves the choice to the person", async () => {
    testMonitor.mockResolvedValue({
      failureReason: "Answered with 503",
      isUp: false,
      responseTimeMs: 80,
      statusCode: 503,
    });
    const { user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    expect(await screen.findByText(/Answered with 503/)).toBeVisible();
    expect(createMonitor).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Add anyway" }));
    expect(createMonitor).toHaveBeenCalledOnce();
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
    createMonitor.mockRejectedValue(new Error("no"));
    const { onOpenChange, user } = setup();
    await user.type(address(), "api.example.com");
    await user.click(screen.getByRole("button", { name: "Add monitor" }));

    await waitFor(() => expect(createMonitor).toHaveBeenCalled());
    expect(address()).toHaveValue("api.example.com");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
