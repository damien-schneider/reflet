import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockUpdate = vi.fn();
interface OrgFixture {
  _id: string;
  hideBranding: boolean;
  logo: string;
  primaryColor?: string;
  role: "owner";
  savedPrimaryColor?: string;
}

// The query returns effective branding: a lapsed org gets the defaults back.
const LAPSED_ORG: OrgFixture = {
  _id: "org1",
  hideBranding: false,
  logo: "https://example.com/logo.png",
  role: "owner",
  savedPrimaryColor: "#123456",
};

const PRO_ORG: OrgFixture = {
  ...LAPSED_ORG,
  hideBranding: true,
  primaryColor: "#123456",
};

const queryResults = vi.hoisted(() => ({
  org: { _id: "org1" },
  tier: "free",
}));

vi.mock("convex/react", () => ({
  useMutation: () => mockUpdate,
  useQuery: (query: Parameters<typeof getFunctionName>[0]) =>
    getFunctionName(query) === "billing/queries:getStatus"
      ? { tier: queryResults.tier }
      : queryResults.org,
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <img alt={alt} src={src} />
  ),
}));

vi.mock("@/components/ui/tiptap/use-image-upload", () => ({
  useImageUpload: () => ({ isUploading: false, uploadImage: vi.fn() }),
}));

import { DEFAULT_PRIMARY_COLOR } from "@/lib/branding";
import { BrandingSection } from "./branding-section";

const isOrganizationId = (value: string): value is Id<"organizations"> =>
  value.length > 0;

const renderSection = () => {
  const organizationId = queryResults.org._id;
  if (!isOrganizationId(organizationId)) {
    throw new Error("Test organization needs an id");
  }
  return render(
    <BrandingSection isAdmin organizationId={organizationId} orgSlug="acme" />
  );
};

const useOrganization = (org: OrgFixture, tier: "free" | "pro") => {
  queryResults.org = org;
  queryResults.tier = tier;
};

beforeEach(() => {
  useOrganization(LAPSED_ORG, "free");
});

afterEach(() => {
  mockUpdate.mockReset();
});

describe("BrandingSection", () => {
  it("saves a removed logo instead of keeping the old one", async () => {
    const user = userEvent.setup();
    renderSection();

    await user.click(screen.getByRole("button", { name: "Remove logo" }));

    expect(mockUpdate).toHaveBeenCalledWith({ id: "org1", logo: null });
  });

  it("tells a lapsed org its saved color is kept but not shown", () => {
    renderSection();

    expect(screen.getByLabelText("Primary color")).toHaveDisplayValue(
      new RegExp(DEFAULT_PRIMARY_COLOR.slice(1), "i")
    );
    expect(
      screen.getByText(/Your saved color, #123456, comes back when you upgrade/)
    ).toBeVisible();
    const toggle = screen.getByRole("switch", {
      name: /Hide “Powered by Reflet”/,
    });
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeDisabled();
  });

  it("lets a Pro admin hide the Reflet badge", async () => {
    useOrganization(PRO_ORG, "pro");
    const user = userEvent.setup();
    renderSection();

    const toggle = screen.getByRole("switch", {
      name: /Hide “Powered by Reflet”/,
    });
    expect(toggle).toBeChecked();
    toggle.focus();
    await user.keyboard(" ");

    expect(mockUpdate).toHaveBeenCalledWith({
      hideBranding: false,
      id: "org1",
    });
  });
});
