import { toast } from "@ctrl-ui/react/ui/toast";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Runs it and says what went wrong. Resolves to whether it worked. */
export const orToast = async (
  action: () => Promise<unknown>,
  fallback: string
): Promise<boolean> => {
  try {
    await action();
    return true;
  } catch (error) {
    toast.error(convexErrorMessage(error, fallback));
    return false;
  }
};
