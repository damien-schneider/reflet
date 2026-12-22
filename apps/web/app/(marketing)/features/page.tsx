import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { FeaturesPage } from "@/features/marketing/product/features-page";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "In-app feedback, AI triage, a public board and roadmap, a queue for coding agents, release notes and a status page. Try each part on the page.",
  path: "/features",
  title: "Features: feedback, roadmap and release notes",
};

export const metadata: Metadata = generatePageMetadata({
  ...PAGE,
  keywords: [
    "feedback widget",
    "AI triage",
    "public roadmap",
    "coding agents",
    "changelog",
    "status page",
  ],
});

export default function Features() {
  return (
    <MarketingPage>
      <JsonLd data={pageJsonLd({ ...PAGE, name: "Features" })} />
      <FeaturesPage />
    </MarketingPage>
  );
}
