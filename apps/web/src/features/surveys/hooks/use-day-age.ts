import {
  formatRelativeAge,
  formatServerDate,
} from "@/components/list/relative-age-format";
import { useMinute } from "@/hooks/use-minute";

/** "2 days ago" in the reader's own time, a plain date while the server renders. */
export function useDayAge(at: number): string {
  const minute = useMinute();
  return minute === null
    ? formatServerDate(at)
    : formatRelativeAge(at, minute).long;
}
