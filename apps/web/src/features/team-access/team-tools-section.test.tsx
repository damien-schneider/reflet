import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { answerPart, resetConvex, sentTo } from "@/testing/fake-convex";
import { TeamToolsSection } from "./team-tools-section";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { listMine, revoke } = api.team_access.tokens;

beforeEach(resetConvex);

it("shows where and until when team tools are signed in, and revokes that app", () => {
  answerPart(listMine, [
    {
      _id: "team-token-1",
      createdAt: Date.UTC(2026, 9, 10, 12),
      expiresAt: Date.UTC(2026, 9, 17, 12),
      lastUsedAt: Date.UTC(2026, 9, 11, 12),
      organizationName: "Acme",
      origin: "https://app.acme.com",
    },
  ]);
  render(<TeamToolsSection />);

  expect(screen.getByText("https://app.acme.com")).toBeTruthy();
  expect(screen.getByText(/Acme · Signed in/)).toBeTruthy();
  expect(screen.getByText("Oct 10, 2026")).toBeTruthy();
  expect(screen.getByText("Oct 17, 2026")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", { name: "Revoke https://app.acme.com" })
  );
  expect(sentTo(revoke)).toEqual([{ tokenId: "team-token-1" }]);
});
