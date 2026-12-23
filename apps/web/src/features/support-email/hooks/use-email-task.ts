import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** One saved change at a time, with its error next to the control that made it. */
export function useEmailTask(fallback: string) {
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  /** False when it failed, with the reason in `error`. */
  const run = async (task: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      await withPending(setIsBusy, task);
      return true;
    } catch (failure) {
      setError(convexErrorMessage(failure, fallback));
      return false;
    }
  };

  return { clearError: () => setError(null), error, isBusy, run };
}
