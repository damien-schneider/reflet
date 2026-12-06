import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockUpdate = vi.fn();
const mockReplace = vi.fn();
const org = vi.hoisted(() => ({
  _id: "org1",
  isPublic: false,
  name: "Acme",
  slug: "acme",
}));

vi.mock("convex/react", () => ({
  useMutation: () => mockUpdate,
  useQuery: (query: Parameters<typeof getFunctionName>[0]) =>
    getFunctionName(query) === "billing/queries:getStatus"
      ? { tier: "free" }
      : org,
}));

vi.mock("@/features/feedback/components/stale-feedback-settings", () => ({
  StaleFeedbackSettings: () => null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <img alt={alt} src={src} />
  ),
}));

vi.mock("@/components/ui/tiptap/use-image-upload", () => ({
  useImageUpload: () => ({ isUploading: false, uploadImage: vi.fn() }),
}));

import { OrganizationSection } from "./organization-section";

const isOrganizationId = (value: string): value is Id<"organizations"> =>
  value.length > 0;

const renderSection = () => {
  if (!isOrganizationId(org._id)) {
    throw new Error("Test organization needs an id");
  }
  return render(
    <OrganizationSection isAdmin organizationId={org._id} orgSlug="acme" />
  );
};

afterEach(() => {
  mockUpdate.mockReset();
  mockReplace.mockReset();
});

describe("OrganizationSection", () => {
  it("lets an admin type a hyphenated URL and saves it", async () => {
    const user = userEvent.setup();
    renderSection();

    const slugInput = screen.getByRole("textbox", { name: "URL" });
    await user.clear(slugInput);
    await user.type(slugInput, "Acme Labs-");
    expect(slugInput).toHaveValue("acme-labs-");

    await user.click(screen.getByRole("button", { name: /Save/ }));

    expect(mockUpdate).toHaveBeenCalledWith({
      id: "org1",
      name: "Acme",
      slug: "acme-labs",
    });
    expect(mockReplace).toHaveBeenCalledWith(
      "/dashboard/acme-labs/project/general"
    );
  });

  it("reverts the visibility switch when saving fails", async () => {
    mockUpdate.mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();
    renderSection();

    const toggle = screen.getByRole("switch", {
      name: "Make organization public",
    });
    toggle.focus();
    await user.keyboard(" ");

    expect(
      await screen.findByText("Couldn’t update visibility. Try again.")
    ).toBeVisible();
    expect(toggle).not.toBeChecked();
  });
});
