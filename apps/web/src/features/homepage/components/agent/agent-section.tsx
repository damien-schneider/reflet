import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CommandRow } from "@/components/developer/command-row";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { INSTALL_COMMAND } from "@/features/homepage/components/agent/agent-run";
import { AgentTranscript } from "@/features/homepage/components/agent/agent-transcript";

const TITLE_ID = "agent-title";

export function AgentSection() {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="dark text-foreground before:bg-background relative isolate scroll-mt-20 overflow-x-clip py-28 before:absolute before:inset-y-0 before:left-1/2 before:-z-1 before:w-[153%] before:-translate-x-1/2 before:rounded-[50%/10rem] sm:py-36 lg:py-50 lg:before:rounded-[50%]"
      data-scale="marketing"
      data-skin="refined"
      data-surface="ink"
      id="agent"
    >
      <MarketingContainer className="grid gap-x-20 gap-y-16 xl:grid-cols-[minmax(0,33rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-7">
          <Heading
            className="[--text-heading-1:min(10.9vw,clamp(2.5rem,1.7rem+3.3vw,4rem))]"
            id={TITLE_ID}
            level={2}
            size="heading-1"
          >
            <span className="block">Your coding agent </span>
            <span className="block">takes it from there.</span>
          </Heading>
          <div className="text-prose">
            <Text as="p" size="body-lg">
              Type /reflet in Claude Code, or use the same skill in Codex. The
              agent claims the report, reads the screenshot and the source
              location, fixes it and opens the pull request.
            </Text>
          </div>
          <CommandRow
            className="max-w-md"
            command={INSTALL_COMMAND}
            copyLabel="Copy the install command"
          />
          <Text as="p" className="max-w-md" size="label" tone="muted">
            A claim holds the report for two hours, so two agents never fix the
            same thing.
          </Text>
        </div>
        <AgentTranscript />
      </MarketingContainer>
    </section>
  );
}
