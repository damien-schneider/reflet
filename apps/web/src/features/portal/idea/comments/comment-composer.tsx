"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { XIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useAtom } from "jotai";
import type { RefObject } from "react";
import { Composer } from "@/components/message/composer/composer";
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
  onAnswerToChange: (answerTo: AnswerTo | null) => void;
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
  const [drafts, setDrafts] = useAtom(commentDraftsAtom);
  const { signInFor } = useSignInFor();
  const create = useMutation(api.feedback.comments.create);
  const text = drafts[feedbackId] ?? "";

  const post = async (body: string) => {
    const comment = { body, feedbackId, parentId: answerTo?.id };
    if (viewer.kind !== "person") {
      signInFor({ kind: "comment", ...comment });
      return false;
    }
    await create(comment);
    onAnswerToChange(null);
    return true;
  };

  return (
    <div
      className="bg-background sticky bottom-0 z-(--z-sticky) mt-auto flex flex-col gap-1.5 pt-3 pb-4"
      id="phone-bar"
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
        onValueChange={(value) =>
          setDrafts((current) => ({ ...current, [feedbackId]: value }))
        }
        placeholder="Add a comment…"
        sendLabel="Post"
        value={text}
      />
    </div>
  );
}
