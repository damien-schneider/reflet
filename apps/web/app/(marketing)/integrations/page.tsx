import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { IntegrationsPage } from "@/features/marketing/integrations/integrations-page";
import { pageJsonLd } from "@/features/marketing/structured-data/page-json-ld";
import { generatePageMetadata } from "@/lib/seo-config";

const PAGE = {
  description:
    "Connect Reflet to GitHub, your own code and your coding agents: issue and release sync, a REST API, signed webhooks, a React SDK and a CLI.",
  path: "/integrations",
  title: "Integrations: GitHub, REST API, webhooks and SDK",
};

export const metadata: Metadata = generatePageMetadata({
  ...PAGE,
  keywords: ["integrations", "api", "sdk", "github", "webhooks", "widgets"],
});

export default function Integrations() {
  return (
    <MarketingPage>
      <JsonLd data={pageJsonLd({ ...PAGE, name: "Integrations" })} />
      <IntegrationsPage />
    </MarketingPage>
  );
}
