import { screen } from "@testing-library/react";
import { vi } from "vitest";
import type { SessionDetail } from "../../../protocol";
import {
  aDetail,
  fakeApi,
  fakeWorkspace,
  renderInWorkspace,
  reviewLinks,
} from "../../testing/session-fixtures";
import { SessionReview } from "../session-review";

/** What the intention in `aProposal` asks for. */
export const NEED = "Make the Save button visible on small screens";

export async function renderReview(
  detail: SessionDetail = aDetail(),
  api = fakeApi()
) {
  api.detail = vi.fn().mockResolvedValue(detail);
  renderInWorkspace(
    <SessionReview
      isBriefOpen={false}
      links={reviewLinks()}
      sessionId="session_1"
    />,
    fakeWorkspace({ api })
  );
  await screen.findByRole("heading", { name: detail.session.title });
  return api;
}
