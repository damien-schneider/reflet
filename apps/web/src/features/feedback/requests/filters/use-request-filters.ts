"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import {
  NO_FILTERS,
  readFilters,
  writeFilters,
} from "@/features/feedback/requests/filters/request-filters";

interface UseRequestFilters {
  clear: () => void;
  filters: RequestFilters;
  /** The address of the list as it is now, for the way back to it. */
  listHref: string;
  update: (change: Partial<RequestFilters>) => void;
}

/** The address is the state: a reload, a link and "back" show the same list. */
export function useRequestFilters(): UseRequestFilters {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = readFilters(searchParams);

  const hrefFor = (params: URLSearchParams, next: RequestFilters): string => {
    const query = writeFilters(params, next).toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  /**
   * Starts from the address bar, which is ahead of React while somebody types.
   * Next follows the history without asking the server for the page again.
   */
  const update = (change: Partial<RequestFilters>) => {
    const params = new URLSearchParams(window.location.search);
    window.history.replaceState(
      null,
      "",
      hrefFor(params, { ...readFilters(params), ...change })
    );
  };

  return {
    clear: () => update({ ...NO_FILTERS, sort: filters.sort }),
    filters,
    listHref: hrefFor(new URLSearchParams(searchParams), filters),
    update,
  };
}
