import type { Metadata } from "next";
import { ArrowLink } from "@/components/list/arrow-link";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { PageHead } from "@/features/marketing/page/page-head";
import { NearbyPages } from "@/features/not-found/components/nearby-pages";
import { knownPages, USUAL_PAGES } from "@/features/not-found/lib/known-pages";

export const metadata: Metadata = {
  robots: { follow: true, index: false },
  title: "Page not found",
};

export default async function NotFound() {
  return (
    <MarketingPage closing={false}>
      <PageHead
        kicker="404"
        lead="The address may be mistyped, or the page moved or was removed."
        title={["This page isn’t here."]}
      />
      <MarketingContainer className="flex flex-col items-start gap-6 pb-24">
        <div className="w-full max-w-[45rem]">
          <NearbyPages pages={await knownPages()} usual={USUAL_PAGES} />
        </div>
        <ArrowLink href="/">Back to the home page</ArrowLink>
      </MarketingContainer>
    </MarketingPage>
  );
}
