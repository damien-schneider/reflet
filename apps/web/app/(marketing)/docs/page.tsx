import { Heading, Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { AgentBanner } from "@/components/docs/home/agent-banner";
import { GuideCards } from "@/components/docs/home/guide-cards";
import { KeyGuide } from "@/components/docs/home/key-guide";
import { GITHUB_URL } from "@/components/marketing/site-links";

const PAGE = START_PAGES.overview;

export const metadata = docsMetadata(PAGE);

const SOURCE_LINKS = [
  {
    href: `${GITHUB_URL}/blob/main/docs/self-hosting.md`,
    label: "Self-hosting",
  },
  {
    href: `${GITHUB_URL}/blob/main/CONTRIBUTING.md#run-the-app-locally`,
    label: "Local development",
  },
  {
    href: `${GITHUB_URL}/blob/main/CONTRIBUTING.md`,
    label: "Contributing",
  },
] as const;

export default function DocsIndexPage() {
  return (
    <div className="flex max-w-5xl flex-col gap-9 px-5 pt-8 pb-20 sm:px-8 lg:box-content lg:px-16 lg:pt-12">
      <header className="flex flex-col gap-4">
        <Heading
          className="[--text-heading-1:clamp(2.125rem,1.8rem+1.6vw,2.75rem)]"
          level={1}
          size="heading-1"
          weight="semibold"
        >
          {PAGE.title}
        </Heading>
        <Text
          as="p"
          className="max-w-2xl text-pretty"
          size="body-lg"
          tone="muted"
        >
          {PAGE.summary}
        </Text>
      </header>
      <AgentBanner />
      <section aria-labelledby="guides">
        <Heading className="sr-only" id="guides" level={2} size="heading-4">
          Pick a guide
        </Heading>
        <GuideCards />
      </section>
      <section aria-labelledby="keys" className="flex flex-col gap-4 pt-2">
        <Heading
          className="scroll-mt-22"
          id="keys"
          level={2}
          size="heading-4"
          weight="semibold"
        >
          Which key goes where
        </Heading>
        <KeyGuide />
      </section>
      <section
        aria-labelledby="self-host"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2"
      >
        <Heading
          className="scroll-mt-22"
          id="self-host"
          level={2}
          size="label"
          weight="medium"
        >
          Run it yourself
        </Heading>
        {SOURCE_LINKS.map(({ href, label }) => (
          <Text key={href} size="label" tone="muted">
            <TextLink href={href} rel="noopener" target="_blank">
              {label}
            </TextLink>
          </Text>
        ))}
      </section>
    </div>
  );
}
