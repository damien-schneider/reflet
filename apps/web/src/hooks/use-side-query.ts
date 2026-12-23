import type { UseQueryResult } from "convex/react";
import { useQuery_experimental as useQueryState } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import { getFunctionName } from "convex/server";
import { useEffect, useState } from "react";

export const ASK_AGAIN_MS = 30_000;

interface Memory<Data> {
  data: Data | undefined;
  hasFailed: boolean;
  /** Convex keeps a failure while somebody listens, so nobody does for a bit. */
  isResting: boolean;
  question: string;
}

const awake = <Data>(memory: Memory<Data>): Memory<Data> =>
  memory.isResting ? { ...memory, isResting: false } : memory;

/** What is known after the server said `state`. The same object means no news. */
function remember<Data>(
  known: Memory<Data>,
  state: UseQueryResult<Data>
): Memory<Data> {
  if (state.status === "error") {
    return { ...known, hasFailed: true, isResting: true };
  }
  if (
    state.status === "pending" ||
    (Object.is(known.data, state.data) && !known.hasFailed)
  ) {
    return known;
  }
  return { ...known, data: state.data, hasFailed: false };
}

interface SideAnswer<Data> {
  /** Asks a server that failed again, for those who know that it works now. */
  askAgain: () => void;
  /** The last answer, also after a failure. Undefined while there is none. */
  data: Data | undefined;
  /** The last try failed, so `data` may be missing or old. */
  hasFailed: boolean;
}

/**
 * A query beside the work of the page: a count in the menu, a hint while
 * somebody types. When one fails, `useQuery` puts an error in the place of the
 * whole page. This one leaves the page as it is and asks again a little later.
 */
export function useSideQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query> | "skip"
): SideAnswer<FunctionReturnType<Query>> {
  const question = JSON.stringify([getFunctionName(query), args]);
  const blank = { data: undefined, hasFailed: false, isResting: false };
  const [memory, setMemory] = useState<Memory<FunctionReturnType<Query>>>({
    ...blank,
    question,
  });
  const known = memory.question === question ? memory : { ...blank, question };
  const state = useQueryState({
    args: known.isResting ? "skip" : args,
    query,
  });
  const next = remember(known, state);
  if (next !== memory) {
    setMemory(next);
  }
  const { data, hasFailed } = next;

  useEffect(() => {
    if (!hasFailed) {
      return;
    }
    const timer = setInterval(() => setMemory(awake), ASK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [hasFailed]);

  return { askAgain: () => setMemory(awake), data, hasFailed };
}
