import { act } from "@testing-library/react";
import { getFunctionName } from "convex/server";
import { useSyncExternalStore } from "react";

type Reference = Parameters<typeof getFunctionName>[0];
type Args = Record<string, unknown>;
type Answer = (args: Args) => unknown;

interface Sent {
  args: Args;
  name: string;
}

const queries = new Map<string, Answer>();
const mutations = new Map<string, Answer>();
const listeners = new Set<() => void>();
let sent: Sent[] = [];
let version = 0;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** What a query answers from now on, by its name: "feedback/queries:get". */
export const answerQuery = (name: string, answer: Answer): void => {
  act(() => {
    queries.set(name, answer);
    version += 1;
    for (const listener of listeners) {
      listener();
    }
  });
};

/** What a mutation gives back, or throws. */
export const answerMutation = (name: string, answer: Answer): void => {
  mutations.set(name, answer);
};

/** The arguments of every call to a mutation or an action, the first first. */
export const sentTo = (name: string): Args[] =>
  sent.filter((call) => call.name === name).map(({ args }) => args);

export const resetServer = (): void => {
  queries.clear();
  mutations.clear();
  sent = [];
};

const send = (reference: Reference) => {
  const call = async (args: Args = {}): Promise<unknown> => {
    const name = getFunctionName(reference);
    sent.push({ args, name });
    return await mutations.get(name)?.(args);
  };
  return Object.assign(call, { withOptimisticUpdate: () => call });
};

const useQuery = (reference: Reference, args: Args | "skip" = {}): unknown => {
  useSyncExternalStore(subscribe, () => version);
  return args === "skip"
    ? undefined
    : queries.get(getFunctionName(reference))?.(args);
};

/**
 * Stands in for "convex/react":
 * `vi.mock("convex/react", async () => (await import("…/server")).convexReact)`
 */
export const convexReact = {
  useAction: send,
  useMutation: send,
  useQuery,
};
