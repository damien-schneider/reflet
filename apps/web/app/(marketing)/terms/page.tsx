import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { TermsDocument } from "@/features/marketing/legal/terms-document";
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
      <TermsDocument title={PAGE.title} />
    </MarketingPage>
  );
}
