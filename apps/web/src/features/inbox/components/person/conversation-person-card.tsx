"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { PersonCard } from "@/components/person/person-card";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import {
  conversationName,
  conversationPerson,
} from "@/features/inbox/lib/person/conversation-person";
import {
  countLabel,
  profileContact,
  profileFacts,
  profileTrust,
  repliesReach,
} from "@/features/inbox/lib/person/person-profile";
import { PersonCardSkeleton } from "@/features/people/person-profile-card";
import { profilePerson } from "@/features/people/profile-person";

interface ConversationPersonCardProps {
  conversation: InboxConversation;
  organizationId: Id<"organizations">;
  /** The conversation with the profile open beside it. */
  profileHref: string;
}

/** Loads only while the card is open. */
export function ConversationPersonCard({
  conversation,
  organizationId,
  profileHref,
}: ConversationPersonCardProps) {
  const profile = useQuery(api.people.profile.get, {
    organizationId,
    person: { conversationId: conversation._id },
  });
  if (profile === undefined) {
    return <PersonCardSkeleton />;
  }
  if (profile === null) {
    return (
      <PersonCard
        person={conversationPerson(conversation)}
        title={conversationName(conversation)}
        trust="visitor"
      />
    );
  }
  const counts = [
    { ...profile.requests, noun: "request" },
    { ...profile.votes, noun: "vote" },
    ...(profile.conversations
      ? [{ ...profile.conversations, noun: "conversation" }]
      : []),
  ].filter(({ count, noun }) => count > (noun === "conversation" ? 1 : 0));
  return (
    <PersonCard
      counts={counts.map((entry) => ({
        href: profileHref,
        label: countLabel(entry, entry.noun),
      }))}
      facts={profileFacts(profile)}
      person={profilePerson(profile, conversationPerson(conversation))}
      primaryAction={{ href: profileHref, label: "Open profile" }}
      reach={repliesReach(profile.reach)}
      subtitle={profileContact(profile)}
      title={profile.name ?? conversationName(conversation)}
      trust={profileTrust(profile)}
    />
  );
}
