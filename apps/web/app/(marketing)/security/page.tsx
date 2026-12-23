import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { SecurityPage } from "@/features/marketing/security/security-page";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "Where your feedback data lives, who can read it and how Reflet protects it: hashed keys, roles, signed users, rate limits and readable source.",
  path: "/security",
  title: "Security and data protection",
};

export const metadata: Metadata = generatePageMetadata({
  ...PAGE,
  keywords: ["security", "data protection", "GDPR", "encryption"],
});

export default function Security() {
  return (
    <MarketingPage>
      <JsonLd data={pageJsonLd({ ...PAGE, name: "Security" })} />
      <SecurityPage />
    </MarketingPage>
  );
}
