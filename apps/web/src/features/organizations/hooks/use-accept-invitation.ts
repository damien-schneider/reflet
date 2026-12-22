import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useRememberOrganization } from "@/features/organizations/hooks/use-active-organization";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Joins a workspace, and makes it the one the dashboard opens. */
export const useAcceptInvitation = () => {
  const accept = useMutation(api.organizations.invitation_actions.accept);
  const remember = useRememberOrganization();
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const join = async (token: string): Promise<boolean> => {
    if (pendingToken !== null || !remember) {
      return false;
    }
    setPendingToken(token);
    setError(null);
    try {
      remember(await accept({ token }));
      setPendingToken(null);
      return true;
    } catch (failure) {
      setError(
        convexErrorMessage(
          failure,
          "Couldn’t accept the invitation. Try again."
        )
      );
      setPendingToken(null);
      return false;
    }
  };

  return {
    canJoin: Boolean(remember) && pendingToken === null,
    error,
    join,
    pendingToken,
  };
};
