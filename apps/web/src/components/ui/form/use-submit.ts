import { useState } from "react";
import type { FormProblems } from "@/components/ui/form/use-problems";
import { useProblems } from "@/components/ui/form/use-problems";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const NO_PROBLEMS: FormProblems = {};

export interface SubmitOptions {
  /** Shown when the server gives no reason, e.g. "Couldn’t create the key. Try again." */
  failure: string;
  /** Saved. Close the dialog. */
  onDone: () => void;
  onSubmit: () => Promise<unknown>;
  /** What is missing or wrong, by the name of its FormField. */
  problems?: FormProblems;
}

/** Sends a form once nothing is missing, and keeps what the server says about it. */
export function useSubmit({
  failure,
  onDone,
  onSubmit,
  problems = NO_PROBLEMS,
}: SubmitOptions) {
  const { errors, isReady } = useProblems(problems);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    setRefusal(null);
    if (isSaving || !isReady()) {
      return;
    }
    try {
      await withPending(setIsSaving, onSubmit);
      onDone();
    } catch (reason) {
      setRefusal(convexErrorMessage(reason, failure));
    }
  };

  return {
    /** For a Control UI Form. An old refusal goes away with the first change. */
    formProps: { errors, onChange: () => setRefusal(null) },
    isSaving,
    refusal,
    submit,
  };
}
