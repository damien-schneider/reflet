"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useSetAtom } from "jotai";
import { PersonCard } from "@/components/person/person-card";
import type { PersonProfile } from "@/features/inbox/lib/person/person-profile";
import {
  countLabel,
  profileContact,
  profileFacts,
  profileTrust,
  releasesReach,
} from "@/features/inbox/lib/person/person-profile";
import { profilePerson } from "@/features/people/profile-person";
import type { KnownPerson } from "@/store/people";
import { openPersonAtom } from "@/store/people";

export function PersonCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-5" role="status">
      <span className="sr-only">Loading what Reflet knows about them</span>
      <Skeleton aria-hidden="true" className="size-13" shape="circle" />
      <Skeleton aria-hidden="true" className="h-4 w-32" />
      <Skeleton aria-hidden="true" className="h-16 w-full" />
    </div>
  );
}

const countsOf = (
  { conversations, requests, votes }: PersonProfile,
  onClick: () => void
) =>
  [
    { list: requests, noun: "request" },
    { list: votes, noun: "vote" },
    { list: conversations, noun: "conversation" },
  ].flatMap(({ list, noun }) =>
    list && list.count > 0 ? [{ label: countLabel(list, noun), onClick }] : []
  );

interface PersonProfileCardProps {
  known: KnownPerson;
  organizationId: Id<"organizations">;
}

/**
 * The card behind an avatar or a name on a request. It loads only while it is
 * open, because the popover mounts it then.
 */
export function PersonProfileCard({
  known,
  organizationId,
}: PersonProfileCardProps) {
  const openPerson = useSetAtom(openPersonAtom);
  const profile = useQuery(api.people.profile.get, {
    organizationId,
    person: known.ref,
  });
  if (profile === undefined) {
    return <PersonCardSkeleton />;
  }
  if (profile === null) {
    return <PersonCard person={known.person} trust={known.trust} />;
  }
  const open = () => openPerson(known);
  return (
    <PersonCard
      counts={countsOf(profile, open)}
      facts={profileFacts(profile)}
      person={profilePerson(profile, known.person)}
      primaryAction={{ label: "Open profile", onClick: open }}
      reach={profile.isTeammate ? undefined : releasesReach(profile.reach)}
      subtitle={profileContact(profile)}
      trust={profileTrust(profile)}
    />
  );
}
