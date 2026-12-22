import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";
import { ConnectDevtoolsContent } from "./connect-devtools-content";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/features/auth/components/unified-auth/unified-auth-form", () => ({
  default: () => null,
}));

const { approve, getConnectTarget } = api.devtools.connect;

beforeEach(resetConvex);

it("rejects a remote redirect before asking the member to sign in or approve", () => {
  const target = vi.fn(() => ({ kind: "notMember" as const }));
  answer(getConnectTarget, target);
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
  expect(target).not.toHaveBeenCalled();
});

it("shows the server’s reason when approving the connection fails", async () => {
  answer(getConnectTarget, { kind: "ready", organizationName: "Acme" });
  refuse(
    approve,
    new ConvexError(
      "You’re not a member of the workspace that owns this widget."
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
      "You’re not a member of the workspace that owns this widget."
    )
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "Connect" })).toBeTruthy();
});
