"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Notice } from "@/components/state/notice";
import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import { OutsidePage } from "@/features/organizations/components/invitation/outside-page";

/** The middle of the page while something is looked up or on its way. */
export function ConsentProgress({ label }: { label: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5">
      <Spinner aria-hidden="true" size="md" />
      <Text aria-live="polite" as="p" role="status" tone="muted">
        {label}
      </Text>
    </main>
  );
}

interface ConsentSignInProps {
  description: string;
  /** Back to this page, with everything the app asked. */
  returnPath: string;
  title: string;
}

export function ConsentSignIn({
  description,
  returnPath,
  title,
}: ConsentSignInProps) {
  return (
    <OutsidePage description={description} title={title}>
      <UnifiedAuthForm headingLevel={2} redirectTo={returnPath} />
    </OutsidePage>
  );
}

interface ConsentActionsProps {
  allowLabel: string;
  busyLabel: string;
  error: string | null;
  isBusy: boolean;
  onAllow: () => void;
  onCancel: () => void;
}

/** Yes or no, and why yes did not work. */
export function ConsentActions({
  allowLabel,
  busyLabel,
  error,
  isBusy,
  onAllow,
  onCancel,
}: ConsentActionsProps) {
  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={onAllow}
          variant="solid"
        >
          {isBusy ? <Spinner aria-hidden="true" size="xs" /> : null}
          {isBusy ? busyLabel : allowLabel}
        </Button>
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={onCancel}
          variant="ghost"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
