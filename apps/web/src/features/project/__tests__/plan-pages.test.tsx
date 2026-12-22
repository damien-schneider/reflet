import { api } from "@reflet/backend/convex/_generated/api";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { fireEvent, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BillingPage } from "@/features/project/components/billing/billing-page";
import { DomainsPage } from "@/features/project/components/domains/domains-page";
import type { DomainSettings } from "@/features/project/lib/domain-facts";
import {
  answer,
  resetBackend,
  sent,
  sentTo,
} from "@/features/project/testing/fake-backend";
import { setSearch } from "@/features/project/testing/fake-navigation";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aBillingStatus } from "@/features/project/testing/workspace-fixture";

vi.mock("convex/react", async () => {
  const { fakeConvex } = await import(
    "@/features/project/testing/fake-backend"
  );
  return fakeConvex;
});
vi.mock("next/navigation", async () => {
  const { fakeNavigation } = await import(
    "@/features/project/testing/fake-navigation"
  );
  return fakeNavigation;
});

const PRO = aBillingStatus({ limits: PLAN_LIMITS.pro, tier: "pro" });

const setDomain = (edits: Partial<DomainSettings> = {}) =>
  answer(api.domains.queries.getDomainStatus, {
    customDomain: undefined,
    customDomainChallengeToken: undefined,
    customDomainError: undefined,
    customDomainLastCheckedAt: undefined,
    customDomainStatus: undefined,
    customDomainVerification: undefined,
    isPublic: true,
    slug: "acme",
    ...edits,
  });

beforeEach(() => {
  resetBackend();
  setSearch("");
  answer(api.billing.queries.getStatus, aBillingStatus());
  setDomain();
});

describe("Billing", () => {
  it("lets only the owner pay, and tells the others why", () => {
    const page = renderInWorkspace(<BillingPage />);
    expect(
      screen.getByRole("button", { name: "Upgrade to Pro" })
    ).toBeVisible();
    page.unmount();

    answer(
      api.billing.queries.getStatus,
      aBillingStatus({ canManageBilling: false, isOwner: false })
    );
    renderInWorkspace(<BillingPage />, "admin");
    expect(
      screen.queryByRole("button", { name: "Upgrade to Pro" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Only the owner can change the plan.")
    ).toBeVisible();
  });

  it("waits for Stripe after a payment instead of selling again in silence", () => {
    setSearch("checkout=success");
    renderInWorkspace(<BillingPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Payment received");
  });

  it("offers the way to fix a refused card", () => {
    answer(
      api.billing.queries.getStatus,
      aBillingStatus({
        status: "past_due",
        subscription: {
          cancelAt: undefined,
          cancelAtPeriodEnd: false,
          currentPeriodEnd: Date.now(),
          priceId: "price_pro",
          status: "past_due",
        },
      })
    );
    renderInWorkspace(<BillingPage />);
    expect(screen.getByText(/Nothing was deleted/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Fix it on Stripe" })
    ).toBeEnabled();
  });

  it("does not sell Pro to a workspace that has it", () => {
    answer(api.billing.queries.getStatus, PRO);
    renderInWorkspace(<BillingPage />);
    expect(screen.queryByText("What Pro adds")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Manage on Stripe" })
    ).toBeEnabled();
  });
});

describe("Domains", () => {
  const addForm = () => screen.queryByRole("textbox", { name: "Domain" });

  it("shows the form on Pro, and one line about Pro on Free", () => {
    const page = renderInWorkspace(<DomainsPage />);
    expect(addForm()).not.toBeInTheDocument();
    expect(screen.getByText(/part of Pro/)).toBeVisible();
    page.unmount();

    answer(api.billing.queries.getStatus, PRO);
    renderInWorkspace(<DomainsPage />);
    expect(addForm()).toBeVisible();
  });

  it("checks the domain before sending it, and shows the refusal", async () => {
    answer(api.billing.queries.getStatus, PRO);
    sent.mockRejectedValue(new ConvexError("This domain is already in use"));
    renderInWorkspace(<DomainsPage />);
    const field = screen.getByRole("textbox", { name: "Domain" });
    const add = screen.getByRole("button", { name: "Add domain" });

    fireEvent.change(field, { target: { value: "acme" } });
    fireEvent.click(add);
    expect(screen.getByRole("alert")).toHaveTextContent("feedback.example.com");
    expect(sent).not.toHaveBeenCalled();

    fireEvent.change(field, {
      target: { value: "https://feedback.acme.com/" },
    });
    fireEvent.click(add);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This domain is already in use"
    );
    expect(sentTo(api.domains.publicMutations.addDomain)).toEqual([
      { domain: "feedback.acme.com", organizationId: ORG_ID },
    ]);
  });

  it("keeps a domain in sight after a downgrade, so it can be removed", () => {
    setDomain({
      customDomain: "feedback.acme.com",
      customDomainStatus: "active",
    });
    renderInWorkspace(<DomainsPage />);
    expect(
      screen.getByText(/no longer includes your own domain/)
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Remove domain" }));
    expect(
      screen.getByRole("alertdialog", { name: "Remove feedback.acme.com?" })
    ).toHaveTextContent("The portal stays at reflet.app/acme");
  });

  it("does not call an address live while the workspace is private", () => {
    setDomain({
      customDomain: "feedback.acme.com",
      customDomainStatus: "active",
      isPublic: false,
    });
    renderInWorkspace(<DomainsPage />, "member");
    expect(screen.getByText(/This workspace is private/)).toBeVisible();
    expect(
      screen.queryByRole("link", { name: /feedback.acme.com/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove domain" })
    ).not.toBeInTheDocument();
  });
});
