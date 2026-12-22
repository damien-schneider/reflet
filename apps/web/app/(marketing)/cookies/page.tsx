import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { CookiesDocument } from "@/features/marketing/legal/cookies-document";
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
      <CookiesDocument title={PAGE.title} />
    </MarketingPage>
  );
}
