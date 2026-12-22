import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import {
  COOKIES_CHANGES,
  COOKIES_INTRO,
  COOKIES_SECTIONS,
} from "@/features/marketing/legal/cookies-sections";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "Learn how Reflet uses essential and analytics cookies, which third-party services may set cookies, and how to change your analytics choice.",
  path: "/cookies",
  title: "Cookie policy",
} as const;

export const metadata: Metadata = generatePageMetadata(PAGE);

export default function CookiePolicy() {
  return (
    <MarketingPage closing={false}>
      <JsonLd data={pageJsonLd({ ...PAGE, name: PAGE.title })} />
      <LegalDocument
        changes={COOKIES_CHANGES}
        effectiveDate="December 22, 2026"
        intro={COOKIES_INTRO}
        path={PAGE.path}
        sections={COOKIES_SECTIONS}
        title={PAGE.title}
      />
    </MarketingPage>
  );
}
