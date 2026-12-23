import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureViewport } from "../../../feedback/core/capture";
import { SessionApiError } from "../../../sessions/api/session-api";
import type { SessionLimits } from "../../../sessions/protocol";
import type { LiveUploads } from "./live-uploads";
import type { LiveCaptureKind } from "./page-capture";
import { startPageCapture } from "./page-capture";

vi.mock("../../../feedback/core/capture", () => ({
  captureViewport: vi.fn(),
  releaseCapture: vi.fn(),
  WIDGET_MARKER: "data-reflet-widget",
}));

const FLUSH_MS = 5000;
const LIMITS: SessionLimits = {
  audioRetentionMs: 0,
  maxDurationMs: 60_000,
  maxEvents: 1000,
  maxEventsPerBatch: 100,
  maxEvidence: 50,
  maxImageBytes: 1000,
  maxLocalBufferBytes: 1000,
  maxSegmentBytes: 1000,
  maxSegmentMs: 1000,
  maxSegments: 10,
  minAutoCaptureIntervalMs: 1000,
  warnBeforeLimitMs: 1000,
};

const refusedForGood = () =>
  new SessionApiError("Over the limit", { limit: null, status: 413 });

let stopCapture: () => void = () => undefined;

function capturePage(stopped = new Set<LiveCaptureKind>()) {
  const uploads = {
    sendEvents: vi.fn<LiveUploads["sendEvents"]>((events) =>
      Promise.resolve({
        accepted: events.length,
        dropped: 0,
        limitReached: false,
      })
    ),
    sendEvidence: vi.fn<LiveUploads["sendEvidence"]>(() => Promise.resolve()),
  } satisfies LiveUploads;
  const capture = startPageCapture({
    atMs: () => Date.now(),
    limits: LIMITS,
    stopped,
    uploads,
  });
  stopCapture = capture.stop;
  const sentKinds = () =>
    uploads.sendEvents.mock.calls.flatMap(([events]) =>
      events.map((event) => event.kind)
    );
  return { capture, sentKinds, stopped, uploads };
}

function clickButton() {
  const button = document.createElement("button");
  document.body.append(button);
  button.click();
  return button;
}

beforeEach(() => {
  vi.useFakeTimers({ now: 10_000 });
  vi.mocked(captureViewport).mockResolvedValue(null);
});

afterEach(() => {
  stopCapture();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("startPageCapture", () => {
  it("sends clicks and returns to the page in batches", async () => {
    const { sentKinds } = capturePage();
    clickButton();
    window.dispatchEvent(new Event("focus"));
    expect(sentKinds()).toEqual([]);
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(sentKinds()).toEqual(["click", "navigation"]);
  });

  it("stops recording events once the session has no room left", async () => {
    const { sentKinds, stopped, uploads } = capturePage();
    uploads.sendEvents.mockRejectedValueOnce(refusedForGood());
    clickButton();
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(stopped).toEqual(new Set(["events"]));

    clickButton();
    window.dispatchEvent(new Event("focus"));
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(sentKinds()).toEqual(["click"]);
  });

  it("goes on after a failure that is not a limit", async () => {
    const { sentKinds, stopped, uploads } = capturePage();
    uploads.sendEvents.mockRejectedValueOnce(new Error("Offline"));
    clickButton();
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    clickButton();
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(stopped.size).toBe(0);
    expect(sentKinds()).toEqual(["click", "click"]);
  });

  it("takes no screenshot of a picked element past the screenshot limit", async () => {
    const { capture, stopped, uploads } = capturePage();
    uploads.sendEvidence.mockRejectedValueOnce(refusedForGood());
    const button = clickButton();
    expect(capture.capturePicked(button, "Here")).toEqual(expect.any(String));
    await vi.advanceTimersByTimeAsync(0);
    expect(stopped).toEqual(new Set(["evidence"]));
    expect(capture.capturePicked(button, "Again")).toBeNull();
  });

  it("leaves off what an earlier capture of the session already stopped", async () => {
    const { capture, sentKinds } = capturePage(new Set(["events", "evidence"]));
    const button = clickButton();
    window.dispatchEvent(new Event("focus"));
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(sentKinds()).toEqual([]);
    expect(capture.capturePicked(button, null)).toBeNull();
  });

  it("sends what is waiting when it stops, then nothing more", async () => {
    const { capture, sentKinds } = capturePage();
    clickButton();
    capture.stop();
    expect(sentKinds()).toEqual(["click"]);

    clickButton();
    window.dispatchEvent(new Event("focus"));
    await vi.advanceTimersByTimeAsync(FLUSH_MS);
    expect(sentKinds()).toEqual(["click"]);
  });
});
