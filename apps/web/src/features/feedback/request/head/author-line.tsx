"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { PersonAvatar } from "@/components/person/person-avatar";
import { PersonHover } from "@/components/person/person-hover";
import { momentInSentence } from "@/features/feedback/request/head/asked-text";
import {
  authorName,
  requestAuthor,
  trustOf,
} from "@/features/feedback/workspace/request-person";
import type {
  RequestAuthor,
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { PersonProfileCard } from "@/features/people/person-profile-card";
import { momentLabel } from "@/lib/moment-label";

interface AuthorLineProps {
  request: Pick<RequestDetail, "_id" | "author" | "createdAt">;
  workspace: RequestWorkspace;
}

const affiliationOf = (
  { company, kind }: RequestAuthor,
  workspaceName: string
): string | null => {
  if (kind === "team") {
    return `${workspaceName} team`;
  }
  return kind === "visitor" ? "Not signed in" : company;
};

/** Who said it, when, and what is known about them on hover. */
export function AuthorLine({ request, workspace }: AuthorLineProps) {
  const { _id, author, createdAt } = request;
  const person = requestAuthor(author);
  const name = authorName(author);
  const affiliation = affiliationOf(author, workspace.name);
  const nameText = (
    <Text as="span" className="text-left" size="label" weight="semibold">
      {name}
    </Text>
  );
  const isPerson = author.kind !== "cli";
  const card = (
    <PersonProfileCard
      known={{
        person,
        ref: { feedbackId: _id },
        trust: trustOf(author),
      }}
      organizationId={workspace.id}
    />
  );
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2">
      <PersonAvatar person={person} size={24} />
      {isPerson ? (
        <PersonHover card={card} className="self-center" name={name}>
          {nameText}
        </PersonHover>
      ) : (
        nameText
      )}
      <Text as="span" size="label" suppressHydrationWarning tone="muted">
        {affiliation
          ? `${affiliation}, ${momentInSentence(createdAt)}`
          : momentLabel(createdAt)}
      </Text>
    </div>
  );
}
