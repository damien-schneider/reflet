"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { ResponseRow } from "@/features/surveys/components/responses/list/response-row";
import type { ResponsesPageState } from "@/features/surveys/hooks/responses/use-responses-page";
import type { ResponsesAddress } from "@/features/surveys/lib/responses/responses-address";

const EMPTY_WORDS = {
  abandoned: {
    description: "Nobody has left before the end so far.",
    title: "Nobody left partway",
  },
  all: {
    description: "People show up here from their first answer on.",
    title: "No responses yet",
  },
  completed: {
    description: "People show up here when they reach an ending.",
    title: "Nobody has finished yet",
  },
  in_progress: {
    description: "People who started in the last day and are not done yet.",
    title: "Nobody is answering right now",
  },
} as const satisfies Record<
  ResponsesAddress["status"],
  { description: string; title: string }
>;

function NothingHere({
  address,
  onShow,
}: {
  address: ResponsesAddress;
  onShow: ResponsesPageState["show"];
}) {
  const { description, title } = address.question
    ? {
        description: "Nobody has answered this question so far.",
        title: "No answers yet",
      }
    : EMPTY_WORDS[address.status];
  return (
    <EmptyState
      action={
        <Button
          onClick={() => onShow({ question: null, status: "all" })}
          variant="surface"
        >
          Show every response
        </Button>
      }
      description={description}
      icon={<ProductIcon name="surveys" />}
      title={title}
    />
  );
}

/** Newest first. The open one stays marked while J and K move through it. */
export function ResponsesList({
  address,
  hrefFor,
  list: { items, loadMore, pagination },
  open,
  openId,
  show,
}: ResponsesPageState) {
  if (pagination === "LoadingFirstPage") {
    return <ListSkeleton label="Loading responses" rows={8} shape="message" />;
  }
  if (items.length === 0 && pagination === "Exhausted") {
    return <NothingHere address={address} onShow={show} />;
  }
  const isLoading = pagination === "LoadingMore";
  return (
    <>
      <ul
        aria-label={address.question ? "Answers" : "Responses"}
        className="flex flex-col gap-0.5"
      >
        {items.map((item) => (
          <li key={item.id}>
            <ResponseRow
              href={hrefFor(item.id)}
              isOpen={item.id === openId}
              isPicked={address.responseId !== null}
              item={item}
              leadsWithAnswer={address.question !== null}
              onOpen={() => open(item.id)}
            />
          </li>
        ))}
      </ul>
      {pagination === "Exhausted" ? null : (
        <div className="flex justify-center pt-3">
          <Button
            aria-busy={isLoading}
            disabled={isLoading}
            focusableWhenDisabled
            onClick={loadMore}
            variant="ghost"
          >
            {isLoading ? "Loading more" : "Show older ones"}
          </Button>
        </div>
      )}
    </>
  );
}
