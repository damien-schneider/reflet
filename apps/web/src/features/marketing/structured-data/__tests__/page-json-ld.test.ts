import { PLAN_PRICES } from "@reflet/backend/convex/billing/plan_limits";
import { describe, expect, it } from "vitest";
import { PRICING_QUESTIONS } from "@/features/marketing/pricing/pricing-questions";
import {
  pageJsonLd,
  plansJsonLd,
  questionsJsonLd,
} from "@/features/marketing/structured-data/page-json-ld";
import { BASE_URL } from "@/lib/seo-config";

describe("structured data of the marketing pages", () => {
  it("describes the page and where it sits", () => {
    const { "@graph": graph } = pageJsonLd({
      description: "What each plan costs.",
      name: "Pricing",
      path: "/pricing",
    });
    expect(graph).toEqual([
      expect.objectContaining({
        "@type": "WebPage",
        url: `${BASE_URL}/pricing`,
      }),
      expect.objectContaining({ "@type": "BreadcrumbList" }),
    ]);
  });

  it("offers the prices people pay", () => {
    expect(
      plansJsonLd().offers.map(({ price, priceCurrency }) => [
        Number(price),
        priceCurrency,
      ])
    ).toEqual([
      [PLAN_PRICES.free.monthly, "EUR"],
      [PLAN_PRICES.pro.monthly, "EUR"],
      [PLAN_PRICES.pro.yearly, "EUR"],
    ]);
  });

  it("answers the questions the page shows", () => {
    const { mainEntity } = questionsJsonLd(PRICING_QUESTIONS);
    expect(mainEntity).toHaveLength(PRICING_QUESTIONS.length);
    expect(mainEntity[0]?.acceptedAnswer.text).toBe(
      PRICING_QUESTIONS[0].answer
    );
  });
});
