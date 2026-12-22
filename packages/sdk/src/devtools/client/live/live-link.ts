import type { LiveStatus } from "../../../live/protocol";
import {
  captureFrame,
  describeElementRef,
} from "../../../sessions/capture/element-ref";
import { locateElementSource } from "../element-source";
import { describeSource } from "../source-location";
import { createLiveUploads } from "./live-uploads";
import type { LiveCaptureKind } from "./page-capture";
import { startPageCapture } from "./page-capture";

export type LiveLinkSession = NonNullable<LiveStatus["session"]>;

export interface LiveLink {
  select: (element: Element, note: string | null) => Promise<void>;
  stop: () => void;
}

export function startLiveLink(
  session: LiveLinkSession,
  stopped: Set<LiveCaptureKind>
): LiveLink {
  const uploads = createLiveUploads(session.id);
  const atMs = () => Date.now() - session.startedAt;
  const capture = startPageCapture({
    atMs,
    limits: session.limits,
    stopped,
    uploads,
  });
  let isRunning = true;

  return {
    select: async (element, note) => {
      if (!isRunning) {
        throw new Error("Reflet Live is not recording.");
      }
      const pickedAtMs = atMs();
      const frame = captureFrame();
      const evidenceClientKey = capture.capturePicked(element, note);
      const ref = describeElementRef(element, { includeSource: true });
      const located = await locateElementSource(element).catch(() => null);
      const source = located ? await describeSource(located, true) : ref.source;
      await uploads.sendEvents([
        {
          atMs: pickedAtMs,
          element: { ...ref, source },
          evidenceClientKey,
          frame,
          kind: "select",
          note,
        },
      ]);
    },
    stop: () => {
      isRunning = false;
      capture.stop();
    },
  };
}
