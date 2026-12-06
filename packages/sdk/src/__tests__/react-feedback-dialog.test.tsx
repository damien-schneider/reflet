import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { FeedbackDialog } from "../react-feedback-dialog";

const stubOrganizationConfig = (config: { hideBranding?: boolean }) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(config), { status: 200 }))
  );
};

beforeEach(() => {
  stubOrganizationConfig({});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("renders a native dialog and locks page scroll while open", () => {
  render(<FeedbackDialog onOpenChange={vi.fn()} open={true} publicKey="pk" />);

  expect(screen.getByRole("dialog", { hidden: true }).tagName).toBe("DIALOG");
  expect(document.documentElement.style.overflow).toBe("hidden");
});

test("dismissing waits for the exit animation before closing", () => {
  vi.useFakeTimers();
  const onOpenChange = vi.fn();
  render(
    <FeedbackDialog onOpenChange={onOpenChange} open={true} publicKey="pk" />
  );

  fireEvent.click(screen.getByLabelText("Close"));
  expect(onOpenChange).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(250);
  });
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("shows the Reflet badge once the organization's plan keeps it", async () => {
  render(<FeedbackDialog onOpenChange={vi.fn()} open={true} publicKey="pk" />);

  expect(
    await screen.findByRole("link", { hidden: true, name: "Reflet" })
  ).toBeTruthy();
});

test("never shows the Reflet badge when the organization hides it", async () => {
  stubOrganizationConfig({ hideBranding: true });
  render(<FeedbackDialog onOpenChange={vi.fn()} open={true} publicKey="pk" />);

  // A macrotask lets the stubbed config request settle before asserting.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.queryByText(/Powered by/)).toBeNull();
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining("/api/v1/feedback"),
    expect.objectContaining({ method: "GET" })
  );
});
