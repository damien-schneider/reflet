import { api } from "@reflet/backend/convex/_generated/api";
import { useSideQuery } from "@/hooks/use-side-query";

/** How many notifications are new. None while it is not known. */
export const useUnreadCount = (): number =>
  useSideQuery(api.notifications.queries.getUnreadCount, {}).data ?? 0;
