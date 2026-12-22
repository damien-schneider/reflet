"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { XIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { PersonCard } from "@/components/person/person-card";
import { PersonFacts } from "@/components/person/person-facts";
import { PersonHistory } from "@/features/inbox/components/person/person-history";
import type {
  ConversationId,
  InboxConversation,
} from "@/features/inbox/lib/inbox-types";
import {
  conversationName,
  conversationPerson,
} from "@/features/inbox/lib/person/conversation-person";
import type { PersonProfile } from "@/features/inbox/lib/person/person-profile";
import {
  profileContact,
  profileFacts,
  profileTrust,
  releasesReach,
  repliesReach,
  seenFacts,
} from "@/features/inbox/lib/person/person-profile";
import { profilePerson } from "@/features/people/profile-person";

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status">
      <span className="sr-only">Loading what Reflet knows about them</span>
      <Skeleton aria-hidden="true" className="size-13" shape="circle" />
      <Skeleton aria-hidden="true" className="h-4 w-36" />
      <Skeleton aria-hidden="true" className="h-20 w-full" />
      <Skeleton aria-hidden="true" className="h-28 w-full" />
    </div>
  );
}

export function ProfileReach({ reach }: Pick<PersonProfile, "reach">) {
  return (
    <section className="flex flex-col gap-1">
      <Text size="caption" tone="muted" weight="medium">
        How you reach them
      </Text>
      {[repliesReach(reach), releasesReach(reach)].map((line) =>
        line ? (
          <Text key={line} size="label">
            {line}
          </Text>
        ) : null
      )}
    </section>
  );
}

interface PersonProfilePaneProps {
  conversation: InboxConversation;
  hrefForConversation: (id: ConversationId) => string;
  onClose: () => void;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

/** Everything Reflet holds about one person, beside the conversation. */
export function PersonProfilePane({
  conversation,
  hrefForConversation,
  onClose,
  organizationId,
  orgSlug,
}: PersonProfilePaneProps) {
  const profile = useQuery(api.people.profile.get, {
    organizationId,
    person: { conversationId: conversation._id },
  });
  if (profile === undefined) {
    return <ProfileSkeleton />;
  }
  if (profile === null) {
    return (
      <Text tone="muted">
        Reflet holds nothing about this person besides the conversation.
      </Text>
    );
  }
  const facts = seenFacts(profile.seen);
  return (
    <>
      <PersonCard
        className="p-0"
        facts={profileFacts(profile)}
        menu={
          <Button
            aria-label="Close profile"
            className="max-xl:hidden"
            iconOnly
            onClick={onClose}
            size="sm"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        }
        person={profilePerson(profile, conversationPerson(conversation))}
        subtitle={profileContact(profile)}
        title={profile.name ?? conversationName(conversation)}
        trust={profileTrust(profile)}
      />
      {profile.kind !== "visitor" && facts.length > 0 ? (
        <PersonFacts facts={facts} trust="visitor" />
      ) : null}
      <ProfileReach reach={profile.reach} />
      <PersonHistory
        hrefForConversation={hrefForConversation}
        openConversationId={conversation._id}
        orgSlug={orgSlug}
        profile={profile}
      />
    </>
  );
}
