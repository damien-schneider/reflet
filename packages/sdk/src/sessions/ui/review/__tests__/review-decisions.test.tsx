import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SessionApiError } from "../../../api/session-api";
import { aDetail, aProposal, fakeApi } from "../../testing/session-fixtures";
import { NEED, renderReview } from "./render-review";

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

it("confirms an intention and undoes it back to its previous decision", async () => {
  const api = fakeApi({
    decideProposal: vi
      .fn()
      .mockResolvedValueOnce(aProposal({ decision: "kept" }))
      .mockResolvedValueOnce(aProposal({ decision: "later" })),
  });
  await renderReview(
    aDetail({ proposals: [aProposal({ decision: "later" })] }),
    api
  );

  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  const notice = await screen.findByText(`Confirmed “${NEED}”`);
  fireEvent.click(
    within(notice.parentElement ?? document.body).getByRole("button", {
      name: "Undo",
    })
  );
  await waitFor(() =>
    expect(api.decideProposal).toHaveBeenLastCalledWith({
      decision: "later",
      proposalId: "proposal_1",
    })
  );
});

it("shows a decision at once and puts it back with a retry when it was not saved", async () => {
  let refuse: (error: Error) => void = () => undefined;
  const api = fakeApi({
    decideProposal: vi
      .fn()
      .mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          refuse = reject;
        })
      )
      .mockResolvedValueOnce(aProposal({ decision: "kept" })),
  });
  await renderReview(
    aDetail({ proposals: [aProposal({ decision: "later" })] }),
    api
  );
  const confirm = screen.getByRole("button", { name: "Confirm" });

  fireEvent.click(confirm);
  expect(confirm.getAttribute("aria-pressed")).toBe("true");

  await act(async () => refuse(new Error("Offline")));
  expect(confirm.getAttribute("aria-pressed")).toBe("false");
  const failure = screen.getByText("The decision was not saved: Offline");
  fireEvent.click(
    within(failure.parentElement ?? document.body).getByRole("button", {
      name: "Retry",
    })
  );
  await waitFor(() =>
    expect(confirm.getAttribute("aria-pressed")).toBe("true")
  );
  expect(api.decideProposal).toHaveBeenCalledTimes(2);
});

it("saves an edit against the revision it was made on and explains a conflict", async () => {
  const api = fakeApi({
    editProposal: vi
      .fn()
      .mockRejectedValue(
        new SessionApiError("Stale revision", { limit: null, status: 409 })
      ),
  });
  await renderReview(aDetail(), api);

  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Need" }), {
    target: { value: "Keep Save visible" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() =>
    expect(api.editProposal).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedRevision: 3,
        need: "Keep Save visible",
        proposalId: "proposal_1",
      })
    )
  );
  expect(
    await screen.findByText(
      "Someone changed this since you opened it. Reload it, then edit again."
    )
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reload" }));
  await waitFor(() => expect(api.detail).toHaveBeenCalledTimes(2));
});

it("sends a clarification as text", async () => {
  const api = fakeApi({
    clarifyProposal: vi
      .fn()
      .mockResolvedValue(
        aProposal({ refinement: { error: null, state: "running" } })
      ),
  });
  await renderReview(aDetail(), api);

  fireEvent.click(screen.getByRole("button", { name: "Show details" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Add a precision…" }), {
    target: { value: "Only on the checkout page" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Update intention" }));
  await waitFor(() =>
    expect(api.clarifyProposal).toHaveBeenCalledWith({
      expectedRevision: 3,
      proposalId: "proposal_1",
      text: "Only on the checkout page",
    })
  );
  expect(await screen.findByText("Refining…")).toBeTruthy();
});

it("merges suggested duplicates only when asked", async () => {
  const api = fakeApi({
    mergeProposals: vi.fn().mockResolvedValue(aProposal({ revision: 4 })),
  });
  await renderReview(
    aDetail({
      proposals: [
        aProposal({
          mergeSuggestion: { reason: "Same button", withIds: ["proposal_2"] },
        }),
        aProposal({ id: "proposal_2", need: "Show Save on mobile" }),
      ],
    }),
    api
  );

  expect(
    screen.getByText("Looks like the same need as “Show Save on mobile”.")
  ).toBeTruthy();
  expect(api.mergeProposals).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Merge" }));
  await waitFor(() =>
    expect(api.mergeProposals).toHaveBeenCalledWith({
      sourceIds: ["proposal_2"],
      targetId: "proposal_1",
    })
  );
});

it("confirms every undecided intention at once and undoes them together", async () => {
  const api = fakeApi({
    decideProposal: vi.fn(
      ({ decision, proposalId }: { decision: string; proposalId: string }) =>
        Promise.resolve(
          aProposal({
            decision: decision === "kept" ? "kept" : "pending",
            id: proposalId,
          })
        )
    ),
  });
  await renderReview(
    aDetail({
      proposals: [
        aProposal(),
        aProposal({ id: "proposal_2", need: "Rename menu" }),
        aProposal({ decision: "dismissed", id: "proposal_3", need: "Noise" }),
      ],
    }),
    api
  );

  fireEvent.click(screen.getByRole("button", { name: /^Confirm all\s*2$/ }));

  const notice = await screen.findByText("Confirmed 2 intentions");
  expect(api.decideProposal).toHaveBeenCalledTimes(2);
  expect(api.decideProposal).not.toHaveBeenCalledWith(
    expect.objectContaining({ proposalId: "proposal_3" })
  );
  expect(screen.queryByRole("button", { name: /^Confirm all/ })).toBeNull();
  fireEvent.click(
    within(notice.parentElement ?? document.body).getByRole("button", {
      name: "Undo",
    })
  );
  await waitFor(() => expect(api.decideProposal).toHaveBeenCalledTimes(4));
  expect(api.decideProposal).toHaveBeenLastCalledWith(
    expect.objectContaining({ decision: "pending" })
  );
});
