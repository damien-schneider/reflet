import { act } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";
import { announceDeparture } from "@/lib/departure";

/**
 * The address bar of a unit test, in the place of "next/navigation":
 *
 *   vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
 *   beforeEach(() => visit("/dashboard/acme"));
 *
 * The router and `window.history` move the same address, so check where the
 * person ended up with `currentAddress`.
 */

type Params = Record<string, string>;

const readAddress = (params: Params) => ({
  params,
  pathname: window.location.pathname,
  search: new URLSearchParams(window.location.search),
});

const listeners = new Set<() => void>();
let place = readAddress({});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const arrive = (params: Params): void => {
  place = readAddress(params);
  for (const listener of listeners) {
    listener();
  }
};

const announced =
  (move: History["pushState"]): History["pushState"] =>
  (...entry) => {
    move.apply(window.history, entry);
    arrive(place.params);
  };

/** Next follows the history of the browser, which says nothing by itself. */
window.history.pushState = announced(window.history.pushState);
window.history.replaceState = announced(window.history.replaceState);
window.addEventListener("popstate", () => {
  announceDeparture(window.location.href);
  arrive(place.params);
});

/** What `useRouter` gives. For a test that cares how the page went somewhere. */
export const router = {
  back: vi.fn(() => window.history.back()),
  prefetch: vi.fn(),
  push: vi.fn((href: string) => {
    announceDeparture(href);
    window.history.pushState(null, "", href);
  }),
  refresh: vi.fn(),
  replace: vi.fn((href: string) => {
    announceDeparture(href);
    window.history.replaceState(null, "", href);
  }),
};

/** Stops the render like the real one, so expect `render` to throw. */
export const redirect = vi.fn((href: string): never => {
  throw new Error(`Redirected to ${href}`);
});

export const RedirectType = { push: "push", replace: "replace" } as const;

/**
 * Opens an address, before or during a test. The router and `redirect` forget
 * earlier calls. `params` are the dynamic parts of the route, for `useParams`.
 */
export const visit = (href: string, params: Params = {}): void => {
  act(() => {
    announceDeparture(href);
    window.history.replaceState(null, "", href);
    arrive(params);
  });
  for (const spy of [redirect, ...Object.values(router)]) {
    spy.mockClear();
  }
};

/** Path and search, the way a person would read them. */
export const currentAddress = (): string =>
  `${window.location.pathname}${window.location.search}`;

const usePlace = () => useSyncExternalStore(subscribe, () => place);

export const useParams = (): Params => usePlace().params;
export const usePathname = (): string => usePlace().pathname;
export const useRouter = (): typeof router => router;
export const useSearchParams = (): URLSearchParams => usePlace().search;
