import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { PrivacyDocument } from "@/features/marketing/legal/privacy-document";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "Learn how Reflet collects, uses, and protects your personal information. Understand your GDPR and CCPA privacy rights and how to request data deletion.",
  path: "/privacy",
  title: "Privacy policy",
} as const;

export const metadata: Metadata = generatePageMetadata(PAGE);

export default function PrivacyPolicy() {
  return (
    <MarketingPage closing={false}>
      <JsonLd data={pageJsonLd({ ...PAGE, name: PAGE.title })} />
      <PrivacyDocument title={PAGE.title} />
    </MarketingPage>
  );
}
