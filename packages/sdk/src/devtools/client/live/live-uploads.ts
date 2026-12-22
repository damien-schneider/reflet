import type { EventsResult } from "../../../sessions/api/session-api";
import {
  createSessionApi,
  SessionApiError,
} from "../../../sessions/api/session-api";
import {
  transportOver,
  uploadSessionBlob,
} from "../../../sessions/api/session-transports";
import type { CapturedEvidence } from "../../../sessions/capture/page/evidence-scheduler";
import { evidenceBody } from "../../../sessions/local/outbox-operations";
import type { SessionEvent } from "../../../sessions/protocol";
import { evidencePayload } from "../../../sessions/recorder/live/session-payloads";
import { newLocalId } from "../local-id";
import { liveTransport } from "./live-route";

export interface LiveUploads {
  sendEvents: (events: SessionEvent[]) => Promise<EventsResult>;
  sendEvidence: (captured: CapturedEvidence) => Promise<void>;
}

export function createLiveUploads(sessionId: string): LiveUploads {
  const api = createSessionApi(transportOver(liveTransport));
  return {
    sendEvents: (events) =>
      api.events({ clientKey: newLocalId(), events, sessionId }),
    sendEvidence: async (captured) => {
      const payload = evidencePayload(captured);
      const blob = payload.image?.blob ?? null;
      const storageId = blob
        ? await uploadSessionBlob(
            await api.uploadUrl({ kind: "image", sessionId }),
            blob
          )
        : null;
      await api.addEvidence(evidenceBody(payload, sessionId, storageId));
    },
  };
}

/** Sending again would be refused too: the session has used up this allowance. */
export function isSessionLimit(error: unknown): boolean {
  return (
    error instanceof SessionApiError &&
    (error.status === 413 || error.limit !== null)
  );
}
