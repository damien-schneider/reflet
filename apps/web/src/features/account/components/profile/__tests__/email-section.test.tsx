import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));

import { toast } from "@ctrl-ui/react/ui/toast";
import { EmailSection } from "@/features/account/components/profile/email-section";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";

beforeEach(() => {
  vi.clearAllMocks();
  resetAuthClient();
});

const askFor = async (email: string) => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("New email"), email);
  await user.click(screen.getByRole("button", { name: "Change email" }));
};

describe("EmailSection", () => {
  it("names the address you sign in with", () => {
    render(<EmailSection email="current@test.com" />);
    expect(
      screen.getByText("You sign in with current@test.com.")
    ).toBeVisible();
  });

  it("says when no email is linked", () => {
    render(<EmailSection email={null} />);
    expect(
      screen.getByText("No email address is linked to this account.")
    ).toBeVisible();
  });

  it("asks for the change and says where to confirm it", async () => {
    window.history.replaceState(null, "", "/acme/account");
    render(<EmailSection email="current@test.com" />);
    await askFor("new@example.com");

    expect(authClient.changeEmail).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/acme/account`,
      newEmail: "new@example.com",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Check new@example.com for a link to confirm the change."
    );
    expect(screen.getByLabelText("New email")).toHaveValue("");
  });

  it("shows why it was refused instead of a place to confirm", async () => {
    authClient.changeEmail.mockResolvedValue(
      refused({ message: "Email already in use" })
    );
    render(<EmailSection email="current@test.com" />);
    await askFor("taken@example.com");

    expect(toast.error).toHaveBeenCalledWith("Email already in use");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("does not send something that is not an address", async () => {
    render(<EmailSection email="current@test.com" />);
    await askFor("nope");

    expect(
      await screen.findByText("Enter a valid email address")
    ).toBeVisible();
    expect(authClient.changeEmail).not.toHaveBeenCalled();
  });
});
