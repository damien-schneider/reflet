import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { vi } from "vitest";

/** Stands in for "convex/react": what each query answers, by its name. */
export const answers = new Map<string, (args: unknown) => unknown>();

type Mutate = (args: unknown) => Promise<unknown>;

const mutations = new Map<string, ReturnType<typeof vi.fn<Mutate>>>();

/** The mutation of that name, to see what it was called with. */
export const mutationOf = (name: string) => {
  const known = mutations.get(name);
  if (known) {
    return known;
  }
  const mutate = vi.fn<Mutate>(() => Promise.resolve(null));
  mutations.set(name, mutate);
  return mutate;
};

export const forgetAll = () => {
  answers.clear();
  mutations.clear();
};

const ask = (reference: FunctionReference<"query">, args: unknown): unknown =>
  args === "skip" ? undefined : answers.get(getFunctionName(reference))?.(args);

export const useQuery = ask;

export const useMutation = (reference: FunctionReference<"mutation">) =>
  mutationOf(getFunctionName(reference));

export const useAction = () => vi.fn();

export const useConvex = () => ({ query: vi.fn() });

export const usePaginatedQuery = (
  reference: FunctionReference<"query">,
  args: unknown
) => ({
  loadMore: vi.fn(),
  results: ask(reference, args) ?? [],
  status: "Exhausted",
});
