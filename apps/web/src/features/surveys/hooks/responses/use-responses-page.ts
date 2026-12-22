import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { usePagerKeys } from "@/features/feedback/workspace/pager";
import type {
  ResponseItem,
  ResponseItems,
} from "@/features/surveys/hooks/responses/use-response-items";
import { useResponseItems } from "@/features/surveys/hooks/responses/use-response-items";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { ResponseId } from "@/features/surveys/lib/responses/response-types";
import type { ResponsesAddress } from "@/features/surveys/lib/responses/responses-address";
import {
  readResponsesAddress,
  responsesQuery,
} from "@/features/surveys/lib/responses/responses-address";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { countText } from "@/lib/count-words";
import type { ShortcutGroup } from "@/store/page-shortcuts";

const SHORTCUTS: ShortcutGroup = {
  shortcuts: [
    { keys: ["J", "K"], label: "Next and previous response", link: "or" },
  ],
  title: "Responses",
};

/**
 * Without a response in the address the newest one is open. It stays open when
 * somebody else answers meanwhile, so the page never changes under the reader.
 */
function useFirstItem(
  scope: string,
  items: readonly ResponseItem[]
): ResponseId | null {
  const [first, setFirst] = useState<{ id: ResponseId; scope: string }>();
  const [newest] = items;
  if (newest && first?.scope !== scope) {
    setFirst({ id: newest.id, scope });
  }
  return first?.scope === scope ? first.id : (newest?.id ?? null);
}

export interface ResponsesPageState {
  address: ResponsesAddress;
  /** Back to the list, on a phone. */
  close: () => void;
  hrefFor: (responseId: ResponseId) => string;
  list: ResponseItems;
  open: (responseId: ResponseId) => void;
  openId: string | null;
  pager: PagerSteps & { text: string | null };
  show: (change: Partial<ResponsesAddress>) => void;
}

interface StepsInput {
  /** Null while a menu narrows the list: only what is loaded can be counted. */
  everyone: number | null;
  list: ResponseItems;
  open: (id: ResponseId) => void;
  openId: string | null;
}

const stepsFrom = ({
  everyone,
  list: { items, loadMore, pagination },
  open,
  openId,
}: StepsInput): ResponsesPageState["pager"] => {
  const index = items.findIndex(({ id }) => id === openId);
  const previous = items[index - 1];
  const next = items[index + 1];
  const hasMore = pagination === "CanLoadMore";
  const loaded = `${items.length}${pagination === "Exhausted" ? "" : "+"}`;
  const total =
    everyone !== null && everyone > items.length ? countText(everyone) : loaded;
  const goNext = () => {
    if (next) {
      open(next.id);
    }
    // The next page is there before the reader gets to the end of this one.
    if (hasMore && index + 2 >= items.length) {
      loadMore();
    }
  };
  return {
    goNext: next || hasMore ? goNext : undefined,
    goPrevious: previous ? () => open(previous.id) : undefined,
    text: index === -1 ? null : `${index + 1} of ${total}`,
  };
};

/** What the address asks for, the list that belongs to it and who is open. */
export function useResponsesPage(survey: FlowSurvey): ResponsesPageState {
  const pathname = usePathname();
  const params = useSearchParams();
  const address = readResponsesAddress(params, survey.questions);
  const list = useResponseItems(survey, address);
  const hrefFor = (change: Partial<ResponsesAddress>) =>
    `${pathname}${responsesQuery({ ...address, ...change })}`;
  const firstId = useFirstItem(
    responsesQuery({ ...address, responseId: null }),
    list.items
  );
  const openId = address.responseId ?? firstId;

  const replace = (change: Partial<ResponsesAddress>) =>
    window.history.replaceState(null, "", hrefFor(change));
  const open = (responseId: ResponseId) => {
    if (address.responseId) {
      replace({ responseId });
      return;
    }
    // On a phone the response covers the list, and "back" returns to it.
    window.history.pushState(null, "", hrefFor({ responseId }));
  };
  const isNarrowed = address.question !== null || address.status !== "all";
  const pager = stepsFrom({
    everyone: isNarrowed ? null : survey.responseCount,
    list,
    open,
    openId,
  });
  usePagerKeys(pager);
  usePageShortcuts(SHORTCUTS);

  return {
    address,
    close: () => replace({ responseId: null }),
    hrefFor: (responseId) => hrefFor({ responseId }),
    list,
    open,
    openId,
    pager,
    show: (change) => replace({ responseId: null, ...change }),
  };
}
