import { captureFrame } from "../../../sessions/capture/element-ref";
import type { EvidenceScheduler } from "../../../sessions/capture/page/evidence-scheduler";
import { createEvidenceScheduler } from "../../../sessions/capture/page/evidence-scheduler";
import { startInteractionRecorder } from "../../../sessions/capture/page/interaction-recorder";
import type { SessionLimits } from "../../../sessions/protocol";
import type { EventBatcher } from "../../../sessions/recorder/live/event-batcher";
import {
  createEventBatcher,
  eventBatchSize,
} from "../../../sessions/recorder/live/event-batcher";
import type { LiveUploads } from "./live-uploads";
import { isSessionLimit } from "./live-uploads";

export type LiveCaptureKind = "events" | "evidence";

export interface PageCaptureOptions {
  atMs: () => number;
  limits: SessionLimits;
  /** Kinds that reached the session's limit. The caller keeps it, so a restarted capture leaves them off. */
  stopped: Set<LiveCaptureKind>;
  uploads: LiveUploads;
}

export interface PageCapture {
  /** The key of the screenshot being taken, or null when none is. */
  capturePicked: (element: Element, note: string | null) => string | null;
  stop: () => void;
}

function createSenders(
  { atMs, limits, uploads }: PageCaptureOptions,
  stopKind: (kind: LiveCaptureKind) => void
): { batcher: EventBatcher; scheduler: EvidenceScheduler } {
  const stopAtLimit = (kind: LiveCaptureKind) => (error: unknown) => {
    if (isSessionLimit(error)) {
      stopKind(kind);
    }
  };
  return {
    batcher: createEventBatcher({
      maxBatchEvents: eventBatchSize(limits),
      onBatch: (events) => {
        uploads
          .sendEvents(events)
          .then((result) => {
            if (result.limitReached) {
              stopKind("events");
            }
          })
          .catch(stopAtLimit("events"));
      },
    }),
    scheduler: createEvidenceScheduler({
      atMs,
      includeSource: true,
      limits,
      onEvidence: (captured) => {
        uploads.sendEvidence(captured).catch(stopAtLimit("evidence"));
      },
    }),
  };
}

/** Records what happens on the page and sends it, until a limit or `stop` ends it. */
export function startPageCapture(options: PageCaptureOptions): PageCapture {
  const { atMs, stopped } = options;
  const listening = new AbortController();
  const { batcher, scheduler } = createSenders(options, (kind) => {
    stopped.add(kind);
    if (kind === "events") {
      interactions?.stop();
    }
  });
  const interactions = stopped.has("events")
    ? null
    : startInteractionRecorder({
        atMs,
        includeSource: true,
        onEvent: (event) => {
          batcher.add(event);
          if (event.kind === "click") {
            scheduler.clicked();
          }
        },
        onLongHover: (element) =>
          stopped.has("evidence") ? null : scheduler.hovered(element),
      });
  const recordReturnToPage = () => {
    if (!stopped.has("events")) {
      batcher.add({ atMs: atMs(), frame: captureFrame(), kind: "navigation" });
    }
    if (!stopped.has("evidence")) {
      scheduler.navigated();
    }
  };
  window.addEventListener("focus", recordReturnToPage, {
    signal: listening.signal,
  });

  return {
    capturePicked: (element, note) =>
      stopped.has("evidence")
        ? null
        : scheduler.capture({ element, note, trigger: "select" }),
    stop: () => {
      listening.abort();
      interactions?.stop();
      scheduler.cancelPending();
      batcher.flushAll();
      batcher.stop();
    },
  };
}
