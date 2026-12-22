import { useSyncExternalStore } from "react";
import { vi } from "vitest";

/**
 * Stands in for "next/navigation". Next follows `window.history`, which says
 * nothing when it changes, so here both of its methods announce themselves.
 */
const CHANGED = "address-changed";

for (const method of ["pushState", "replaceState"] as const) {
  const change = window.history[method].bind(window.history);
  window.history[method] = (...args) => {
    change(...args);
    window.dispatchEvent(new Event(CHANGED));
  };
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
};

export const usePathname = (): string =>
  useSyncExternalStore(subscribe, () => window.location.pathname);

export const useSearchParams = (): URLSearchParams =>
  new URLSearchParams(
    useSyncExternalStore(subscribe, () => window.location.search)
  );

const router = { push: vi.fn(), replace: vi.fn() };
export const useRouter = (): typeof router => router;
