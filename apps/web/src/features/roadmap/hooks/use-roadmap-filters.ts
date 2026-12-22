"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { BoardFilters } from "@/features/roadmap/lib/board-filters";
import {
  ALL,
  isAudience,
  isFiltered,
} from "@/features/roadmap/lib/board-filters";

const PARAMS = {
  audience: "seen",
  milestone: "milestone",
  owner: "owner",
  search: "q",
} as const satisfies Record<keyof BoardFilters, string>;

/** The address is the only place the filters live, so a view can be shared. */
export function useRoadmapFilters() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const audience = searchParams.get(PARAMS.audience);

  const filters: BoardFilters = {
    audience: isAudience(audience) ? audience : "all",
    milestone: searchParams.get(PARAMS.milestone) ?? ALL,
    owner: searchParams.get(PARAMS.owner) ?? ALL,
    search: searchParams.get(PARAMS.search) ?? "",
  };

  /** Not through the router: typing must not wait for a navigation. */
  const navigate = (params: URLSearchParams) => {
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname
    );
  };

  const setFilter = (name: keyof BoardFilters, value: string) => {
    // The address bar is ahead of React while somebody types.
    const params = new URLSearchParams(window.location.search);
    if (value && value !== ALL) {
      params.set(PARAMS[name], value);
    } else {
      params.delete(PARAMS[name]);
    }
    navigate(params);
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    for (const name of Object.values(PARAMS)) {
      params.delete(name);
    }
    navigate(params);
  };

  return {
    clearFilters,
    filters,
    isFiltered: isFiltered(filters),
    setFilter,
  };
}
