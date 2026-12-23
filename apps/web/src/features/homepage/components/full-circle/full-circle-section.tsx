import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { FullCircle } from "@/features/homepage/components/full-circle/full-circle";

const TITLE_ID = "full-circle-title";

export function FullCircleSection() {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-20 pt-24 pb-20 lg:pt-34 lg:pb-30"
      id="story"
    >
      <MarketingContainer className="flex flex-col gap-14 lg:gap-20">
        <div className="mx-auto flex max-w-[44rem] flex-col items-center gap-6 text-center">
          <Heading
            className="[--text-display:min(12.4vw,clamp(2.75rem,1.4rem+5.4vw,5.25rem))]"
            id={TITLE_ID}
            level={2}
            size="display"
          >
            <span className="block">Every request </span>
            <span className="block">comes full circle.</span>
          </Heading>
          <div className="text-prose">
            <Text as="p" className="text-balance" size="body-lg">
              Take one report as an example. At 9:41 a visitor at Acme presses
              an Export button that does nothing. Fifty minutes later the fix is
              merged.
            </Text>
          </div>
        </div>
        <FullCircle />
      </MarketingContainer>
    </section>
  );
}
