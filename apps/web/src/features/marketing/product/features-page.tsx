import { Text } from "@ctrl-ui/react/ui/typography";
import type { ComponentType } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { PageHead } from "@/features/marketing/page/page-head";
import { CollectDemo } from "@/features/marketing/product/demos/collect/collect-demo";
import { FixDemo } from "@/features/marketing/product/demos/fix/fix-demo";
import { PlanDemo } from "@/features/marketing/product/demos/plan/plan-demo";
import { SortDemo } from "@/features/marketing/product/demos/sort/sort-demo";
import { StatusDemo } from "@/features/marketing/product/demos/status/status-demo";
import { TellDemo } from "@/features/marketing/product/demos/tell/tell-demo";
import { FeatureRow } from "@/features/marketing/product/feature-row";
import type { FeatureStepId } from "@/features/marketing/product/feature-steps";
import { FEATURE_STEPS } from "@/features/marketing/product/feature-steps";
import { StepsNav } from "@/features/marketing/product/steps-nav";

const DEMOS: Record<FeatureStepId, ComponentType> = {
  collect: CollectDemo,
  fix: FixDemo,
  plan: PlanDemo,
  sort: SortDemo,
  status: StatusDemo,
  tell: TellDemo,
};

/** The whole loop, one step at a time, each with a part you can try. */
export function FeaturesPage() {
  return (
    <>
      <PageHead
        kicker="Features"
        lead="Built for teams that ship software and want to hear from the people using it, including the ones who never sign in."
        title={["Everything between the", "report and the release."]}
      />
      <StepsNav />
      <MarketingContainer className="pt-10 pb-10 lg:pb-16">
        <Text as="p" size="label" tone="muted">
          The windows below are examples you can use. Nothing you do in them is
          saved.
        </Text>
        <div>
          {FEATURE_STEPS.map((step, index) => {
            const Demo = DEMOS[step.id];
            return (
              <FeatureRow key={step.id} number={index + 1} step={step}>
                <Demo />
              </FeatureRow>
            );
          })}
        </div>
      </MarketingContainer>
    </>
  );
}
