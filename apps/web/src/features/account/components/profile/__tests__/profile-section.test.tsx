import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { toast } from "@ctrl-ui/react/ui/toast";
import { ProfileSection } from "@/features/account/components/profile/profile-section";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";

const PICTURE = "https://example.com/jane.jpg";
const jane = { email: "jane@test.com", image: PICTURE, name: "Jane Doe" };

beforeEach(() => {
  vi.clearAllMocks();
  resetAuthClient();
});

const saveButton = () => screen.getByRole("button", { name: "Save changes" });

describe("ProfileSection", () => {
  it("starts from what is saved, with nothing to save yet", () => {
    render(<ProfileSection user={jane} />);
    expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe");
    expect(screen.getByLabelText("Picture")).toHaveValue(PICTURE);
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("saves a new name and keeps the picture", async () => {
    const user = userEvent.setup();
    render(<ProfileSection user={jane} />);
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Jane Roe");
    await user.click(saveButton());

    expect(authClient.updateUser).toHaveBeenCalledWith({
      image: PICTURE,
      name: "Jane Roe",
    });
    expect(toast.success).toHaveBeenCalledWith("Profile saved");
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("takes the picture away when its address is cleared", async () => {
    const user = userEvent.setup();
    render(<ProfileSection user={jane} />);
    await user.clear(screen.getByLabelText("Picture"));
    await user.click(saveButton());

    expect(authClient.updateUser).toHaveBeenCalledWith({
      image: null,
      name: "Jane Doe",
    });
  });

  it("keeps the edit when the server refuses it", async () => {
    const user = userEvent.setup();
    authClient.updateUser.mockResolvedValue(
      refused({ message: "Name is too long" })
    );
    render(<ProfileSection user={jane} />);
    await user.type(screen.getByLabelText("Name"), " Junior");
    await user.click(saveButton());

    expect(toast.error).toHaveBeenCalledWith("Name is too long");
    expect(screen.getByLabelText("Name")).toHaveValue("Jane Doe Junior");
    expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
  });

  it("asks for a name before it saves", async () => {
    const user = userEvent.setup();
    render(<ProfileSection user={jane} />);
    await user.clear(screen.getByLabelText("Name"));
    await user.click(saveButton());

    expect(await screen.findByText("Enter your name")).toBeVisible();
    expect(authClient.updateUser).not.toHaveBeenCalled();
  });
});
