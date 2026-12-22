import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldControl, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { RefObject } from "react";
import { LiftVote } from "@/components/request/vote/lift-vote";
import type { Idea } from "@/features/marketing/product/demos/collect/ideas";
import { MAX_TITLE_LENGTH } from "@/features/marketing/product/demos/collect/ideas";

function SimilarIdea({
  idea,
  isVoted,
  onVotedChange,
}: {
  idea: Idea;
  isVoted: boolean;
  onVotedChange: (isVoted: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Text size="label" tone="muted">
        Did you mean this idea?
      </Text>
      <div className="flex items-center gap-3">
        <LiftVote
          className="shrink-0"
          count={idea.votes + (isVoted ? 1 : 0)}
          isVoted={isVoted}
          onVotedChange={onVotedChange}
          title={idea.title}
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <Text className="text-pretty" size="label" weight="medium">
            {idea.title}
          </Text>
          <Text size="caption" tone="muted">
            {isVoted
              ? "Your vote counts here. No second request."
              : "Vote for it instead of asking twice."}
          </Text>
        </span>
      </div>
    </div>
  );
}

interface IdeaFormProps {
  inputRef: RefObject<HTMLInputElement | null>;
  isVoted: boolean;
  onPost: () => void;
  onTitleChange: (title: string) => void;
  onVotedChange: (id: string, isVoted: boolean) => void;
  similar: Idea | null;
  title: string;
}

/** The form to post an idea. It looks for the same idea while you type. */
export function IdeaForm({
  inputRef,
  isVoted,
  onPost,
  onTitleChange,
  onVotedChange,
  similar,
  title,
}: IdeaFormProps) {
  return (
    <form
      className="bg-card shadow-raised flex flex-col gap-4 rounded-2xl p-4 sm:min-h-98 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onPost();
      }}
    >
      <Heading level={3} size="heading-4" weight="semibold">
        Share an idea
      </Heading>
      <Field>
        <FieldLabel>Title</FieldLabel>
        <FieldControl
          render={
            <Input
              autoComplete="off"
              maxLength={MAX_TITLE_LENGTH}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="What would help you?"
              ref={inputRef}
              size="md"
              value={title}
            />
          }
        />
      </Field>
      {similar ? (
        <SimilarIdea
          idea={similar}
          isVoted={isVoted}
          onVotedChange={(next) => onVotedChange(similar.id, next)}
        />
      ) : (
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {title.trim()
            ? "Nobody asked for this yet. You would be the first."
            : "Type a title. Reflet looks for the same idea while you write."}
        </Text>
      )}
      <Button
        className="mt-auto w-full"
        disabled={!title.trim()}
        focusableWhenDisabled
        size="md"
        type="submit"
        variant={similar ? "quiet" : "surface"}
      >
        {similar ? "Post a different idea" : "Post idea"}
      </Button>
    </form>
  );
}
