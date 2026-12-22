import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ReachChannels } from "@/features/inbox/components/channels/reach-channels";
import type { InboxTeam } from "@/features/inbox/lib/inbox-types";

/** An inbox nobody wrote to yet lists the ways they can. */
export function FirstMessage({
  organization,
}: Pick<InboxTeam, "organization">) {
  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="flex flex-col gap-1 px-3">
        <Heading level={3} size="label" weight="semibold">
          How people reach you
        </Heading>
        <Text size="label" tone="muted">
          Whatever they use, their message lands here.
        </Text>
      </div>
      <ReachChannels
        organizationId={organization._id}
        orgSlug={organization.slug}
      />
    </div>
  );
}
