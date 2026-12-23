import { api } from "@reflet/backend/convex/_generated/api";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { DevtoolsConnectionsSection } from "@/features/account/components/access/devtools-connections-section";
import { answer, answerPart, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { listMine, revoke } = api.devtools.tokens;

beforeEach(() => {
  resetConvex();
  answerPart(listMine, [
    {
      _id: "token-1",
      label: "localhost:3000",
      lastUsedAt: 1_790_000_000_000,
      organizationName: "Acme",
    },
  ]);
});

it("blocks duplicate revokes while pending and lets the member retry a failed revoke", async () => {
  let failRevoke = (_error: Error) => {};
  answer(
    revoke,
    () =>
      new Promise((_resolve, reject) => {
        failRevoke = reject;
      })
  );
  render(<DevtoolsConnectionsSection />);
  const button = screen.getByRole("button", { name: "Revoke localhost:3000" });
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(button);
  expect(sentTo(revoke)).toHaveLength(1);
  await act(async () => failRevoke(new ConvexError("Connection unavailable")));
  expect(screen.getByRole("alert")).toHaveTextContent("Connection unavailable");
  expect(button).not.toHaveAttribute("aria-disabled", "true");
});
