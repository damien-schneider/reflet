import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useConvexAuth, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useGuestSession } from "@/features/support/hooks/use-guest-session";

export type CustomerConversation = FunctionReturnType<
  typeof api.support.conversations.listForUser
>[number];

const NONE: CustomerConversation[] = [];

interface CustomerConversations {
  /** `undefined` until we know who is asking and what they wrote. */
  conversations: CustomerConversation[] | undefined;
  /** Opens what was written in this browser without an account. */
  credential: SupportCredential | undefined;
}

/**
 * Everything one person wrote to a team: with their account, and before it in
 * this browser. Signing in must not make an open question disappear.
 */
export function useCustomerConversations(team: {
  _id: Id<"organizations">;
  slug: string;
}): CustomerConversations {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { guestEmail, guestId } = useGuestSession(team.slug);
  // An id without an address was made for a file: nothing is sent with it yet.
  const hasWritten = guestId !== null && guestEmail !== null;
  const organizationId = team._id;
  const own = useQuery(
    api.support.conversations.listForUser,
    isAuthenticated ? { organizationId } : "skip"
  );
  const asGuest = useQuery(
    api.support.conversations.listForGuest,
    hasWritten ? { guestId, organizationId } : "skip"
  );
  const isWaiting =
    isLoading ||
    (isAuthenticated && own === undefined) ||
    (hasWritten && asGuest === undefined);
  return {
    conversations: isWaiting
      ? undefined
      : [...(own ?? NONE), ...(asGuest ?? NONE)].sort(
          (a, b) => b.lastMessageAt - a.lastMessageAt
        ),
    credential: guestId ? { guestId, kind: "guest" } : undefined,
  };
}
