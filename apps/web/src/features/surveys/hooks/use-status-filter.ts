"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { readStatusFilter } from "@/features/surveys/lib/list/survey-groups";
import type { SurveyStatusFilter } from "@/store/surveys";

/** Which surveys to show lives in the address, so a link opens the same list. */
export function useStatusFilter(): [
  SurveyStatusFilter,
  (status: SurveyStatusFilter) => void,
] {
  const pathname = usePathname();
  const status = readStatusFilter(useSearchParams().get("status"));
  return [
    status,
    (next) =>
      window.history.replaceState(
        null,
        "",
        next === "all" ? pathname : `${pathname}?status=${next}`
      ),
  ];
}
