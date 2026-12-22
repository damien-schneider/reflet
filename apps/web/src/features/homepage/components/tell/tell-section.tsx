import { MarketingContainer } from "@/components/marketing/marketing-container";
import { SectionHeading } from "@/features/homepage/components/section-heading";
import { ReleaseDesk } from "@/features/homepage/components/tell/release-desk";

const TITLE_ID = "tell-title";

export function TellSection() {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-20 py-24 lg:py-34"
      id="tell"
    >
      <MarketingContainer className="flex flex-col gap-16 lg:gap-24">
        <SectionHeading
          id={TITLE_ID}
          lede="Reflet drafts the release from your commits and finds the requests it answers. You edit and publish. Then everyone hears about it where they already look."
          title={["Ship it. Tell the", "people who asked."]}
        />
        <ReleaseDesk />
      </MarketingContainer>
    </section>
  );
}
