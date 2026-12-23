"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { XIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useAtom } from "jotai";
import type { Dispatch, RefObject, SetStateAction } from "react";
import { Composer } from "@/components/message/composer/composer";
import type { TextRest } from "@/components/message/composer/use-composer";
import { useSignInFor } from "@/features/portal/hooks/use-sign-in-for";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { commentDraftsAtom } from "@/store/portal";

export interface AnswerTo {
  id: Id<"comments">;
  name: string;
}

interface CommentComposerProps {
  answerTo: AnswerTo | null;
  feedbackId: Id<"feedback">;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onAnswerToChange: Dispatch<SetStateAction<AnswerTo | null>>;
  viewer: PortalViewer;
  workspaceName: string;
}

const audienceOf = (viewer: PortalViewer, name: string) => {
  if (viewer.kind === "person" && viewer.isTeam) {
    return {
      channel: "public",
      text: `Everyone reads it, as the answer of the ${name} team.`,
    } as const;
  }
  return viewer.kind === "visitor"
    ? ({ channel: "public", text: "You sign in when you post it." } as const)
    : undefined;
};

/** Always within reach. Signing in comes after writing, never before. */
export function CommentComposer({
  answerTo,
  feedbackId,
  inputRef,
  onAnswerToChange,
  viewer,
  workspaceName,
}: CommentComposerProps) {
  const [drafts, setDraft] = useAtom(commentDraftsAtom);
  const signInFor = useSignInFor();
  const create = useMutation(api.feedback.comments.create);
  const text = drafts[feedbackId] ?? "";
  const write = (next: string | TextRest) =>
    setDraft({ id: feedbackId, text: next });

  const post = async (body: string) => {
    const comment = { body, feedbackId, parentId: answerTo?.id };
    if (viewer.kind !== "person") {
      signInFor({ kind: "comment", ...comment });
      return false;
    }
    await create(comment);
    // They can pick another comment to answer while this one is posted.
    onAnswerToChange((current) => (current === answerTo ? null : current));
    return true;
  };

  return (
    <div
      className="bg-background sticky bottom-0 z-(--z-sticky) mt-auto flex flex-col gap-1.5 pt-3 pb-4"
      id="comment-dock"
    >
      {answerTo ? (
        <div className="flex items-center gap-1 ps-4">
          <Text as="p" className="min-w-0 truncate" size="label" tone="muted">
            Answering {answerTo.name}
          </Text>
          <Button
            aria-label={`Stop answering ${answerTo.name}`}
            iconOnly
            onClick={() => onAnswerToChange(null)}
            size="xs"
            variant="quiet"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ) : null}
      <Composer
        audience={text.trim() ? audienceOf(viewer, workspaceName) : undefined}
        inputRef={inputRef}
        label="Comment"
        layout="inline"
        onSend={({ text: body }) => post(body)}
        onSent={write}
        onValueChange={write}
        placeholder="Add a comment…"
        sendLabel="Post"
        value={text}
      />
    </div>
  );
}
