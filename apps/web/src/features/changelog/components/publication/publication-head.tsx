"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { personName } from "@/lib/person";

interface PublicationHeadProps {
  organizationId: Doc<"releases">["organizationId"];
  release: Doc<"releases"> | undefined;
  title: string;
}

/** "Publish", and whose release it is. The sheet has its own title. */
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
    <header
      className={cn(
        "flex min-h-6 items-center justify-between gap-4",
        !person && "max-lg:hidden"
      )}
    >
      <Heading
        className="max-lg:hidden"
        level={2}
        size="body"
        weight="semibold"
      >
        {title}
      </Heading>
      {person ? (
        <span className="flex min-w-0 items-center gap-2">
          <Text className="truncate" size="label" tone="muted">
            {personName(person)}{" "}
            {release?.publishedAt === undefined ? "writes it" : "wrote it"}
          </Text>
          <PersonAvatar person={person} size={22} />
        </span>
      ) : null}
    </header>
  );
}
