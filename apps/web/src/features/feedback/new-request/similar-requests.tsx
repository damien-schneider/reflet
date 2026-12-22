"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { votesText } from "@/components/request/vote/format-count";
import { isAbout } from "@/features/feedback/compare/is-about";
import type { Asker } from "@/features/feedback/new-request/request-draft";
import { askerName } from "@/features/feedback/new-request/request-draft";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestCard,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const SEARCH_DELAY_MS = 250;
const MIN_LENGTH = 4;
const MOST_SHOWN = 3;

interface SimilarRequestsProps {
  asker: Asker | null;
  onAddAsker: (request: RequestCard) => void;
  title: string;
  workspace: RequestWorkspace;
}

function SimilarRow({
  asker,
  onAddAsker,
  request,
  slug,
}: Pick<SimilarRequestsProps, "asker" | "onAddAsker"> & {
  request: RequestCard;
  slug: string;
}) {
  return (
    <li className="flex min-h-10 items-center gap-3 px-1 py-1.5">
      <span className="flex min-w-0 flex-1 flex-col">
        <Link
          className="min-w-0 hover:underline"
          href={requestHref(slug, request._id)}
          rel="noopener"
          target="_blank"
          title={request.title}
        >
          <Text
            as="span"
            className="block truncate"
            size="label"
            weight="medium"
          >
            {request.title}
          </Text>
        </Link>
        <span className="flex items-center gap-2.5">
          <Text as="span" numeric size="caption" tone="muted">
            {votesText(request.voteCount)}
          </Text>
          <StageGlyph
            label={request.organizationStatus?.name}
            status={request.status}
          />
        </span>
      </span>
      {asker ? (
        <Button
          aria-label={`Add ${askerName(asker)} to ${request.title}`}
          onClick={() => onAddAsker(request)}
          size="xs"
          variant="surface"
        >
          Add {askerName(asker)}
        </Button>
      ) : null}
    </li>
  );
}

/** What people asked for before, while the title is typed. */
export function SimilarRequests({
  asker,
  onAddAsker,
  title,
  workspace,
}: SimilarRequestsProps) {
  const text = useDebouncedValue(title.trim(), SEARCH_DELAY_MS);
  const found = useQuery(
    api.duplicates.compare.search,
    text.length >= MIN_LENGTH ? { organizationId: workspace.id, text } : "skip"
  );
  const requests =
    title.trim().length >= MIN_LENGTH
      ? (found ?? []).filter(isAbout(text)).slice(0, MOST_SHOWN)
      : [];
  return (
    <div aria-live="polite" className="empty:hidden">
      {requests.length > 0 ? (
        <section
          aria-label="Similar requests"
          className="animate-in fade-in flex flex-col duration-(--duration-base) motion-reduce:animate-none"
        >
          <div className="px-1">
            <Text size="label" tone="muted">
              {asker
                ? "Somebody asked for this before. Add them there?"
                : "Somebody may have asked for this already."}
            </Text>
          </div>
          <ul>
            {requests.map((request) => (
              <SimilarRow
                asker={asker}
                key={request._id}
                onAddAsker={onAddAsker}
                request={request}
                slug={workspace.slug}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
