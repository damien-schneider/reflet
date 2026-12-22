"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { historyEvents } from "@/features/feedback/request/history/history-events";
import { SortingRunView } from "@/features/feedback/request/history/sorting-run-view";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestDetail,
  RequestId,
} from "@/features/feedback/workspace/types";
import { momentLabel } from "@/lib/moment-label";

function HistoryList({
  request,
  slug,
}: {
  request: RequestDetail;
  slug: string;
}) {
  return (
    <>
      <ol className="flex flex-col gap-3.5">
        {historyEvents(request).map(({ at, id, text }) => (
          <li className="flex gap-4" key={id}>
            <Text
              as="span"
              className="w-28 shrink-0"
              size="label"
              suppressHydrationWarning
              tone="muted"
            >
              {momentLabel(at)}
            </Text>
            <Text as="span" className="min-w-0 flex-1 break-words" size="label">
              {text}
            </Text>
          </li>
        ))}
      </ol>
      {request.mergedIn.length > 0 ? (
        <section className="flex flex-col gap-2">
          <Text size="caption" tone="muted" weight="medium">
            Merged into this one
          </Text>
          <ul className="flex flex-col gap-1.5">
            {request.mergedIn.map(({ _id, title }) => (
              <li key={_id}>
                <Text as="span" size="label">
                  <Link
                    className="rounded-sm underline-offset-3 hover:underline"
                    href={requestHref(slug, _id)}
                  >
                    {title}
                  </Link>
                </Text>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function SortingRuns({ requestId }: { requestId: RequestId }) {
  const runs = useQuery(api.feedback.triage_runs.list, {
    feedbackId: requestId,
  });
  if (runs === undefined) {
    return (
      <div role="status">
        <span className="sr-only">Loading</span>
        <Skeleton aria-hidden="true" className="h-40 w-full" />
      </div>
    );
  }
  return runs.length === 0 ? (
    <Text size="label" tone="muted">
      Reflet has not sorted this one yet.
    </Text>
  ) : (
    runs.map((run) => <SortingRunView key={run._id} run={run} />)
  );
}

export type RequestSheet = "history" | "sorting";

interface RequestSheetsProps {
  onClose: () => void;
  open: RequestSheet | null;
  request: RequestDetail;
  slug: string;
}

/** What happened to a request, and how Reflet came to its answers. */
export function RequestSheets({
  onClose,
  open,
  request,
  slug,
}: RequestSheetsProps) {
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      onClose();
    }
  };
  return (
    <>
      <Sheet onOpenChange={onOpenChange} open={open === "history"}>
        <SheetContent className="w-full max-w-md" showCloseButton>
          <SheetHeader>
            <SheetTitle>History</SheetTitle>
          </SheetHeader>
          <SheetBody className="gap-8">
            <HistoryList request={request} slug={slug} />
          </SheetBody>
        </SheetContent>
      </Sheet>
      <Sheet onOpenChange={onOpenChange} open={open === "sorting"}>
        <SheetContent className="w-full max-w-md" showCloseButton>
          <SheetHeader>
            <SheetTitle>How Reflet sorted it</SheetTitle>
            <SheetDescription>
              It suggests tags, spots spam and says when to ask for more. It
              never picks an owner, and your own choices always win.
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="gap-10">
            {open === "sorting" ? (
              <SortingRuns requestId={request._id} />
            ) : null}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
