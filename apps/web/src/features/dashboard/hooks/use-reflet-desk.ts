import { api } from "@reflet/backend/convex/_generated/api";
import { env } from "@reflet/env/web";
import { useSideQuery } from "@/hooks/use-side-query";

/** The support desk of Reflet itself: this app is one of its customers. */
export const useRefletDesk = () => {
  const { data: desk } = useSideQuery(
    api.support.settings.findOpenDeskByPublicKey,
    {
      publicKey: env.NEXT_PUBLIC_REFLET_PUBLIC_KEY,
    }
  );
  const { data: unread } = useSideQuery(
    api.support.conversations.getUnreadCountForUser,
    desk ? { organizationId: desk._id } : "skip"
  );
  return { desk, unread: unread ?? 0 };
};
