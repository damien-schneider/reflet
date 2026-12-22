import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ changeEmail: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: auth }));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));

import { toast } from "@ctrl-ui/react/ui/toast";
import { EmailSection } from "@/features/account/components/profile/email-section";

afterEach(() => {
  vi.clearAllMocks();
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
    auth.changeEmail.mockResolvedValue({ data: {}, error: null });
    render(<EmailSection email="current@test.com" />);
    await askFor("new@example.com");

    expect(auth.changeEmail).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/dashboard/account`,
      newEmail: "new@example.com",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Check new@example.com for a link to confirm the change."
    );
    expect(screen.getByLabelText("New email")).toHaveValue("");
  });

  it("shows why it was refused instead of a place to confirm", async () => {
    auth.changeEmail.mockResolvedValue({
      data: null,
      error: { message: "Email already in use" },
    });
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
    expect(auth.changeEmail).not.toHaveBeenCalled();
  });
});
