import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, expect, it, vi } from "vitest";
import { ConnectDevtoolsContent } from "./connect-devtools-content";

const { useAction, useQuery } = vi.hoisted(() => ({
  useAction: vi.fn(),
  useQuery: vi.fn<() => unknown>(() => ({ kind: "notMember" })),
}));
vi.mock("convex/react", () => ({ useAction, useQuery }));
vi.mock("@/features/auth/components/unified-auth/unified-auth-form", () => ({
  default: () => null,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("rejects a remote redirect before asking the member to sign in or approve", () => {
  render(
    <ConnectDevtoolsContent
      client={null}
      codeChallenge={"c".repeat(43)}
      publicKey="fb_pub_test"
      redirectUri="https://evil.example/api/reflet-devtools/connect/callback"
      state={"s".repeat(43)}
    />
  );
  expect(screen.getByText(/Start again from the devtools panel/)).toBeTruthy();
  expect(useQuery).not.toHaveBeenCalled();
});

it("shows the server's reason when approving the connection fails", async () => {
  useQuery.mockReturnValue({ kind: "ready", organizationName: "Acme" });
  useAction.mockReturnValue(() =>
    Promise.reject(
      new ConvexError(
        "You're not a member of the organization that owns this widget."
      )
    )
  );
  render(
    <ConnectDevtoolsContent
      client={null}
      codeChallenge={"c".repeat(43)}
      publicKey="fb_pub_test"
      redirectUri="http://localhost:3000/api/reflet-devtools/connect/callback"
      state={"s".repeat(43)}
    />
  );

  fireEvent.click(screen.getByRole("button", { name: "Connect" }));

  expect(
    await screen.findByText(
      "You're not a member of the organization that owns this widget."
    )
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "Connect" })).toBeTruthy();
});
