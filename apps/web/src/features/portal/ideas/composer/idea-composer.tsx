"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PencilSimpleLineIcon } from "@phosphor-icons/react";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useSearchParams } from "next/navigation";
import type { KeyboardEvent, RefObject } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import { PostedNote } from "@/features/portal/ideas/composer/after-posting";
import { BARE_FIELD } from "@/features/portal/ideas/composer/bare-field";
import { firstCheck } from "@/features/portal/ideas/composer/first-check";
import { IdeaDetails } from "@/features/portal/ideas/composer/idea-details";
import { SimilarIdeas } from "@/features/portal/ideas/composer/similar-ideas";
import type { ChangeDraft } from "@/features/portal/ideas/composer/use-idea-draft";
import {
  isStarted,
  useIdeaDraft,
} from "@/features/portal/ideas/composer/use-idea-draft";
import { usePostIdea } from "@/features/portal/ideas/composer/use-post-idea";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { submitWith } from "@/lib/submit-with";

const COUNT_FROM = 80;

interface TitleRowProps {
  describedBy: string;
  inputRef: RefObject<HTMLInputElement | null>;
  isPosting: boolean;
  onChange: (title: string) => void;
  onNext: () => void;
  problem: string | null;
  shouldFocus: boolean;
  title: string;
}

function PostButton({ isPosting }: Pick<TitleRowProps, "isPosting">) {
  return (
    <Button
      aria-busy={isPosting || undefined}
      aria-keyshortcuts="Meta+Enter Control+Enter"
      className="shrink-0 [--cui-button-height:2.5rem]"
      disabled={isPosting}
      focusableWhenDisabled
      size="lg"
      type="submit"
      variant="solid"
    >
      {isPosting ? "Posting…" : "Post idea"}
    </Button>
  );
}

/** One inviting line. Enter goes on to the details instead of sending early. */
function TitleRow(props: TitleRowProps) {
  const { inputRef, problem, shouldFocus } = props;
  useEffect(() => {
    if (shouldFocus) {
      inputRef.current?.focus();
    }
  }, [inputRef, shouldFocus]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const isPlainEnter =
      event.key === "Enter" && !(event.metaKey || event.ctrlKey);
    if (isPlainEnter && !event.nativeEvent.isComposing) {
      event.preventDefault();
      props.onNext();
    }
  };

  return (
    <Field invalid={problem !== null}>
      <div className="flex w-full items-center gap-2.5 p-0.5 ps-4">
        <PencilSimpleLineIcon
          aria-hidden="true"
          className="text-faint size-4.5 shrink-0"
        />
        <Input
          aria-describedby={problem ? undefined : props.describedBy}
          aria-label="Your idea"
          autoComplete="off"
          className={`min-w-0 flex-1 [--cui-field-font-size:var(--text-body-lg)] [--cui-field-height:2.5rem] ${BARE_FIELD}`}
          data-focus-ring="none"
          enterKeyHint="next"
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => props.onChange(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your idea…"
          ref={inputRef}
          value={props.title}
        />
        <PostButton isPosting={props.isPosting} />
      </div>
      {problem ? (
        <div className="ps-11 pb-2.5">
          <FieldError match>{problem}</FieldError>
        </div>
      ) : null}
    </Field>
  );
}

const whatHappensNext = (viewer: PortalViewer, org: Portal["org"]): string =>
  viewer.kind === "person" && viewer.isTeam
    ? "You’re on the team, so this goes on the board right away."
    : firstCheck(org).before;

function ComposerFoot({
  id,
  left,
  problem,
  text,
}: {
  id: string;
  left: number;
  problem: string | null;
  text: string;
}) {
  return (
    <div className="flex items-baseline gap-4 px-1" id={id}>
      {problem ? (
        <Text as="p" className="flex-1" role="alert" size="label" tone="danger">
          {problem}
        </Text>
      ) : (
        <Text as="p" className="flex-1" size="label" tone="muted">
          {text}
        </Text>
      )}
      {left <= MAX_TITLE_LENGTH - COUNT_FROM ? (
        <Text as="p" numeric size="label" tone="muted">
          {left} left
        </Text>
      ) : null}
    </div>
  );
}

const usePictures = (files: readonly string[], change: ChangeDraft) => {
  const [problem, setProblem] = useState<string | null>(null);
  const { isUploading, uploadImage } = useImageUpload({
    onError: setProblem,
  });
  const add = async (picked: File[]) => {
    setProblem(null);
    const uploaded = await Promise.all(picked.map(uploadImage));
    change({ files: [...files, ...uploaded.filter((url) => url !== null)] });
  };
  return { add, isUploading, problem };
};

function useComposer(portal: Portal, viewer: PortalViewer) {
  const details = useRef<HTMLTextAreaElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const refs = { details, email, title };
  const [draft, change, clear] = useIdeaDraft(portal.org._id);
  const pictures = usePictures(draft.files, change);
  const idea = usePostIdea({
    onInvalid: (field) => refs[field].current?.focus(),
    onPosted: clear,
    portal,
    viewer,
  });
  const edit: ChangeDraft = (next) => {
    idea.forget();
    change(next);
  };
  const send = () => {
    if (!(idea.isPosting || pictures.isUploading)) {
      idea.post(draft);
    }
  };
  const problemOf = (field: "email" | "title" | null) =>
    idea.problem?.field === field ? idea.problem.text : null;
  return { draft, edit, idea, pictures, problemOf, refs, send };
}

/** Write it, see whether somebody already asked, add why, post. */
export function IdeaComposer({
  portal,
  viewer,
}: {
  portal: Portal;
  viewer: PortalViewer;
}) {
  const footId = useId();
  const { draft, edit, idea, pictures, problemOf, refs, send } = useComposer(
    portal,
    viewer
  );
  const isOpen = isStarted(draft);
  const problem = problemOf(null) ?? pictures.problem;

  return (
    <div className="flex flex-col gap-2">
      <form
        aria-label="Post an idea"
        className="bg-well ring-field-ring rounded-xl transition-shadow duration-(--duration-fast) ring-inset focus-within:ring-[1.5px]"
        noValidate
        onSubmit={submitWith(send)}
      >
        <TitleRow
          describedBy={footId}
          inputRef={refs.title}
          isPosting={idea.isPosting}
          onChange={(title) => edit({ title })}
          onNext={isOpen ? () => refs.details.current?.focus() : send}
          problem={problemOf("title")}
          shouldFocus={useSearchParams().get("new") === "1"}
          title={draft.title}
        />
        {isOpen ? (
          <IdeaDetails
            detailsRef={refs.details}
            draft={draft}
            email={
              viewer.kind === "visitor"
                ? {
                    emailRef: refs.email,
                    problem: problemOf("email"),
                    teamName: portal.org.name,
                  }
                : null
            }
            images={
              viewer.kind === "person"
                ? { isUploading: pictures.isUploading, onFiles: pictures.add }
                : null
            }
            onChange={edit}
            onSend={send}
          />
        ) : null}
        <SimilarIdeas portal={portal} title={draft.title} />
      </form>
      {isOpen || problem ? (
        <ComposerFoot
          id={footId}
          left={MAX_TITLE_LENGTH - draft.title.length}
          problem={problem}
          text={whatHappensNext(viewer, portal.org)}
        />
      ) : null}
      <PostedNote portal={portal} postedId={idea.postedId} />
    </div>
  );
}
