import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import {
  formatPrice,
  planPrice,
} from "@/features/homepage/components/pricing/pricing-plans";
import { QuestionsSection } from "@/features/homepage/components/questions/questions-section";
import { PricingPlans } from "@/features/marketing/pricing/pricing-plans";
import { PRICING_QUESTIONS } from "@/features/marketing/pricing/pricing-questions";
import {
  pageJsonLd,
  plansJsonLd,
  questionsJsonLd,
} from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PRO_FROM = planPrice("pro", true).amount;

const PAGE = {
  description:
    "Start for free, with no card and no time limit. Pro adds more room, your own domain and branding, and emails to the people who asked.",
  path: "/pricing",
  title: `Pricing: free to start, Pro from ${formatPrice(PRO_FROM)} a month`,
};

export const metadata: Metadata = generatePageMetadata({
  ...PAGE,
  keywords: ["feedback tool pricing", "free feedback tool", "self-hosted"],
});

export default function PricingPage() {
  return (
    <MarketingPage>
      <JsonLd data={pageJsonLd({ ...PAGE, name: "Pricing" })} />
      <JsonLd data={plansJsonLd()} />
      <JsonLd data={questionsJsonLd(PRICING_QUESTIONS)} />
      <PricingPlans />
      <QuestionsSection questions={PRICING_QUESTIONS} title="Before you pay" />
    </MarketingPage>
  );
}
