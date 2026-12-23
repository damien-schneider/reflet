import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { SessionDetail } from "../../../protocol";
import { pendingUploads } from "../../testing/fake-local-sessions";
import {
  aDetail,
  anEvidence,
  aSegment,
  aSummary,
  fakeApi,
  fakeWorkspace,
  renderInWorkspace,
  reviewLinks,
} from "../../testing/session-fixtures";
import { SessionReview } from "../session-review";
import { NEED, renderReview } from "./render-review";

vi.mock("../../../local/local-sessions", async () => {
  const { fakeLocalSessions } = await import(
    "../../testing/fake-local-sessions"
  );
  return fakeLocalSessions;
});

afterEach(() => {
  cleanup();
  pendingUploads.set(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("opens on the intentions", async () => {
  await renderReview();
  expect(
    screen
      .getByRole("tab", { name: /^Intentions/ })
      .getAttribute("aria-selected")
  ).toBe("true");
  expect(screen.getByText(NEED)).toBeTruthy();
});

it("shows what finished uploading after the analysis without a reload", async () => {
  pendingUploads.set(1);
  const api = await renderReview(aDetail({ evidence: [] }));
  expect(screen.getByText("Uploading")).toBeTruthy();
  api.detail = vi.fn().mockResolvedValue(aDetail({ evidence: [anEvidence()] }));

  act(() => pendingUploads.set(0));

  expect(
    await screen.findByRole("tab", { name: /^Screenshots\s*1$/ })
  ).toBeTruthy();
  expect(screen.queryByRole("list", { name: "Processing" })).toBeNull();
});

function processingRows() {
  const steps = screen.getByRole("list", { name: "Processing" });
  return within(steps)
    .getAllByRole("listitem")
    .map((row) => [row.textContent, row.dataset.state]);
}

it("shows which step the session is at while the AI waits for the transcript", async () => {
  const session = aSummary({
    analysis: { ...aSummary().analysis, state: "waiting" },
  });
  await renderReview(
    aDetail({
      proposals: [],
      segments: [
        aSegment(),
        aSegment({
          id: "segment_2",
          transcription: { attempts: 1, error: null, state: "running" },
        }),
      ],
      session: { ...session, canEdit: true, gaps: [], startUrl: null },
    })
  );

  expect(processingRows()).toEqual([
    ["Uploaded", "done"],
    ["Transcribing your voice", "active"],
    ["Find intentions with AI", "waiting"],
  ]);
  expect(
    screen
      .getByRole("progressbar", { name: "Transcribing your voice" })
      .getAttribute("aria-valuetext")
  ).toBe("1 of 2 passages");
});

it("does not offer to analyze a finished session whose analysis is still queued for upload", async () => {
  pendingUploads.set(2);
  const session = aSummary({
    analysis: { ...aSummary().analysis, analyzedRevision: null, state: "idle" },
  });
  await renderReview(
    aDetail({
      proposals: [],
      segments: [],
      session: { ...session, canEdit: true, gaps: [], startUrl: null },
    })
  );

  expect(processingRows()).toEqual([
    ["Uploading", "active"],
    ["Transcribe your voice", "waiting"],
    ["Find intentions with AI", "waiting"],
  ]);
  expect(screen.queryByRole("button", { name: "Analyze" })).toBeNull();
});

it("offers to retry a failed analysis instead of claiming there were no intentions", async () => {
  const session = aSummary({
    analysis: {
      ...aSummary().analysis,
      error: "The model timed out.",
      state: "failed",
    },
  });
  const api = fakeApi({ analyze: vi.fn().mockResolvedValue(session.analysis) });
  await renderReview(
    aDetail({
      proposals: [],
      session: { ...session, canEdit: true, gaps: [], startUrl: null },
    }),
    api
  );

  expect(
    screen.getByText("Analysis failed: The model timed out.")
  ).toBeTruthy();
  expect(screen.queryByText(/No request stood out/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(api.analyze).toHaveBeenCalledWith("session_1"));
});

it("says the analysis found nothing once every step is done", async () => {
  await renderReview(aDetail({ proposals: [] }));

  expect(
    screen.getByText("No request stood out in this session.")
  ).toBeTruthy();
  expect(screen.queryByRole("list", { name: "Processing" })).toBeNull();
});

it("shows intentions being found while the session is still recording", async () => {
  await renderReview(
    aDetail({
      marks: [],
      proposals: [],
      segments: [],
      session: {
        ...aDetail().session,
        analysis: { ...aDetail().session.analysis, state: "running" },
        collection: "recording",
      },
    })
  );

  expect(screen.getByText("Finding intentions with AI…")).toBeTruthy();
  expect(screen.queryByText(/Nothing was said/)).toBeNull();
});

it("shows the finished analysis even when each refresh takes longer than the poll interval", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  const analyzing = aDetail({
    proposals: [],
    session: {
      ...aDetail().session,
      analysis: { ...aDetail().session.analysis, state: "running" },
    },
  });
  const SLOW_ANSWER_MS = 3000;
  const STEP_MS = 250;
  const WATCHED_MS = 12_000;
  const answers = [analyzing, aDetail()];
  const api = fakeApi({
    detail: vi.fn(() => {
      const answer = answers.length > 1 ? answers.shift() : answers[0];
      return new Promise<SessionDetail>((resolve) =>
        setTimeout(() => resolve(answer ?? aDetail()), SLOW_ANSWER_MS)
      );
    }),
  });
  renderInWorkspace(
    <SessionReview
      isBriefOpen={false}
      links={reviewLinks()}
      sessionId="session_1"
    />,
    fakeWorkspace({ api })
  );

  for (let elapsed = 0; elapsed < WATCHED_MS; elapsed += STEP_MS) {
    await act(() => vi.advanceTimersByTimeAsync(STEP_MS));
  }

  expect(screen.getByText(NEED)).toBeTruthy();
  expect(api.detail).toHaveBeenCalledTimes(2);
});
