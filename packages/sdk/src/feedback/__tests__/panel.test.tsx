import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RefletFeedbackProps } from "../types";
import { RefletFeedback } from "../widget";
import {
  click,
  launcher,
  messageField,
  press,
  shadow,
  widget,
  writeMessage,
} from "./mounted-widget";

vi.mock("../core/capture", () => ({
  capturedFromCanvas: vi.fn(async () => null),
  capturedViewportSize: () => ({ height: 600, width: 800 }),
  captureViewport: vi.fn(async () => ({
    blob: new Blob(["png"]),
    height: 600,
    mimeType: "image/png",
    objectUrl: "blob:mock-capture",
    width: 800,
  })),
  releaseCapture: vi.fn(),
  WIDGET_MARKER: "data-reflet-widget",
}));

interface Report {
  description: string;
}

const reports: Report[] = [];
let isSavingScreenshots = true;

const isReport = (value: unknown): value is Report =>
  typeof value === "object" && value !== null && "description" in value;

function answer(path: string, init?: RequestInit): Response {
  if (path.endsWith("/feedback/create")) {
    const report: unknown = JSON.parse(String(init?.body));
    if (isReport(report)) {
      reports.push(report);
    }
    return Response.json({ feedbackId: "fb_1" });
  }
  if (path.endsWith("/screenshot/upload-url")) {
    return Response.json({ uploadUrl: "https://upload.test/1" });
  }
  if (path.endsWith("/screenshot/save")) {
    return isSavingScreenshots
      ? Response.json({ screenshotId: "sc_1" })
      : Response.json({ error: "Storage is down" }, { status: 500 });
  }
  return Response.json({
    storageId: "st_1",
    workspace: { name: "Acme", slug: "acme" },
  });
}

beforeEach(() => {
  reports.length = 0;
  isSavingScreenshots = true;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
    answer(new URL(String(input)).pathname, init)
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openPanel(props: RefletFeedbackProps = {}) {
  render(
    <RefletFeedback devtools={false} publicKey="fb_pub_test" {...props} />
  );
  await waitFor(() =>
    expect(shadow().querySelector('.root[data-settling="true"]')).toBeNull()
  );
  click(launcher());
  if (props.captureOnOpen !== false) {
    await widget().findByText("Screenshot of this page");
  }
}

const writeEmail = (value: string) =>
  act(() => {
    fireEvent.change(widget().getByLabelText("Email"), { target: { value } });
  });

describe("closing the panel", () => {
  it("is ready to type as soon as it opens", async () => {
    await openPanel({ captureOnOpen: false });
    expect(shadow().activeElement).toBe(messageField());
  });

  it("never costs the reporter what they wrote", async () => {
    await openPanel({ captureOnOpen: false });
    writeMessage("Export does nothing");
    press("Close");
    expect(launcher().textContent).toBe("Resume feedback");
    click(launcher());
    expect(messageField().value).toBe("Export does nothing");
    press("Discard feedback");
    expect(launcher().textContent).toBe("Feedback");
    click(launcher());
    expect(messageField().value).toBe("");
  });

  it("starts over when nothing was written, whatever the automatic screenshot", async () => {
    const onClose = vi.fn();
    await openPanel({ onClose });
    press("Close");
    expect(launcher().textContent).toBe("Feedback");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("after sending", () => {
  it("says what arrived and who can answer, until it is closed", async () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    await openPanel({ onClose, onSubmit });
    writeMessage("Export does nothing");
    press("Send feedback");
    writeEmail("marc@example.com");
    press("Send feedback");

    expect(await widget().findByText("Feedback sent")).toBeDefined();
    expect(widget().getByText("1 screenshot")).toBeDefined();
    expect(
      widget().getByText("Acme can write to marc@example.com")
    ).toBeDefined();
    expect(reports[0]).toMatchObject({
      contactEmail: "marc@example.com",
      description: "Export does nothing",
    });
    expect(onSubmit).toHaveBeenCalledWith({ feedbackId: "fb_1" });
    expect(onClose).not.toHaveBeenCalled();

    const [closeInHead, closeButton] = widget().getAllByRole("button", {
      name: "Close",
    });
    expect(closeInHead).toBeDefined();
    if (closeButton) {
      click(closeButton);
    }
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(launcher().textContent).toBe("Feedback");
  });

  it("asks for a whole address right where it was typed", async () => {
    await openPanel({ captureOnOpen: false });
    writeMessage("Export does nothing");
    press("Send feedback");
    writeEmail("marc@gmail");
    press("Send feedback");
    expect(widget().getByRole("alert").textContent).toBe(
      "Enter a valid email address."
    );
    expect(reports).toEqual([]);

    writeEmail("marc@gmail.com");
    press("Send feedback");
    expect(await widget().findByText("Feedback sent")).toBeDefined();
    expect(reports).toMatchObject([{ contactEmail: "marc@gmail.com" }]);
  });

  it("does not send an address the reporter took back", async () => {
    await openPanel({ captureOnOpen: false });
    writeMessage("Export does nothing");
    press("Send feedback");
    writeEmail("marc@example.com");
    press("Send without email");
    expect(
      await widget().findByText("Sent without an email, so nobody can reply")
    ).toBeDefined();
    expect(reports[0]?.description).toBe("Export does nothing");
  });

  it("goes back from the email question with Escape, text and all", async () => {
    await openPanel({ captureOnOpen: false });
    writeMessage("Export does nothing");
    press("Send feedback");
    act(() => {
      fireEvent.keyDown(widget().getByLabelText("Email"), { key: "Escape" });
    });
    expect(messageField().value).toBe("Export does nothing");
  });
});

describe("a screenshot that did not get through", () => {
  const sendWithFailure = async (props: RefletFeedbackProps) => {
    isSavingScreenshots = false;
    await openPanel({ user: { id: "usr_1" }, ...props });
    writeMessage("Export does nothing");
    press("Send feedback");
    await widget().findByText("Not uploaded yet");
  };

  it("is retried without sending the report twice", async () => {
    const onSubmit = vi.fn();
    await sendWithFailure({ onSubmit });
    expect(widget().getByRole("alert").textContent).toContain(
      "screenshots are still pending"
    );
    expect(onSubmit).not.toHaveBeenCalled();
    isSavingScreenshots = true;
    press("Retry attachments");
    expect(await widget().findByText("Feedback sent")).toBeDefined();
    expect(reports).toHaveLength(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("can be left behind: the report counts as sent", async () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    await sendWithFailure({ onClose, onSubmit });
    press("Close anyway");
    expect(onSubmit).toHaveBeenCalledWith({ feedbackId: "fb_1" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(launcher().textContent).toBe("Feedback");
  });
});
