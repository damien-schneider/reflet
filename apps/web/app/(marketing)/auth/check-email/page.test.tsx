import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mockSendVerificationEmail = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("email=sam@acme.test"),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    sendVerificationEmail: (input: unknown) => mockSendVerificationEmail(input),
  },
}));

import CheckEmailPage from "./page";

describe("CheckEmailPage", () => {
  it("tells the person why a resend was refused instead of claiming it was sent", async () => {
    const user = userEvent.setup();
    mockSendVerificationEmail.mockResolvedValue({
      data: null,
      error: { message: "Too many requests. Try again later.", status: 429 },
    });

    render(<CheckEmailPage />);
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );

    expect(
      await screen.findByText("Too many requests. Try again later.")
    ).toBeVisible();
    expect(screen.queryByText(/Email sent/)).toBeNull();
  });
});
