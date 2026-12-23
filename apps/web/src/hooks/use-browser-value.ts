import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => undefined;

/** What only the browser knows and never changes, with what stands in for it on the server. */
export const useBrowserValue = <Value extends boolean | string | null>(
  read: () => Value,
  onServer: Value
): Value => useSyncExternalStore(subscribeToNothing, read, () => onServer);

/** False on the server and in the first render, so both show the same page. */
export const useIsClient = (): boolean =>
  useBrowserValue<boolean>(() => true, false);
