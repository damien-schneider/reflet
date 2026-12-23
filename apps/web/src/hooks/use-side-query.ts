import { useQuery_experimental as useQueryState } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import { getFunctionName } from "convex/server";
import { useEffect, useState } from "react";

export const ASK_AGAIN_MS = 30_000;

interface SideAnswer<Query extends FunctionReference<"query">> {
  /** Undefined while it loads, and when it failed. */
  data: FunctionReturnType<Query> | undefined;
  hasFailed: boolean;
}

/**
 * A query beside the work of the page: a count in the menu, a hint while
 * somebody types. When one fails, `useQuery` puts an error in the place of the
 * whole page. This one leaves the page as it is, without the answer, and asks
 * again a little later.
 */
export function useSideQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query> | "skip"
): SideAnswer<Query> {
  const question = JSON.stringify([getFunctionName(query), args]);
  const [failed, setFailed] = useState<string | null>(null);
  const isWaiting = failed === question;
  /** Convex keeps a failure for as long as somebody listens to it. */
  const state = useQueryState({ args: isWaiting ? "skip" : args, query });
  const hasFailed = isWaiting || state.status === "error";
  if (hasFailed !== isWaiting) {
    setFailed(question);
  }

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setTimeout(() => setFailed(null), ASK_AGAIN_MS);
    return () => clearTimeout(timer);
  }, [isWaiting]);

  return {
    data: state.status === "success" ? state.data : undefined,
    hasFailed,
  };
}
