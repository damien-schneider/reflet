import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  authClient,
  refused,
  resetAuthClient,
  signInAs,
} from "@/testing/fake-auth-client";

function Who() {
  return <p>{authClient.useSession().data?.user.email ?? "nobody"}</p>;
}

beforeEach(resetAuthClient);

describe("the fake auth client", () => {
  it("updates the page when somebody signs in or leaves", () => {
    render(<Who />);
    signInAs({ email: "maya@acme.test" });
    expect(screen.getByText("maya@acme.test")).toBeVisible();
    signInAs(null);
    expect(screen.getByText("nobody")).toBeVisible();
  });

  it("lets every request through until one is refused, and again after a reset", async () => {
    expect(await authClient.signIn.email()).toEqual({ data: {}, error: null });

    authClient.signIn.email.mockResolvedValue(refused({ status: 401 }));
    expect(await authClient.signIn.email()).toEqual({
      data: null,
      error: { status: 401 },
    });

    resetAuthClient();
    expect(authClient.signIn.email).not.toHaveBeenCalled();
    expect(await authClient.signIn.email()).toEqual({ data: {}, error: null });
  });
});
