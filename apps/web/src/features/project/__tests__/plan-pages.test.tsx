import { api } from "@reflet/backend/convex/_generated/api";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { fireEvent, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BillingPage } from "@/features/project/components/billing/billing-page";
import { DomainsPage } from "@/features/project/components/domains/domains-page";
import type { DomainSettings } from "@/features/project/lib/domain-facts";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aBillingStatus } from "@/features/project/testing/workspace-fixture";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { createCheckoutSession } = api.billing.actions;
const { addDomain } = api.domains.publicMutations;
const BILLING = "/dashboard/acme/project/billing";
const PRO = aBillingStatus({ limits: PLAN_LIMITS.pro, tier: "pro" });

const upgradeButton = () =>
  screen.queryByRole("button", { name: "Upgrade to Pro" });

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
  resetConvex();
  visit(BILLING);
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

  it.each([
    ["", true],
    ["period=yearly", true],
    ["period=monthly", false],
  ])("opens on the period picked on the site: %s", (search, isYearly) => {
    visit(`${BILLING}?${search}`);
    renderInWorkspace(<BillingPage />);
    const yearly = screen.getByRole("switch");
    if (isYearly) {
      expect(yearly).toBeChecked();
    } else {
      expect(yearly).not.toBeChecked();
    }
  });

  it("waits for Stripe after a payment instead of selling again in silence", () => {
    visit(`${BILLING}?checkout=success`);
    renderInWorkspace(<BillingPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Payment received");
    expect(upgradeButton()).not.toBeInTheDocument();
  });

  it("opens Stripe once for somebody who picked Pro on the site", () => {
    // Stripe takes its time, so the page stays as it is while they wait.
    answer(createCheckoutSession, () => new Promise(() => undefined));
    visit(`${BILLING}?period=monthly&checkout=start`);
    renderInWorkspace(<BillingPage />);
    expect(
      screen.getByRole("button", { name: "Opening Stripe…" })
    ).toHaveAttribute("aria-disabled", "true");
    const here = `${window.location.origin}${BILLING}`;
    expect(sentTo(createCheckoutSession)).toEqual([
      {
        cancelUrl: `${here}?period=monthly`,
        organizationId: ORG_ID,
        priceKey: "proMonthly",
        successUrl: `${here}?checkout=success`,
      },
    ]);
    // Back from Stripe must not send them there again.
    expect(currentAddress()).toBe(`${BILLING}?period=monthly`);
  });

  it("keeps the price and the button in reach when Stripe can’t be opened", async () => {
    refuse(createCheckoutSession, new ConvexError("No price today."));
    visit(`${BILLING}?period=yearly&checkout=start`);
    renderInWorkspace(<BillingPage />);
    expect(
      await screen.findByRole("button", { name: "Upgrade to Pro" })
    ).not.toHaveAttribute("aria-disabled", "true");
    expect(sentTo(createCheckoutSession)).toHaveLength(1);
  });

  it("never opens Stripe for somebody who cannot pay", () => {
    answer(
      api.billing.queries.getStatus,
      aBillingStatus({ canManageBilling: false, isOwner: false })
    );
    visit(`${BILLING}?checkout=start`);
    renderInWorkspace(<BillingPage />, "member");
    expect(allSent()).toEqual([]);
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
    ).not.toHaveAttribute("aria-disabled", "true");
    expect(upgradeButton()).not.toBeInTheDocument();
  });

  it("does not sell Pro to a workspace that has it", () => {
    answer(api.billing.queries.getStatus, PRO);
    renderInWorkspace(<BillingPage />);
    expect(screen.queryByText("What Pro adds")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Manage on Stripe" })
    ).not.toHaveAttribute("aria-disabled", "true");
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
    refuse(addDomain, new ConvexError("This domain is already in use"));
    renderInWorkspace(<DomainsPage />);
    const field = screen.getByRole("textbox", { name: "Domain" });
    const add = screen.getByRole("button", { name: "Add domain" });

    fireEvent.change(field, { target: { value: "acme" } });
    fireEvent.click(add);
    expect(screen.getByRole("alert")).toHaveTextContent("feedback.example.com");
    expect(allSent()).toEqual([]);

    fireEvent.change(field, {
      target: { value: "https://feedback.acme.com/" },
    });
    fireEvent.click(add);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This domain is already in use"
    );
    expect(sentTo(addDomain)).toEqual([
      { domain: "feedback.acme.com", organizationId: ORG_ID },
    ]);
  });

  it("says which record is missing, and how long Reflet waits for it", () => {
    setDomain({
      customDomain: "feedback.acme.com",
      customDomainError: "no_cname",
      customDomainLastCheckedAt: Date.now(),
      customDomainStatus: "invalid_configuration",
    });
    renderInWorkspace(<DomainsPage />);
    expect(screen.getByText(/^Last checked/)).toHaveTextContent(
      "The CNAME record isn’t there yet."
    );
    expect(screen.getByText(/isn’t verified within 7 days/)).toBeVisible();
  });

  it("says what to do about a domain another site uses", () => {
    setDomain({
      customDomain: "feedback.acme.com",
      customDomainError: "in_use",
      customDomainStatus: "error",
    });
    renderInWorkspace(<DomainsPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Remove it there");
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
