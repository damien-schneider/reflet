import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { PRICING_QUESTIONS } from "@/features/marketing/pricing/pricing-questions";

const TITLE_ID = "pricing-questions-title";

/** Always open, like the questions on the homepage. */
export function PricingFaq() {
  return (
    <section aria-labelledby={TITLE_ID} className="scroll-mt-20" id="questions">
      <MarketingContainer>
        <div className="border-line grid gap-x-16 gap-y-10 border-t pt-16 pb-20 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:pt-20 lg:pb-28">
          <Heading
            className="max-w-xs"
            id={TITLE_ID}
            level={2}
            size="heading-2"
          >
            Before you pay
          </Heading>
          <dl className="grid gap-x-10 gap-y-9 md:grid-cols-2">
            {PRICING_QUESTIONS.map(({ answer, question }) => (
              <div className="flex flex-col gap-2" key={question}>
                <Text as="dt" size="heading-4" weight="medium">
                  {question}
                </Text>
                <Text as="dd" className="text-pretty" tone="muted">
                  {answer}
                </Text>
              </div>
            ))}
          </dl>
        </div>
      </MarketingContainer>
    </section>
  );
}
