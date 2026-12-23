"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { PaneHead, PanePerson } from "@/components/page/pane/pane-head";
import { personName } from "@/lib/person";

interface PublicationHeadProps {
  organizationId: Doc<"releases">["organizationId"];
  release: Doc<"releases"> | undefined;
  title: string;
}

/** "Publish", and whose release it is. */
export function PublicationHead({
  organizationId,
  release,
  title,
}: PublicationHeadProps) {
  const members = useQuery(api.organizations.members.list, { organizationId });
  const author = members?.find(({ userId }) => userId === release?.authorId);
  const person = author?.user
    ? { ...author.user, avatarUrl: author.user.image }
    : null;

  return (
    <PaneHead title={title}>
      {person ? (
        <PanePerson person={person}>
          {personName(person)}{" "}
          {release?.publishedAt === undefined ? "writes it" : "wrote it"}
        </PanePerson>
      ) : null}
    </PaneHead>
  );
}
