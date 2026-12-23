import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureViewport, releaseCapture } from "../core/capture";
import { submitWidgetFeedback } from "../core/submit";
import type { CapturedImage } from "../types";
import type { WidgetState } from "../ui/use-widget-state";
import { useWidgetState } from "../ui/use-widget-state";

vi.mock("../core/capture", () => ({
  capturedViewportSize: vi.fn(() => ({ height: 768, width: 1024 })),
  captureViewport: vi.fn(),
  releaseCapture: vi.fn(),
}));

vi.mock("../core/annotation-renderer", () => ({
  renderAnnotatedImage: vi.fn(async () => screenshot()),
}));

function screenshot(): CapturedImage {
  return {
    blob: new Blob(["image"]),
    height: 600,
    mimeType: "image/png",
    objectUrl: `blob:${crypto.randomUUID()}`,
    width: 800,
  };
}

function imageIn({ activeScreenshot }: WidgetState): CapturedImage | null {
  return activeScreenshot?.image ?? null;
}

function mount() {
  return renderHook(() =>
    useWidgetState({ captureOnOpen: false, publicKey: "fb_pub_test" })
  );
}

beforeEach(() => {
  vi.mocked(captureViewport).mockImplementation(async () => screenshot());
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("retaking a screenshot", () => {
  it("clears drawings from the old screenshot only after the replacement succeeds", async () => {
    const { result } = mount();
    act(() => result.current.takeCapture());
    await waitFor(() => expect(imageIn(result.current)).not.toBeNull());
    act(() =>
      result.current.setAnnotations([
        {
          color: "#ef4444",
          end: { x: 50, y: 50 },
          id: "mark",
          start: { x: 0, y: 0 },
          tool: "rectangle",
        },
      ])
    );
    let finishCapture: ((image: CapturedImage | null) => void) | undefined;
    const nextCapture = new Promise<CapturedImage | null>((resolve) => {
      finishCapture = resolve;
    });
    vi.mocked(captureViewport).mockReturnValue(nextCapture);
    const id = result.current.activeScreenshot?.id;
    if (!id) {
      throw new Error("Screenshot missing");
    }
    act(() => result.current.retakeCapture(id));
    expect(result.current.annotations).toHaveLength(1);
    await act(async () => finishCapture?.(screenshot()));
    expect(result.current.annotations).toHaveLength(0);
  });

  it("retains the old screenshot and tells the reporter when retaking fails", async () => {
    const { result } = mount();
    act(() => result.current.takeCapture());
    await waitFor(() => expect(imageIn(result.current)).not.toBeNull());
    const original = imageIn(result.current);
    vi.mocked(captureViewport).mockResolvedValue(null);
    const id = result.current.activeScreenshot?.id;
    if (!id) {
      throw new Error("Screenshot missing");
    }
    act(() => result.current.retakeCapture(id));
    await waitFor(() => expect(result.current.isCapturing).toBe(false));
    expect(imageIn(result.current)).toBe(original);
    expect(result.current.error).toContain("Screenshot unavailable");
  });

  it("releases a late capture after the reporter cancels the feedback", async () => {
    let finishCapture: ((image: CapturedImage | null) => void) | undefined;
    const nextCapture = new Promise<CapturedImage | null>((resolve) => {
      finishCapture = resolve;
    });
    vi.mocked(captureViewport).mockReturnValue(nextCapture);
    const { result } = mount();
    act(() => result.current.takeCapture());
    act(() => result.current.close());
    const lateCapture = screenshot();
    await act(async () => finishCapture?.(lateCapture));
    expect(imageIn(result.current)).toBeNull();
    expect(releaseCapture).toHaveBeenCalledWith(lateCapture);
  });
});

it("adds a second capture without replacing the first image or its drawing", async () => {
  const { result } = mount();
  act(() => result.current.takeCapture());
  await waitFor(() => expect(imageIn(result.current)).not.toBeNull());
  const first = imageIn(result.current);
  act(() =>
    result.current.setAnnotations([
      {
        color: "#ef4444",
        end: { x: 50, y: 50 },
        id: "first-mark",
        start: { x: 0, y: 0 },
        tool: "rectangle",
      },
    ])
  );
  act(() => result.current.takeCapture());
  await waitFor(() => expect(result.current.isCapturing).toBe(false));
  expect(result.current.screenshots).toHaveLength(2);
  expect(result.current.screenshots[0]?.image).toBe(first);
  expect(result.current.screenshots[0]?.annotations).toHaveLength(1);
  expect(result.current.screenshots[1]?.annotations).toHaveLength(0);
});

it("removes only the chosen image and releases the others when the draft closes", async () => {
  const { result } = mount();
  act(() => result.current.takeCapture());
  await waitFor(() => expect(result.current.screenshots).toHaveLength(1));
  act(() => result.current.takeCapture());
  await waitFor(() => expect(result.current.screenshots).toHaveLength(2));
  const [first, second] = result.current.screenshots;
  if (!(first && second)) {
    throw new Error("Captures missing");
  }
  act(() => result.current.removeCapture(first.id));
  expect(result.current.screenshots).toEqual([second]);
  expect(releaseCapture).toHaveBeenCalledWith(first.image);
  expect(releaseCapture).not.toHaveBeenCalledWith(second.image);
  act(() => result.current.close());
  expect(result.current.screenshots).toEqual([]);
  expect(releaseCapture).toHaveBeenCalledWith(second.image);
});

it("ignores repeated capture clicks while an image is being taken", async () => {
  const { result } = mount();
  act(() => {
    result.current.takeCapture();
    result.current.takeCapture();
  });
  await waitFor(() => expect(result.current.screenshots).toHaveLength(1));
  expect(captureViewport).toHaveBeenCalledTimes(1);
});

it("submits exactly the two previews after taking a screenshot and picking an element", async () => {
  const { result } = mount();
  act(() => result.current.takeCapture());
  await waitFor(() => expect(result.current.screenshots).toHaveLength(1));
  const element = document.createElement("button");
  element.textContent = "Viewers";
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, 20, 120, 40)
  );
  await act(() => result.current.selectElement(element, "Show the viewers"));
  expect(result.current.screenshots).toHaveLength(2);

  const saveScreenshot = vi.fn(async () => ({ screenshotId: "saved" }));
  const uploadImage = vi.fn(async () => "storage");
  await submitWidgetFeedback(
    {
      create: async () => ({ feedbackId: "feedback", isApproved: true }),
      getScreenshotUploadUrl: async () => ({
        uploadUrl: "https://upload.test",
      }),
      saveScreenshot,
      uploadImage,
    },
    {
      context: {},
      isAnonymous: false,
      message: "Show the viewers",
      screenshots: result.current.screenshots,
    }
  );

  expect(saveScreenshot).toHaveBeenCalledTimes(2);
  expect(saveScreenshot).toHaveBeenLastCalledWith(
    expect.objectContaining({
      annotatedStorageId: "storage",
      annotations: [expect.objectContaining({ type: "rectangle" })],
      filename: "screenshot-2.png",
    })
  );
  expect(uploadImage).toHaveBeenCalledTimes(3);
  expect(captureViewport).toHaveBeenCalledTimes(2);
  expect(result.current.screenshots[1]?.selection?.comment).toBe(
    "Show the viewers"
  );
});

it("discards an element capture that finishes after the reporter closes the widget", async () => {
  const { result } = mount();
  let finishCapture: ((image: CapturedImage | null) => void) | undefined;
  vi.mocked(captureViewport).mockReturnValue(
    new Promise((resolve) => {
      finishCapture = resolve;
    })
  );
  const element = document.createElement("button");
  act(() => {
    result.current.selectElement(element);
  });
  act(() => result.current.close());
  const lateCapture = screenshot();
  await act(async () => finishCapture?.(lateCapture));
  expect(result.current.screenshots).toEqual([]);
  expect(result.current.isCapturing).toBe(false);
  expect(releaseCapture).toHaveBeenCalledWith(lateCapture);
});
