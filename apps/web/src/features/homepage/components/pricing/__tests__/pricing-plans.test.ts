import {
  PLAN_LIMITS,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";
import { describe, expect, it } from "vitest";
import {
  formatPrice,
  PRICING_PLANS,
  planPrice,
} from "@/features/homepage/components/pricing/pricing-plans";

describe("pricing", () => {
  it("shows what a month costs, and what is billed", () => {
    expect(planPrice("free", true).amount).toBe(0);
    expect(planPrice("pro", true)).toEqual({
      amount: 12.5,
      note: "€150 billed yearly, or €15 month to month",
    });
    expect(planPrice("pro", false).amount).toBe(PLAN_PRICES.pro.monthly);
  });

  it("writes cents only when there are any", () => {
    expect(formatPrice(0)).toBe("€0");
    expect(formatPrice(12.5)).toBe("€12.50");
    expect(formatPrice(150)).toBe("€150");
  });

  it("states the limits the backend enforces", () => {
    const [free, pro] = PRICING_PLANS;
    expect(free?.features[0]).toBe(`${PLAN_LIMITS.free.maxMembers} teammates`);
    expect(free?.features[1]).toContain(String(PLAN_LIMITS.free.maxFeedback));
    expect(pro?.features[1]).toBe("5,000 requests on your board");
  });

  it("makes no claim the license or the data cannot back", () => {
    const words = JSON.stringify(PRICING_PLANS).toLowerCase();
    expect(words).not.toContain("open source");
    expect(words).not.toContain("popular");
  });
});
