import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { dialog, dialogRoot } from "../feedback-dialog/opened-dialog";
import { FeedbackButton } from "../react-feedback-button";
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

  expect(dialogRoot().open).toBe(true);
  expect(document.documentElement.style.overflow).toBe("hidden");
});

test("dismissing waits for the exit animation before closing", () => {
  vi.useFakeTimers();
  const onOpenChange = vi.fn();
  render(
    <FeedbackDialog onOpenChange={onOpenChange} open={true} publicKey="pk" />
  );

  fireEvent.click(dialog().getByLabelText("Close"));
  expect(onOpenChange).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(250);
  });
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("shows the Reflet badge once the organization's plan keeps it", async () => {
  render(<FeedbackDialog onOpenChange={vi.fn()} open={true} publicKey="pk" />);

  expect(
    await dialog().findByRole("link", {
      hidden: true,
      name: "Powered by Reflet",
    })
  ).toBeTruthy();
});

test("never shows the Reflet badge when the organization hides it", async () => {
  stubOrganizationConfig({ hideBranding: true });
  render(<FeedbackDialog onOpenChange={vi.fn()} open={true} publicKey="pk" />);

  // A macrotask lets the stubbed config request settle before asserting.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(dialog().queryByText(/Powered by/)).toBeNull();
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining("/api/v1/feedback"),
    expect.objectContaining({ method: "GET" })
  );
});

test("closing keeps what was typed, and sending empties the form", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  stubOrganizationConfig({});
  const leave = () =>
    act(() => {
      vi.advanceTimersByTime(250);
    });
  const view = render(<FeedbackButton publicKey="pk" />);
  const open = () => fireEvent.click(view.getByRole("button"));

  open();
  fireEvent.change(dialog().getByLabelText("Feedback title"), {
    target: { value: "Export is empty" },
  });
  fireEvent.click(dialog().getByLabelText("Close"));
  leave();
  open();
  expect(dialog().getByLabelText("Feedback title")).toHaveProperty(
    "value",
    "Export is empty"
  );

  fireEvent.click(dialog().getByRole("button", { name: "Send feedback" }));
  const close = await dialog().findByText("Close");
  await vi.waitFor(() =>
    expect(dialogRoot().getRootNode()).toHaveProperty("activeElement", close)
  );
  leave();
  expect(dialog().getByText("Feedback sent")).toBeTruthy();

  fireEvent.click(close);
  leave();
  open();
  expect(dialog().getByLabelText("Feedback title")).toHaveProperty("value", "");
});

test("an own trigger keeps its own click handler", () => {
  const onClick = vi.fn();
  const view = render(
    <FeedbackButton asChild={true} publicKey="pk">
      <button onClick={onClick} type="button">
        Tell us
      </button>
    </FeedbackButton>
  );
  fireEvent.click(view.getByRole("button", { name: "Tell us" }));
  expect(onClick).toHaveBeenCalledOnce();
  expect(dialogRoot().open).toBe(true);
});
