"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { useState } from "react";
import { GroupHead } from "@/components/list/group-head";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { looksLikeSpam } from "@/features/feedback/review/review-reason";
import { reviewHref } from "@/features/feedback/workspace/request-links";
import {
  authorName,
  requestAuthor,
} from "@/features/feedback/workspace/request-person";
import type { RequestId } from "@/features/feedback/workspace/types";

const HEAD_ID = "also-waiting";
const SHOWN = 6;

interface AlsoWaitingProps {
  onOpen: (requestId: RequestId) => void;
  requests: readonly PendingRequest[];
  slug: string;
}

function WaitingRow({
  onOpen,
  request,
  slug,
}: Pick<AlsoWaitingProps, "onOpen" | "slug"> & { request: PendingRequest }) {
  const { _id, author, createdAt, title } = request;
  return (
    <li className="hover:bg-hover has-[a:focus-visible]:outline-ring relative flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors duration-(--duration-fast) has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-1">
      <PersonAvatar person={requestAuthor(author)} size={20} />
      <Link
        className="min-w-0 flex-1 outline-none after:absolute after:inset-0"
        href={reviewHref(slug, _id)}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) {
            return;
          }
          event.preventDefault();
          onOpen(_id);
        }}
      >
        <Text as="span" className="block truncate" weight="medium">
          {title}
        </Text>
        <span className="sr-only">, asked by {authorName(author)}</span>
      </Link>
      {looksLikeSpam(request) ? (
        <Text as="span" className="shrink-0" size="label" tone="warning">
          Looks like spam
        </Text>
      ) : null}
      <RelativeAge at={createdAt} className="min-w-7 shrink-0 text-right" />
    </li>
  );
}

/** The rest of the queue, so nobody has to walk through it to know it. */
export function AlsoWaiting({ onOpen, requests, slug }: AlsoWaitingProps) {
  const [isOpen, setIsOpen] = useState(false);
  if (requests.length === 0) {
    return null;
  }
  const isLong = requests.length > SHOWN + 1;
  const shown = isLong && !isOpen ? requests.slice(0, SHOWN) : requests;
  return (
    <section aria-labelledby={HEAD_ID} className="flex flex-col gap-1">
      <GroupHead
        className="px-3"
        count={requests.length}
        id={HEAD_ID}
        label="Also waiting"
      />
      <ul className="flex flex-col">
        {shown.map((request) => (
          <WaitingRow
            key={request._id}
            onOpen={onOpen}
            request={request}
            slug={slug}
          />
        ))}
      </ul>
      {isLong && !isOpen ? (
        <span>
          <Button onClick={() => setIsOpen(true)} variant="quiet">
            Show all {requests.length}
          </Button>
        </span>
      ) : null}
    </section>
  );
}
