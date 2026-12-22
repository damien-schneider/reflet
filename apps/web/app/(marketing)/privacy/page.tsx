import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import {
  PRIVACY_CHANGES,
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
} from "@/features/marketing/legal/privacy-sections";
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
      <LegalDocument
        changes={PRIVACY_CHANGES}
        effectiveDate="December 22, 2026"
        intro={PRIVACY_INTRO}
        path={PAGE.path}
        sections={PRIVACY_SECTIONS}
        title={PAGE.title}
      />
    </MarketingPage>
  );
}
