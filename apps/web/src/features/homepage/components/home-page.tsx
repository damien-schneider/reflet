import { MarketingPage } from "@/components/marketing/marketing-page";
import { AgentSection } from "@/features/homepage/components/agent/agent-section";
import { DevelopersSection } from "@/features/homepage/components/developers/developers-section";
import { FullCircleSection } from "@/features/homepage/components/full-circle/full-circle-section";
import { HomeHero } from "@/features/homepage/components/hero/home-hero";
import { PricingSection } from "@/features/homepage/components/pricing/pricing-section";
import { COMMON_QUESTIONS } from "@/features/homepage/components/questions/questions-data";
import { QuestionsSection } from "@/features/homepage/components/questions/questions-section";
import { ReportSection } from "@/features/homepage/components/report/report-section";
import { TellSection } from "@/features/homepage/components/tell/tell-section";

export function HomePage() {
  return (
    <MarketingPage>
      <HomeHero />
      <FullCircleSection />
      <ReportSection />
      <AgentSection />
      <TellSection />
      <DevelopersSection />
      <PricingSection />
      <QuestionsSection questions={COMMON_QUESTIONS} title="Common questions" />
    </MarketingPage>
  );
}
