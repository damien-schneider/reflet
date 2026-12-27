import CookiePolicy from "@app/(marketing)/cookies/page";
import PrivacyPolicy from "@app/(marketing)/privacy/page";
import TermsOfService from "@app/(marketing)/terms/page";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/queries";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarketingFooter } from "@/features/homepage/components/experience/marketing-footer";

describe("legal pages", () => {
  it.each([
    ["terms", TermsOfService],
    ["privacy", PrivacyPolicy],
    ["cookies", CookiePolicy],
  ] as const)(
    "names who publishes and who hosts Reflet on %s",
    (_name, Page) => {
      const { container } = render(<Page />);
      const notice = container.querySelector("#legal-notice");
      expect(notice).toHaveTextContent(
        /Damien Schneider EI.*SIRET 979 931 888 00023.*75015 Paris/
      );
      expect(notice).toHaveTextContent(/Vercel Inc\..*Convex, Inc\./);
    }
  );

  it("leads from the site footer to the legal notice", () => {
    const { unmount } = render(<MarketingFooter />);
    const href = screen
      .getByRole("link", { name: "Legal notice" })
      .getAttribute("href");
    unmount();
    const { container } = render(<TermsOfService />);
    expect(href).toBe(`/terms#${container.querySelector("[id^=legal]")?.id}`);
  });

  it("states the limits of Free that the backend enforces", () => {
    render(<TermsOfService />);
    const { maxFeedback, maxMembers, maxMonitors } = PLAN_LIMITS.free;
    expect(
      screen.getByText(`Maximum ${maxMembers} team members per organization`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Maximum ${maxFeedback} feedback items`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Maximum ${maxMonitors} status monitors`)
    ).toBeInTheDocument();
  });
});
