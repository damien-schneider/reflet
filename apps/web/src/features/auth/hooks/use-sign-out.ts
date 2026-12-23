import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { capture, resetAnalytics } from "@/lib/analytics";
import { authClient } from "@/lib/auth-client";
import { readPushEndpoint } from "@/lib/push-subscription";
import { forgetPerson } from "@/store/tab-atom";

/** Signs out, or says why not. The answer is whether the person is signed out. */
export const useSignOut = () => {
  const forgetBrowser = useMutation(api.notifications.push_queries.unsubscribe);

  /** Whoever uses this browser next must not get this person’s messages. */
  const silenceBrowser = async () => {
    try {
      const endpoint = await readPushEndpoint();
      if (endpoint) {
        await forgetBrowser({ endpoint });
      }
    } catch (error) {
      // Nobody has to stay signed in for this.
      console.error("[Push] Forgetting this browser failed:", error);
    }
  };

  return async (): Promise<boolean> => {
    capture("sign_out");
    // Offline this never answers, and the sign-out below says so at once.
    const silenced = silenceBrowser();
    const { error } = await authClient.signOut();
    if (error) {
      toast.error(
        "Couldn’t sign you out. Check your connection and try again."
      );
      return false;
    }
    forgetPerson();
    await silenced;
    await resetAnalytics();
    return true;
  };
};
