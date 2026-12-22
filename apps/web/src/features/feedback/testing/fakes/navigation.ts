import { act } from "@testing-library/react";
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const go = (href: string): void => {
  History.prototype.replaceState.call(window.history, null, "", href);
  for (const listener of listeners) {
    listener();
  }
};

/** Next follows the history of the browser, so the fake does too. */
window.history.replaceState = (_state, _title, href) => {
  if (href) {
    go(href.toString());
  }
};

/** Opens an address before or during a test. */
export const visit = (href: string): void => act(() => go(href));

export const currentAddress = (): string =>
  `${window.location.pathname}${window.location.search}`;

const useSearch = (): string =>
  useSyncExternalStore(subscribe, () => window.location.search);

const router = {
  back: () => window.history.back(),
  prefetch: () => undefined,
  push: go,
  refresh: () => undefined,
  replace: go,
};

/**
 * Stands in for "next/navigation":
 * `vi.mock("next/navigation", async () => (await import("…/navigation")).nextNavigation)`
 */
export const nextNavigation = {
  usePathname: (): string =>
    useSyncExternalStore(subscribe, () => window.location.pathname),
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(useSearch()),
};
