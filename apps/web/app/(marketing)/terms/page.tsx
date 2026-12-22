import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import {
  TERMS_CHANGES,
  TERMS_INTRO,
  TERMS_SECTIONS,
} from "@/features/marketing/legal/terms-sections";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "Read the terms and conditions for using Reflet. Covers acceptable use, subscriptions, billing, the source code license, data ownership, and your rights.",
  path: "/terms",
  title: "Terms of service",
} as const;

export const metadata: Metadata = generatePageMetadata(PAGE);

export default function TermsOfService() {
  return (
    <MarketingPage closing={false}>
      <JsonLd data={pageJsonLd({ ...PAGE, name: PAGE.title })} />
      <LegalDocument
        changes={TERMS_CHANGES}
        effectiveDate="December 22, 2026"
        intro={TERMS_INTRO}
        path={PAGE.path}
        sections={TERMS_SECTIONS}
        title={PAGE.title}
      />
    </MarketingPage>
  );
}
