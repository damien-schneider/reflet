import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
  PaginationResult,
} from "convex/server";
import { getFunctionName } from "convex/server";
import { vi } from "vitest";

type AnyFunction = FunctionReference<"action" | "mutation" | "query">;

const answers = new Map<string, unknown>();

/** Every mutation and action a page sent, by name, in order. */
export const sent = vi.fn<(name: string, args: unknown) => Promise<unknown>>();

/** What a query returns from now on. Without an answer it is still loading. */
export function answer<Query extends FunctionReference<"query">>(
  query: Query,
  value: FunctionReturnType<Query>
): void {
  answers.set(getFunctionName(query), value);
}

export function resetBackend(): void {
  answers.clear();
  sent.mockReset();
  sent.mockResolvedValue(null);
}

/** What was sent to one function, oldest first. */
export const sentTo = <Reference extends AnyFunction>(
  reference: Reference
): unknown[] =>
  sent.mock.calls
    .filter(([name]) => name === getFunctionName(reference))
    .map(([, args]) => args);

const useCall = (reference: AnyFunction) => {
  const call = (args: FunctionArgs<AnyFunction>) =>
    sent(getFunctionName(reference), args);
  return Object.assign(call, { withOptimisticUpdate: () => call });
};

const isPage = (value: unknown): value is PaginationResult<unknown> =>
  typeof value === "object" && value !== null && "page" in value;

/** One page, all of it. */
const usePages = (query: FunctionReference<"query">) => {
  const value = answers.get(getFunctionName(query));
  return isPage(value)
    ? { loadMore: vi.fn(), results: value.page, status: "Exhausted" }
    : { loadMore: vi.fn(), results: [], status: "LoadingFirstPage" };
};

/** Stands in for `convex/react`: `vi.mock("convex/react", () => fakeConvex)`. */
export const fakeConvex = {
  useAction: useCall,
  useConvexAuth: () => ({ isAuthenticated: true, isLoading: false }),
  useMutation: useCall,
  usePaginatedQuery: usePages,
  useQuery: (query: FunctionReference<"query">, args?: unknown) =>
    args === "skip" ? undefined : answers.get(getFunctionName(query)),
};
