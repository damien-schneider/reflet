import { act } from "@testing-library/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
  PaginationResult,
} from "convex/server";
import { getFunctionName } from "convex/server";
import { useSyncExternalStore } from "react";

/**
 * The Convex backend of a unit test, in the place of "convex/react":
 *
 *   vi.mock("convex/react", () => import("@/testing/fake-convex"));
 *   beforeEach(resetConvex);
 *
 * Say what each function answers with `answer`, `answerPart` or `refuse`, and
 * read what the page sent with `sentTo`. A query without an answer is still
 * loading. A mutation or an action without one gives back null.
 */

type AnyFunction = FunctionReference<"action" | "mutation" | "query">;
type Args = Record<string, unknown>;
type Work = (args: Args) => unknown;

interface Call<Reference extends AnyFunction> {
  args: FunctionArgs<Reference>;
  name: string;
}

interface Auth {
  isAuthenticated: boolean;
  isLoading: boolean;
}

/** What a function gives back, or how it gets there from its arguments. */
type Answer<Reference extends AnyFunction, Value> =
  Value | ((args: FunctionArgs<Reference>) => Promise<Value> | Value);

/** Some fields of a value, however deep. An id may be any text. */
type Part<Value> = Value extends string
  ? Value extends { __tableName: string }
    ? string
    : Value
  : Value extends readonly (infer Item)[]
    ? readonly Part<Item>[]
    : Value extends object
      ? { [Field in keyof Value]?: Part<Value[Field]> }
      : Value;

const SIGNED_IN: Auth = { isAuthenticated: true, isLoading: false };

const answers = new Map<string, unknown>();
/** Convex hands out the same object until something changes, so this does too. */
const results = new Map<string, unknown>();
const senders = new Map<string, ReturnType<typeof createSender>>();
const listeners = new Set<() => void>();
let auth = SIGNED_IN;
let calls: Call<AnyFunction>[] = [];
let version = 0;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Everything on screen reads again, as it does when the server changes. */
const change = (apply: () => void): void =>
  act(() => {
    apply();
    results.clear();
    version += 1;
    for (const listener of listeners) {
      listener();
    }
  });

/**
 * What a function gives back from now on, checked against its return type.
 * Pages on screen follow at once. `undefined` puts a query back to loading.
 */
export const answer = <Reference extends AnyFunction>(
  reference: Reference,
  value: Answer<Reference, FunctionReturnType<Reference> | undefined>
): void => change(() => answers.set(getFunctionName(reference), value));

/** `answer` with only the fields the test needs. */
export const answerPart = <Reference extends AnyFunction>(
  reference: Reference,
  value: Answer<Reference, Part<FunctionReturnType<Reference>> | undefined>
): void => change(() => answers.set(getFunctionName(reference), value));

/** The next answer of a slow server: it comes when the test calls the result. */
export const answerLater = <Reference extends AnyFunction>(
  reference: Reference
): ((value: FunctionReturnType<Reference>) => Promise<void>) => {
  let resolve: (value: FunctionReturnType<Reference>) => void = () => undefined;
  const pending = new Promise<FunctionReturnType<Reference>>((settle) => {
    resolve = settle;
  });
  answer(reference, () => pending);
  return (value) =>
    act(async () => {
      resolve(value);
      await pending;
    });
};

/** Makes every call to a function fail, by default as if the network is gone. */
export const refuse = (
  reference: AnyFunction,
  reason: Error = new Error("offline")
): void =>
  answer(reference, () => {
    throw reason;
  });

/** Who `useConvexAuth` sees. Somebody signed in, unless a test says otherwise. */
export const setAuth = (next: Auth): void =>
  change(() => {
    auth = next;
  });

const isCallTo = <Reference extends AnyFunction>(
  call: Call<AnyFunction>,
  reference: Reference
): call is Call<Reference> => call.name === getFunctionName(reference);

/** The arguments of every call to one mutation or action, oldest first. */
export const sentTo = <Reference extends AnyFunction>(
  reference: Reference
): FunctionArgs<Reference>[] =>
  calls.filter((call) => isCallTo(call, reference)).map((call) => call.args);

/** Every call to any mutation or action, oldest first: its name and arguments. */
export const allSent = (): [name: string, args: unknown][] =>
  calls.map(({ args, name }) => [name, args]);

/** Forgets every answer and call, and signs in again. For `beforeEach`. */
export const resetConvex = (): void =>
  change(() => {
    answers.clear();
    calls = [];
    auth = SIGNED_IN;
  });

const isWork = (value: unknown): value is Work => typeof value === "function";

const work = (name: string, args: Args): unknown => {
  const value = answers.get(name);
  return isWork(value) ? value(args) : value;
};

const read = (query: AnyFunction, args: Args): unknown => {
  const name = getFunctionName(query);
  const question = JSON.stringify([name, args]);
  if (!results.has(question)) {
    results.set(question, work(name, args));
  }
  return results.get(question);
};

const createSender = (name: string) => {
  const send = async (args: Args = {}): Promise<unknown> => {
    calls.push({ args, name });
    return (await work(name, args)) ?? null;
  };
  return Object.assign(send, { withOptimisticUpdate: () => send });
};

const useSender = (reference: AnyFunction) => {
  const name = getFunctionName(reference);
  const sender = senders.get(name) ?? createSender(name);
  senders.set(name, sender);
  return sender;
};

const isPage = (value: unknown): value is PaginationResult<unknown> =>
  typeof value === "object" && value !== null && "page" in value;

const client = {
  query: async (query: AnyFunction, args: Args = {}): Promise<unknown> =>
    await work(getFunctionName(query), args),
};

export const useAction = useSender;
export const useMutation = useSender;
export const useConvex = () => client;

export const useConvexAuth = (): Auth =>
  useSyncExternalStore(subscribe, () => auth);

export const useQuery = (
  query: AnyFunction,
  args: Args | "skip" = {}
): unknown => {
  useSyncExternalStore(subscribe, () => version);
  return args === "skip" ? undefined : read(query, args);
};

/** `useQuery` that hands back a failure instead of throwing it. */
export const useQuery_experimental = ({
  args,
  query,
}: {
  args: Args | "skip";
  query: AnyFunction;
}) => {
  useSyncExternalStore(subscribe, () => version);
  if (args === "skip") {
    return { status: "pending" };
  }
  try {
    const data = read(query, args);
    return data === undefined
      ? { status: "pending" }
      : { data, status: "success" };
  } catch (error) {
    return { error, status: "error" };
  }
};

/** The first page only: `loadMore` does nothing. */
export const usePaginatedQuery = (
  query: AnyFunction,
  args: Args | "skip",
  { initialNumItems }: { initialNumItems: number }
) => {
  const paginationOpts = { cursor: null, numItems: initialNumItems };
  const answered = useQuery(
    query,
    args === "skip" ? args : { ...args, paginationOpts }
  );
  const loadMore = () => undefined;
  if (!isPage(answered)) {
    return {
      isLoading: true,
      loadMore,
      results: [],
      status: "LoadingFirstPage",
    };
  }
  return {
    isLoading: false,
    loadMore,
    results: answered.page,
    status: answered.isDone ? "Exhausted" : "CanLoadMore",
  };
};
