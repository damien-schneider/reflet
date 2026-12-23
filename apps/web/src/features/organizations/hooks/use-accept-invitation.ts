import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRememberOrganization } from "@/features/organizations/hooks/use-active-organization";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface AcceptedInvitation {
  organizationName: string;
  token: string;
}

/**
 * Joins a workspace, and makes it the one the dashboard opens. Somebody who
 * left meanwhile hears that they joined, and keeps the workspace they are in.
 */
export const useAcceptInvitation = () => {
  const router = useRouter();
  const leaveSignal = useLeaveSignal();
  const accept = useMutation(api.organizations.invitation_actions.accept);
  const remember = useRememberOrganization();
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** True once they joined and are still here, to be taken on. */
  const join = async (invitation: AcceptedInvitation): Promise<boolean> => {
    const { organizationName, token } = invitation;
    if (pendingToken !== null || !remember) {
      return false;
    }
    const signal = leaveSignal();
    setError(null);
    try {
      const organizationId = await withPending(
        (isPending) => setPendingToken(isPending ? token : null),
        () => accept({ token })
      );
      if (!signal.aborted) {
        remember(organizationId);
        return true;
      }
      const open = () => {
        remember(organizationId);
        router.push("/dashboard");
      };
      toast.success(`You joined ${organizationName}`, {
        actionProps: { children: "Open", onClick: open },
      });
    } catch (failure) {
      setError(
        convexErrorMessage(
          failure,
          "Couldn’t accept the invitation. Try again."
        )
      );
    }
    return false;
  };

  return {
    canJoin: Boolean(remember) && pendingToken === null,
    error,
    join,
    pendingToken,
  };
};
