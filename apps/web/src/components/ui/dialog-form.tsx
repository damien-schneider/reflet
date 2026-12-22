"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DialogBody,
  DialogClose,
  DialogFooter,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

interface DialogFormProps {
  children: React.ReactNode;
  /** Shown when the server gives no reason, e.g. "Couldn’t create the key. Try again." */
  failure: string;
  /** The first thing to fix before sending, or null. */
  findProblem?: () => string | null;
  /** Saved. Close the dialog. */
  onDone: () => void;
  onSubmit: () => Promise<unknown>;
  submitLabel: string;
}

/**
 * The body and the footer of a dialog that saves something. It keeps the
 * dialog open and says why when the server refuses.
 */
export function DialogForm({
  children,
  failure,
  findProblem,
  onDone,
  onSubmit,
  submitLabel,
}: DialogFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    const problem = findProblem?.() ?? null;
    setError(problem);
    if (problem || isSaving) {
      return;
    }
    try {
      await withPending(setIsSaving, onSubmit);
      onDone();
    } catch (reason) {
      setError(convexErrorMessage(reason, failure));
    }
  };

  return (
    <form
      className="contents"
      noValidate
      onChange={() => setError(null)}
      onSubmit={submitWith(submit)}
    >
      <DialogBody>
        <div className="flex flex-col gap-6">
          {children}
          {error ? (
            <Text
              as="p"
              className="text-pretty"
              role="alert"
              size="label"
              tone="danger"
            >
              {error}
            </Text>
          ) : null}
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button
          disabled={isSaving}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {isSaving ? <Spinner aria-hidden="true" size="xs" /> : null}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
