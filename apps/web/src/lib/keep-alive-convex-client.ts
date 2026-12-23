import type { Watch, WatchQueryOptions } from "convex/react";
import { ConvexReactClient } from "convex/react";
import type {
  ArgsAndOptions,
  FunctionReference,
  FunctionReference_future,
  FunctionReturnType,
} from "convex/server";

export const UNWATCHED_QUERY_KEEP_ALIVE_MS = 5 * 60 * 1000;

const hasFailed = ({ localQueryResult }: Watch<unknown>): boolean => {
  try {
    localQueryResult();
    return false;
  } catch {
    return true;
  }
};

const keepAlive = (watch: Watch<unknown>): void => {
  const release = watch.onUpdate(() => {
    if (hasFailed(watch)) {
      clearTimeout(timer);
      release();
    }
  });
  const timer = setTimeout(release, UNWATCHED_QUERY_KEEP_ALIVE_MS);
};

/**
 * Going back to a page shows it at once, because its queries stay live for a
 * while. A failed one is let go: only then does the server get asked again.
 */
export class KeepAliveConvexClient extends ConvexReactClient {
  override watchQuery<
    Query extends
      | FunctionReference<"query">
      | FunctionReference_future<"query">,
  >(
    query: Query,
    ...argsAndOptions: ArgsAndOptions<Query, WatchQueryOptions>
  ): Watch<FunctionReturnType<Query>> {
    const watch = super.watchQuery(query, ...argsAndOptions);
    return {
      ...watch,
      onUpdate: (callback) => {
        const unsubscribe = watch.onUpdate(callback);
        return () => {
          if (!hasFailed(watch)) {
            keepAlive(watch);
          }
          unsubscribe();
        };
      },
    };
  }
}
