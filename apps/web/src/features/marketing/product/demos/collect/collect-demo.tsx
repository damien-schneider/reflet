"use client";

import { useRef, useState } from "react";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import { IdeaForm } from "@/features/marketing/product/demos/collect/idea-form";
import { IdeaList } from "@/features/marketing/product/demos/collect/idea-list";
import {
  FIRST_DRAFT,
  findSimilarIdea,
  IDEAS,
} from "@/features/marketing/product/demos/collect/ideas";

const OWN_IDEA_ID = "yours";

/** Vote, or start typing an idea that somebody already had. */
export function CollectDemo() {
  const input = useRef<HTMLInputElement>(null);
  const [ideas, setIdeas] = useState(IDEAS);
  const [votedIds, setVotedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [title, setTitle] = useState(FIRST_DRAFT);
  const [announcement, setAnnouncement] = useState("");
  const similar = findSimilarIdea(title, ideas);

  const setVoted = (id: string, isVoted: boolean) => {
    const next = new Set(votedIds);
    if (isVoted) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setVotedIds(next);
  };
  const post = () => {
    const author = { name: "You" };
    const own = { author, comments: 0, id: OWN_IDEA_ID, title, votes: 0 };
    setIdeas([...IDEAS, own]);
    setVoted(OWN_IDEA_ID, true);
    setTitle("");
    setAnnouncement(`Posted “${title}”. It starts with your vote.`);
  };

  return (
    <DemoWindow
      className="grid content-center gap-4 sm:grid-cols-2 sm:gap-5 lg:min-h-150"
      label="Example: a feedback board and its form"
    >
      <IdeaList
        ideas={ideas}
        onShare={() => {
          setTitle("");
          input.current?.focus();
        }}
        onVotedChange={setVoted}
        votedIds={votedIds}
      />
      <IdeaForm
        inputRef={input}
        isVoted={similar ? votedIds.has(similar.id) : false}
        onPost={post}
        onTitleChange={setTitle}
        onVotedChange={setVoted}
        similar={similar}
        title={title}
      />
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </DemoWindow>
  );
}
