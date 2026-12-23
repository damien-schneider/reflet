import { useAtomValue } from "jotai";
import { requestsHref } from "@/features/feedback/workspace/request-links";
import { listVisitAtom } from "@/store/requests";

/**
 * The way back to all requests, with the search and filters it was left with.
 * The tab remembers one list only, and that may be of another workspace.
 */
export const useListHref = (slug: string): string => {
  const { href } = useAtomValue(listVisitAtom);
  const list = requestsHref(slug);
  return href?.split("?")[0] === list ? href : list;
};
