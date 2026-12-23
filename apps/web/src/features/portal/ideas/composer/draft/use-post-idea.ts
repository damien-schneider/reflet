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
import type { IdeaDraft } from "@/store/portal-drafts";

const emailAddress = z.email();

type IdeaField = "email" | "title";

interface IdeaProblem {
  /** Null when no field is to blame, but the way to us. */
  field: IdeaField | null;
  text: string;
}

const isUsable = (email: string): boolean =>
  email.trim() === "" || emailAddress.safeParse(email.trim()).success;

/** Why it cannot go out yet, in words that say what to do. */
export const draftProblem = ({
  email,
  title,
}: IdeaDraft): (IdeaProblem & { field: IdeaField }) | null => {
  if (title.trim() === "") {
    return { field: "title", text: "Write your idea first" };
  }
  return isUsable(email)
    ? null
    : { field: "email", text: "Check the email address, or leave it empty" };
};

const sendProblem = (error: unknown): string =>
  isRateLimitedError(error)
    ? "You’ve sent a lot in a short time. Wait a minute, then try again."
    : convexErrorMessage(
        error,
        "Couldn’t send your idea. Your text is safe. Check your connection and try again."
      );

interface PostIdeaOptions {
  /** For focus: the person goes on typing where something is missing. */
  onInvalid: (field: IdeaField) => void;
  onPosted: () => void;
  portal: Pick<Portal, "org">;
  viewer: PortalViewer;
}

const IDLE = { isPosting: false, postedId: null, problem: null };

export function usePostIdea({
  onInvalid,
  onPosted,
  portal,
  viewer,
}: PostIdeaOptions) {
  const postAsVisitor = useMutation(api.feedback.actions.createPublicOrg);
  const postAsPerson = useMutation(api.feedback.mutations.create);
  const [state, setState] = useState<{
    isPosting: boolean;
    postedId: Id<"feedback"> | null;
    problem: IdeaProblem | null;
  }>(IDLE);

  const source =
    viewer.kind === "person" && viewer.isTeam ? "admin" : "public_board";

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

  const post = async (written: IdeaDraft) => {
    // Only a visitor sees the email field, so nobody else can correct it.
    const draft =
      viewer.kind === "visitor" || isUsable(written.email)
        ? written
        : { ...written, email: "" };
    const problem = draftProblem(draft);
    if (problem) {
      setState({ ...IDLE, problem });
      onInvalid(problem.field);
      return;
    }
    setState({ ...IDLE, isPosting: true });
    try {
      const postedId = await send(draft);
      capture("feedback_created", { source });
      setState({ ...IDLE, postedId });
      onPosted();
    } catch (error) {
      setState({
        ...IDLE,
        problem: { field: null, text: sendProblem(error) },
      });
    }
  };

  return {
    ...state,
    /** Typing answers a problem and starts the next idea. */
    forget: () => {
      if (state.postedId || state.problem) {
        setState(IDLE);
      }
    },
    post,
  };
}
