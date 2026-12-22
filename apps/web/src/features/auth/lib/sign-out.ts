import { toast } from "@ctrl-ui/react/ui/toast";
import { capture, resetAnalytics } from "@/lib/analytics";
import { authClient } from "@/lib/auth-client";

/** Signs out, or says why not. The answer is whether the person is signed out. */
export async function signOut(): Promise<boolean> {
  capture("sign_out");
  const { error } = await authClient.signOut();
  if (error) {
    toast.error("Couldn’t sign you out. Check your connection and try again.");
    return false;
  }
  await resetAnalytics();
  return true;
}
