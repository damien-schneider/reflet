"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import {
  CheckCircleIcon,
  EyeSlashIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PostedPictures, PostedText } from "@/components/written/posted-text";
import { SimilarRequest } from "@/features/feedback/request/answer/similar-request";
import { AuthorLine } from "@/features/feedback/request/head/author-line";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import {
  isVague,
  looksLikeSpam,
  reviewReason,
} from "@/features/feedback/review/review-reason";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { PersonSheetBoundary } from "@/features/people/person-sheet";

interface ReviewCardProps {
  /** The three answers, for whoever may give them, or the way on. */
  answers: ReactNode;
  /** Somebody else answered it while it was on screen. */
  isAnswered: boolean;
  request: PendingRequest;
  workspace: RequestWorkspace;
}

type RequestPartProps = Pick<ReviewCardProps, "request" | "workspace">;

function Strip({ children, icon }: { children: ReactNode; icon: ReactNode }) {
  return (
    <div className="bg-well border-line flex items-start gap-2 rounded-t-xl border-b px-5 py-2.5 sm:px-6">
      <span className="flex h-lh shrink-0 items-center">{icon}</span>
      <Text as="p" size="label" tone="muted">
        {children}
      </Text>
    </div>
  );
}

function HeldBecause({ request, workspace }: RequestPartProps) {
  const isSpam = looksLikeSpam(request);
  const Icon = isSpam ? WarningCircleIcon : EyeSlashIcon;
  return (
    <Strip
      icon={
        <Icon
          aria-hidden="true"
          className={
            isSpam ? "text-warning-text size-4" : "text-muted-foreground size-4"
          }
        />
      }
    >
      <span className="sr-only">Why it waits: </span>
      {reviewReason(request, workspace.approvesFirst)}
      {isVague(request) ? " It may be too vague to act on." : null}
    </Strip>
  );
}

function AnsweredMeanwhile() {
  return (
    <Strip icon={<CheckCircleIcon aria-hidden="true" className="size-4" />}>
      It was answered while you read it, so it no longer waits.
    </Strip>
  );
}

function AskedWords({ request, workspace }: RequestPartProps) {
  const { attachments, author, description } = request;
  return (
    <>
      <Heading className="text-pretty" level={2} size="heading-2">
        <Link
          className="rounded-sm break-words underline-offset-4 hover:underline"
          href={requestHref(workspace.slug, request._id)}
        >
          {request.title}
        </Link>
      </Heading>
      <PersonSheetBoundary
        key={request._id}
        organizationId={workspace.id}
        orgSlug={workspace.slug}
      >
        <AuthorLine request={request} workspace={workspace} />
      </PersonSheetBoundary>
      {description.trim() ? (
        <PostedText by={author.kind} headingLevel={3} text={description} />
      ) : (
        <Text as="p" tone="muted">
          They wrote nothing besides the title.
        </Text>
      )}
      <PostedPictures by={author.kind} urls={attachments} />
    </>
  );
}

/** One request, why it waits, and what can be done with it. */
export function ReviewCard({
  answers,
  isAnswered,
  request,
  workspace,
}: ReviewCardProps) {
  return (
    <article
      aria-label={request.title}
      className="bg-card shadow-raised flex flex-col rounded-xl"
    >
      {isAnswered ? (
        <AnsweredMeanwhile />
      ) : (
        <HeldBecause request={request} workspace={workspace} />
      )}
      <div className="flex min-h-56 flex-col gap-3.5 px-5 py-5 sm:px-6 sm:py-6">
        <AskedWords request={request} workspace={workspace} />
      </div>
      {request.similarTo ? (
        <div className="border-line border-t px-5 py-3 sm:px-6">
          <SimilarRequest request={request} slug={workspace.slug} />
        </div>
      ) : null}
      {answers}
    </article>
  );
}
