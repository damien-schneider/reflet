"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { votesText } from "@/components/request/vote/format-count";
import {
  compareHref,
  requestHref,
} from "@/features/feedback/workspace/request-links";
import type { RequestDetail } from "@/features/feedback/workspace/types";

interface SimilarRequestProps {
  request: Pick<RequestDetail, "_id" | "similarTo">;
  slug: string;
}

/** The one request that reads like this one, at the foot of the pane. */
export function SimilarRequest({ request, slug }: SimilarRequestProps) {
  const { similarTo } = request;
  if (!similarTo) {
    return null;
  }
  return (
    <section
      aria-label="Looks like the same request"
      className="mt-auto flex w-full items-center gap-2.5"
    >
      <div className="min-w-0 flex-1">
        <Text as="p" size="caption" tone="muted">
          Looks like the same request
        </Text>
        <Text
          as="p"
          className="truncate"
          size="label"
          tone="foreground"
          weight="medium"
        >
          <Link
            className="rounded-sm underline-offset-3 hover:underline"
            href={requestHref(slug, similarTo.feedbackId)}
          >
            {similarTo.title}
          </Link>
          , {votesText(similarTo.voteCount)}
        </Text>
      </div>
      <ButtonLink
        render={
          <Link
            href={compareHref(slug, {
              firstId: request._id,
              secondId: similarTo.feedbackId,
            })}
          />
        }
        size="xs"
        variant="surface"
      >
        Compare
      </ButtonLink>
    </section>
  );
}
