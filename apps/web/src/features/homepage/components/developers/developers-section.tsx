import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { generateSetupPrompt } from "reflet-cli/prompt";
import { CopyButton } from "@/components/copy-button";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { IntegrationCode } from "@/features/homepage/components/developers/integration-code";
import { SectionHeading } from "@/features/homepage/components/section-heading";

const TITLE_ID = "developers-title";
/** Where "See it in your app" in the hero leads. */
export const DEVELOPERS_ID = "developers";

export function DevelopersSection() {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-16"
      id={DEVELOPERS_ID}
    >
      <MarketingContainer>
        <div className="border-line flex flex-col gap-14 border-t py-24 lg:gap-18 lg:py-30">
          <SectionHeading
            id={TITLE_ID}
            lede="One component in React, one script tag anywhere else. Build your own experience on the REST API, or let your coding agent do the install."
            title={["Put feedback", "inside your app."]}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <CopyButton
                  label="Copy setup prompt"
                  size="lg"
                  text="Copy setup prompt"
                  value={generateSetupPrompt()}
                  variant="solid"
                />
                <Text weight="medium">
                  <TextLink render={<Link href="/docs/sdk/installation" />}>
                    Read the integration guide
                  </TextLink>
                </Text>
              </div>
              <Text size="label" tone="muted">
                Paste the prompt into Claude Code, Codex or Cursor.
              </Text>
            </div>
          </SectionHeading>
          <IntegrationCode />
        </div>
      </MarketingContainer>
    </section>
  );
}
