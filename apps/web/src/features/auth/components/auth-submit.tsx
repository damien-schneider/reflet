import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import type { ReactNode } from "react";
import { Notice } from "@/components/state/notice";

interface AuthSubmitProps {
  children: ReactNode;
  /** Why the last try failed, and what to do about it. */
  error?: string | null;
  isDisabled?: boolean;
  isSubmitting: boolean;
  testId?: string;
}

/** The one graphite button of a card, with the answer above it. */
export function AuthSubmit({
  children,
  error,
  isDisabled = false,
  isSubmitting,
  testId = "submit-button",
}: AuthSubmitProps) {
  return (
    <div className="flex flex-col">
      <div className="not-empty:mb-3" data-testid="auth-api-error" role="alert">
        {error ? <Notice tone="error">{error}</Notice> : null}
      </div>
      <Button
        className="w-full"
        data-testid={testId}
        disabled={isDisabled || isSubmitting}
        focusableWhenDisabled={isSubmitting}
        size="lg"
        type="submit"
        variant="solid"
      >
        {isSubmitting ? (
          <Spinner aria-hidden="true" data-icon="inline-start" size="xs" />
        ) : null}
        {children}
      </Button>
    </div>
  );
}
