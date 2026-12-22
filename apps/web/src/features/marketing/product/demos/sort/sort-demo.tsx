"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import type { DuplicateDecision } from "@/features/marketing/product/demos/sort/duplicate-card";
import { DuplicateCard } from "@/features/marketing/product/demos/sort/duplicate-card";
import type { TagDecision } from "@/features/marketing/product/demos/sort/sorting";
import {
  DUPLICATE,
  REQUEST,
  TAG_SUGGESTIONS,
} from "@/features/marketing/product/demos/sort/sorting";
import { TagRow } from "@/features/marketing/product/demos/sort/tag-row";

const TAGS_TITLE_ID = "sort-demo-tags";
const DUPLICATE_TITLE_ID = "sort-demo-duplicate";

function RequestHead({ votes }: { votes: number }) {
  return (
    <div className="bg-card shadow-raised flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
      <span className="flex items-center justify-between gap-3">
        <StageGlyph status="under_review" />
        <LiftMark count={votes} />
      </span>
      <Heading level={3} size="heading-3" weight="semibold">
        {REQUEST.title}
      </Heading>
      <span className="flex items-center gap-2">
        <PersonAvatar person={REQUEST.author} size={20} />
        <Text size="label" tone="muted">
          {REQUEST.author.name}, from the reports page
        </Text>
      </span>
      <div className="text-prose">
        <Text as="p" className="text-pretty">
          {REQUEST.body}
        </Text>
      </div>
    </div>
  );
}

/** A request the way it reaches the team: sorted, and waiting for a decision. */
export function SortDemo() {
  const [tags, setTags] = useState<Record<string, TagDecision>>({});
  const [duplicate, setDuplicate] = useState<DuplicateDecision>("open");
  const votes = REQUEST.votes + (duplicate === "merged" ? DUPLICATE.votes : 0);

  return (
    <DemoWindow
      className="flex flex-col justify-center gap-8"
      label="Example: a new request, sorted by Reflet"
    >
      <RequestHead votes={votes} />
      <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
        <section aria-labelledby={TAGS_TITLE_ID}>
          <Heading
            id={TAGS_TITLE_ID}
            level={4}
            size="caption"
            tone="muted"
            weight="medium"
          >
            Tags Reflet suggests
          </Heading>
          <ul className="flex flex-col pt-1.5">
            {TAG_SUGGESTIONS.map((tag) => (
              <TagRow
                decision={tags[tag.id] ?? "suggested"}
                key={tag.id}
                onDecide={(decision) =>
                  setTags({ ...tags, [tag.id]: decision })
                }
                tag={tag}
              />
            ))}
          </ul>
        </section>
        <section
          aria-labelledby={DUPLICATE_TITLE_ID}
          className="flex flex-col gap-2.5"
        >
          <Heading
            id={DUPLICATE_TITLE_ID}
            level={4}
            size="caption"
            tone="muted"
            weight="medium"
          >
            Somebody asked before
          </Heading>
          <DuplicateCard decision={duplicate} onDecide={setDuplicate} />
        </section>
      </div>
      <p className="sr-only" role="status">
        {duplicate === "merged"
          ? `Merged. The request has ${votes} votes now.`
          : ""}
      </p>
    </DemoWindow>
  );
}
