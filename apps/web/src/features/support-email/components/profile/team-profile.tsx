"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  replyFacts,
  whoReplies,
} from "@/features/portal/support/support-words";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";
import { HoursForm } from "@/features/support-email/components/profile/hours-form";
import { ShownPeople } from "@/features/support-email/components/profile/shown-people";
import { useSaveProfile } from "@/features/support-email/hooks/use-save-profile";
import {
  showablePeople,
  shownNames,
} from "@/features/support-email/lib/showable-people";

interface PreviewProps {
  facts: string[];
  who: string;
}

/** The same sentences the support page shows, so nobody has to go and look. */
function Preview({ facts, who }: PreviewProps) {
  return (
    <figure className="bg-well flex max-w-md flex-col gap-1 rounded-lg p-4">
      <Text as="figcaption" size="label" tone="muted">
        Customers read
      </Text>
      <Text as="p" className="text-pretty" weight="medium">
        {who}
      </Text>
      {facts.map((fact) => (
        <Text as="p" className="text-pretty" key={fact} size="label">
          {fact}
        </Text>
      ))}
    </figure>
  );
}

/** Who answers, how fast and when: what makes somebody dare to write. */
export function TeamProfile() {
  const { organizationId, orgSlug } = useProjectContext();
  const scope = { organizationId };
  const profile = useQuery(api.support.profile.queries.getSettings, scope);
  const members = useQuery(api.organizations.members.list, scope);
  const workspace = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const save = useSaveProfile(organizationId);

  if (!(profile && members && workspace)) {
    return <Skeleton aria-hidden="true" className="h-48 w-full" />;
  }
  const people = showablePeople(members);
  return (
    <SettingsSection
      description="On your support page and beside every conversation, so people know who they are writing to."
      title="Who answers"
    >
      <div className="flex flex-col gap-6">
        <Preview
          facts={replyFacts(profile)}
          who={whoReplies(
            { members: shownNames(people, profile.shownMemberIds) },
            workspace.name
          )}
        />
        <ShownPeople
          max={profile.maximumShownMembers}
          onSave={(shownMemberIds) => save({ shownMemberIds })}
          people={people}
          shownIds={profile.shownMemberIds}
        />
        <HoursForm
          onSave={(hoursText) => save({ hoursText })}
          saved={profile.hoursText ?? ""}
        />
        {profile.medianFirstReplyMs === undefined ? (
          <Text className="text-pretty" size="label" tone="muted">
            Your usual reply time appears by itself after{" "}
            {profile.minimumAnsweredConversations} answered conversations.
          </Text>
        ) : null}
      </div>
    </SettingsSection>
  );
}
