import { vi } from "vitest";

export const router = { push: vi.fn(), replace: vi.fn() };

let search = "";

/** What stands after the "?" of the address. */
export const setSearch = (next: string): void => {
  search = next;
};

/** Stands in for `next/navigation`. */
export const fakeNavigation = {
  usePathname: () => "/dashboard/acme/project/general",
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(search),
};
