"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { z } from "zod";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { capture } from "@/lib/analytics";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import type { IdeaDraft } from "@/store/portal";

const emailAddress = z.email();

/** Why it cannot go out yet, in words that say what to do. */
export const draftProblem = ({ email, title }: IdeaDraft): string | null => {
  if (title.trim() === "") {
    return "Give your idea a title first.";
  }
  return email.trim() === "" || emailAddress.safeParse(email.trim()).success
    ? null
    : "Check the email address, or leave it empty.";
};

const sendProblem = (error: unknown): string =>
  isRateLimitedError(error)
    ? "You’ve sent a lot in a short time. Wait a minute, then try again."
    : convexErrorMessage(
        error,
        "Couldn’t send your idea. Your text is safe. Check your connection and try again."
      );

interface PostIdeaOptions {
  onPosted: () => void;
  portal: Pick<Portal, "org">;
  viewer: PortalViewer;
}

export function usePostIdea({ onPosted, portal, viewer }: PostIdeaOptions) {
  const postAsVisitor = useMutation(api.feedback.actions.createPublicOrg);
  const postAsPerson = useMutation(api.feedback.mutations.create);
  const [state, setState] = useState<{
    isPosting: boolean;
    postedId: Id<"feedback"> | null;
    problem: string | null;
  }>({ isPosting: false, postedId: null, problem: null });

  const isTeam = viewer.kind === "person" && viewer.isTeam;

  const send = (draft: IdeaDraft): Promise<Id<"feedback">> => {
    const content = {
      attachments: draft.files.length > 0 ? [...draft.files] : undefined,
      description: draft.description.trim(),
      organizationId: portal.org._id,
      title: draft.title.trim(),
    };
    return viewer.kind === "person"
      ? postAsPerson(content)
      : postAsVisitor({
          ...content,
          email: draft.email.trim() || undefined,
        });
  };

  const post = async (draft: IdeaDraft) => {
    const problem = draftProblem(draft);
    if (problem) {
      setState({ isPosting: false, postedId: null, problem });
      return;
    }
    setState({ isPosting: true, postedId: null, problem: null });
    try {
      const postedId = await send(draft);
      capture("feedback_created", {
        source: isTeam ? "admin" : "public_board",
      });
      setState({ isPosting: false, postedId, problem: null });
      onPosted();
    } catch (error) {
      setState({
        isPosting: false,
        postedId: null,
        problem: sendProblem(error),
      });
    }
  };

  return {
    ...state,
    /** Typing answers a problem and starts the next idea. */
    forget: () => {
      if (state.postedId || state.problem) {
        setState({ isPosting: false, postedId: null, problem: null });
      }
    },
    post,
  };
}
