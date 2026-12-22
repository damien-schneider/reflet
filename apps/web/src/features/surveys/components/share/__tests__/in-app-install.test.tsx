import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  aQuestion,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { InAppInstall } from "@/features/surveys/components/share/in-app-install";
import { toId } from "@/lib/convex-helpers";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getApiKeys } = api.feedback.api_admin;

const aKey = (name: string, isActive: boolean) => ({
  allowedDomains: [],
  apiKeyId: toId("organizationApiKeys", name),
  canDelete: true,
  createdAt: 0,
  deactivatedAt: null,
  isActive,
  lastUsedAt: undefined,
  name,
  publicKey: `fb_pub_${name}`,
  rateLimit: undefined,
  secretCreatedAt: 0,
  source: "dashboard" as const,
  tagId: undefined,
});

const open = (role: "admin" | "member" | "owner" = "owner") => {
  answerPart(api.organizations.queries.get, { role, slug: "acme" });
  render(<InAppInstall survey={aSurvey([aQuestion("one")])} />);
};

beforeEach(resetConvex);

it("puts the key that is on in the code", () => {
  answer(getApiKeys, [aKey("old", false), aKey("website", true)]);
  open();
  expect(screen.getAllByText(/fb_pub_website/)[0]).toBeVisible();
  expect(screen.queryByText(/fb_pub_old/)).not.toBeInTheDocument();
});

it("says when the only key is off, before anybody pastes it", () => {
  answer(getApiKeys, [aKey("website", false)]);
  open();
  expect(
    screen.getByText("website is off, so nothing loads with it.", {
      exact: false,
    })
  ).toBeVisible();
  expect(screen.getByRole("link", { name: "Open Keys" })).toHaveAttribute(
    "href",
    "/dashboard/acme/project/api-keys"
  );
});

it("sends a member to an admin", () => {
  answer(getApiKeys, []);
  open("member");
  expect(screen.getByText(/only admins see the keys/)).toBeVisible();
});
