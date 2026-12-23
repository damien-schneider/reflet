import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  aDetail,
  aProposal,
  fakeApi,
  fakeWorkspace,
  renderInWorkspace,
  reviewLinks,
} from "../../testing/session-fixtures";
import { SessionReview } from "../session-review";
import { renderReview } from "./render-review";

vi.mock("../../../local/local-sessions", async () => {
  const { fakeLocalSessions } = await import(
    "../../testing/fake-local-sessions"
  );
  return fakeLocalSessions;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function footerButton(name: string) {
  const footer = screen.getByRole("button", { name: /^Prepare brief/ });
  return within(footer.parentElement ?? document.body).getByRole("button", {
    name,
  });
}

it("adds the confirmed intentions that are not on the board yet", async () => {
  const api = fakeApi({
    createFeedback: vi.fn((proposalId: string) =>
      Promise.resolve({ created: true, feedbackId: `feedback_${proposalId}` })
    ),
  });
  await renderReview(
    aDetail({
      proposals: [
        aProposal({ decision: "kept" }),
        aProposal({ decision: "kept", id: "proposal_2", need: "Rename menu" }),
        aProposal({
          decision: "kept",
          feedbackId: "feedback_old",
          id: "proposal_3",
          need: "Already on the board",
        }),
        aProposal({ decision: "pending", id: "proposal_4", need: "Pending" }),
      ],
    }),
    api
  );

  fireEvent.click(screen.getByRole("button", { name: /^Add to board\s*2$/ }));

  expect(
    await screen.findByText("Added 2 intentions to the board")
  ).toBeTruthy();
  expect(api.createFeedback).toHaveBeenCalledTimes(2);
  expect(api.createFeedback).toHaveBeenCalledWith("proposal_1");
  expect(api.createFeedback).toHaveBeenCalledWith("proposal_2");
  await waitFor(() =>
    expect(footerButton("Add to board")).toHaveProperty(
      "title",
      "Every confirmed intention is on the board"
    )
  );
});

it("keeps a session recorded under another app’s account off the board", async () => {
  const detail = aDetail({ proposals: [aProposal({ decision: "kept" })] });
  renderInWorkspace(
    <SessionReview
      isBriefOpen={false}
      links={reviewLinks()}
      sessionId="session_1"
    />,
    fakeWorkspace({
      api: fakeApi({ detail: vi.fn().mockResolvedValue(detail) }),
      canAddToBoard: false,
    })
  );
  await screen.findByRole("heading", { name: detail.session.title });

  const [onlyAddButton, ...others] = screen.getAllByRole("button", {
    name: "Add to board",
  });
  expect(others).toEqual([]);
  expect(onlyAddButton).toHaveProperty("disabled", true);
  expect(onlyAddButton).toBe(footerButton("Add to board"));
});

it("opens the brief from the confirmed intentions", async () => {
  const api = fakeApi({
    detail: vi
      .fn()
      .mockResolvedValue(
        aDetail({ proposals: [aProposal({ decision: "kept" })] })
      ),
  });
  const links = reviewLinks();
  renderInWorkspace(
    <SessionReview isBriefOpen={false} links={links} sessionId="session_1" />,
    fakeWorkspace({ api })
  );

  fireEvent.click(
    await screen.findByRole("button", { name: /^Prepare brief\s*1$/ })
  );

  expect(links.onOpenBrief).toHaveBeenCalled();
});

it("explains why briefing waits for a confirmed intention", async () => {
  await renderReview();

  for (const name of ["Prepare brief", "Add to board"]) {
    const button = footerButton(name);
    expect(button).toHaveProperty("disabled", true);
    expect(button).toHaveProperty("title", "Confirm an intention first");
  }
});

it("warns what goes with a session before deleting it", async () => {
  const api = fakeApi({ deleteSession: vi.fn().mockResolvedValue(undefined) });
  await renderReview(aDetail(), api);

  fireEvent.click(screen.getByRole("button", { name: "Session options" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Delete session" }));
  expect(
    screen.getByText(
      "Delete this session? Its recording, transcript, screenshots and intentions go, along with what later sessions added to those intentions."
    )
  ).toBeTruthy();
  expect(api.deleteSession).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() =>
    expect(api.deleteSession).toHaveBeenCalledWith("session_1")
  );
});
