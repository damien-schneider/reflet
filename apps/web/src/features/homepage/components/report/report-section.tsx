import { Text } from "@ctrl-ui/react/ui/typography";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { CapturedReport } from "@/features/homepage/components/report/captured-report";
import { SectionHeading } from "@/features/homepage/components/section-heading";

const TITLE_ID = "report-title";

const PROMISES = [
  {
    copy: "Visitors report without signing in, and can leave an email for an answer.",
    title: "No account needed",
  },
  {
    copy: "Then they can also vote, comment and follow.",
    title: "Signed in when your app says so",
  },
] as const;

export function ReportSection() {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-20 py-20 lg:py-30"
      id="features"
    >
      <MarketingContainer className="flex flex-col gap-14 lg:gap-22">
        <SectionHeading
          id={TITLE_ID}
          lede="Your user draws on a screenshot and points at the button. Reflet adds what they never see: the page, the browser, the component and the console errors."
          title={["Every report arrives", "ready to fix."]}
        >
          <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {PROMISES.map(({ copy, title }) => (
              <li className="flex flex-col gap-0.5" key={title}>
                <Text weight="medium">{title}</Text>
                <Text size="label" tone="muted">
                  {copy}
                </Text>
              </li>
            ))}
          </ul>
        </SectionHeading>
        <CapturedReport />
      </MarketingContainer>
    </section>
  );
}
