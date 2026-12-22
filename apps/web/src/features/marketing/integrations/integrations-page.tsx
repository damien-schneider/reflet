import { Text } from "@ctrl-ui/react/ui/typography";
import {
  Bell,
  BracketsCurly,
  Browser,
  Code,
  EnvelopeSimple,
  Pulse,
  Rss,
  TerminalWindow,
  WebhooksLogo,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { GithubMark } from "@/components/brand/github-mark";
import type {
  BuildItemId,
  NotifyItemId,
} from "@/features/marketing/integrations/integrations-data";
import {
  BUILD_ITEMS,
  NOTIFY_ITEMS,
  PLANNED_ITEMS,
  REFLET_BOARD_URL,
} from "@/features/marketing/integrations/integrations-data";
import { GroupCard } from "@/features/marketing/page/group-card";
import { GroupItem } from "@/features/marketing/page/group-item";
import { PageHead } from "@/features/marketing/page/page-head";
import { PageLink } from "@/features/marketing/page/page-link";

const MARKS: Record<BuildItemId | NotifyItemId, ReactNode> = {
  api: <BracketsCurly />,
  cli: <TerminalWindow />,
  email: <EnvelopeSimple />,
  github: <GithubMark />,
  push: <Bell />,
  rss: <Rss />,
  sdk: <Code />,
  "status-alerts": <Pulse />,
  webhooks: <WebhooksLogo />,
  widgets: <Browser />,
};

function AskForIntegration() {
  return (
    <div className="flex flex-col items-start lg:items-end">
      <PageLink href={REFLET_BOARD_URL} label="Ask for an integration" />
      <Text size="label" tone="muted">
        On Reflet’s own board, votes decide what’s next
      </Text>
    </div>
  );
}

export function IntegrationsPage() {
  return (
    <>
      <PageHead
        aside={<AskForIntegration />}
        kicker="Integrations"
        lead="GitHub, a public API, an SDK and a CLI, so feedback shows up where your team already works."
        title={["Connect Reflet", "to your workflow."]}
      />
      <GroupCard
        description="Available today on every plan, each with its own guide."
        id="build"
        title="Build with Reflet"
      >
        {BUILD_ITEMS.map((item) => (
          <GroupItem copy={item} key={item.id} mark={MARKS[item.id]} />
        ))}
      </GroupCard>
      <GroupCard
        description="For your team, and for the people who asked."
        id="notify"
        title="Stay notified"
      >
        {NOTIFY_ITEMS.map((item) => (
          <GroupItem copy={item} key={item.id} mark={MARKS[item.id]} />
        ))}
      </GroupCard>
      <GroupCard
        description="Not built yet. Tell us which one you need, votes decide what ships first."
        id="roadmap"
        title="On the roadmap"
      >
        {PLANNED_ITEMS.map((item) => (
          <GroupItem copy={item} key={item.id} />
        ))}
      </GroupCard>
    </>
  );
}
