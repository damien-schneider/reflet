import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AgentsPage } from "@/features/agents/components/agents-page";
import type { Claim } from "@/features/agents/lib/agent-work";
import {
  answer,
  resetBackend,
  sent,
  sentTo,
} from "@/features/project/testing/fake-backend";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { toId } from "@/lib/convex-helpers";

vi.mock("convex/react", async () => {
  const { fakeConvex } = await import(
    "@/features/project/testing/fake-backend"
  );
  return fakeConvex;
});
vi.mock("next/navigation", async () => {
  const { fakeNavigation } = await import(
    "@/features/project/testing/fake-navigation"
  );
  return fakeNavigation;
});

const { agent_work, api_admin } = api.feedback;
const REQUEST_ID = toId("feedback", "dark");
const HOUR = 3_600_000;

const aClaim = (edits: Partial<Claim> = {}): Claim => ({
  claimedAt: Date.now() - HOUR,
  claimedBy: "claude@macbook",
  expiresAt: Date.now() + HOUR,
  feedbackId: REQUEST_ID,
  priority: "high",
  pullRequest: null,
  title: "Dark mode",
  ...edits,
});

const withClaim = (claim: Claim) =>
  answer(agent_work.list, { claimed: [claim], next: [], recent: [] });

beforeEach(() => {
  resetBackend();
  answer(api_admin.getApiKeys, []);
});

it("releases a stuck claim after saying who loses it", async () => {
  sent.mockResolvedValue(true);
  withClaim(aClaim());
  renderInWorkspace(<AgentsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Release Dark mode" }));

  const dialog = screen.getByRole("alertdialog", {
    name: "Release Dark mode?",
  });
  expect(dialog).toHaveTextContent("claude@macbook loses the lock");
  expect(sent).not.toHaveBeenCalled();

  fireEvent.click(within(dialog).getByRole("button", { name: "Release" }));
  expect(
    await screen.findByText("Released. The request is back in the queue.")
  ).toBeVisible();
  expect(sentTo(agent_work.releaseClaim)).toEqual([{ feedbackId: REQUEST_ID }]);
});

it("lets a member watch, not release", () => {
  withClaim(aClaim());
  renderInWorkspace(<AgentsPage />, "member");
  expect(screen.getByRole("link", { name: "Dark mode" })).toHaveAttribute(
    "href",
    expect.stringContaining(REQUEST_ID)
  );
  expect(
    screen.queryByRole("button", { name: "Release Dark mode" })
  ).not.toBeInTheDocument();
});

it("links the pull request that holds a claim", () => {
  withClaim(
    aClaim({
      expiresAt: null,
      pullRequest: { number: 214, url: "https://github.com/acme/app/pull/214" },
    })
  );
  renderInWorkspace(<AgentsPage />);
  expect(
    screen.getByRole("link", { name: "Pull request #214" })
  ).toHaveAttribute("href", "https://github.com/acme/app/pull/214");
});

it("puts a new secret in the login command, and forgets it", async () => {
  sent.mockResolvedValue({ publicKey: "fb_pub_1", secretKey: "fb_sec_1" });
  answer(agent_work.list, { claimed: [], next: [], recent: [] });
  renderInWorkspace(<AgentsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Generate key" }));

  expect(
    await screen.findByText("npx reflet-cli login --api-key fb_sec_1")
  ).toBeVisible();
  expect(sentTo(api_admin.generateApiKeys)).toEqual([
    { name: "CLI", organizationId: ORG_ID, source: "cli" },
  ]);
  fireEvent.click(screen.getByRole("button", { name: "I ran it" }));
  await waitFor(() =>
    expect(screen.queryByText(/fb_sec_1/)).not.toBeInTheDocument()
  );
});
