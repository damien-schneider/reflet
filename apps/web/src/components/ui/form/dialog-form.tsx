"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import {
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogFooter,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import type { SubmitOptions } from "@/components/ui/form/use-submit";
import { useSubmit } from "@/components/ui/form/use-submit";
import { submitWith } from "@/lib/submit-with";

interface DialogFormProps extends SubmitOptions {
  /** Beside the buttons: what will happen, before somebody presses. */
  aside?: React.ReactNode;
  children: React.ReactNode;
  onCancel?: () => void;
  submitLabel: string;
}

/**
 * The body and the footer of a FormDialog. It stays open and says why when
 * something is missing, or when the server refuses.
 */
export function DialogForm({
  aside,
  children,
  onCancel,
  submitLabel,
  ...options
}: DialogFormProps) {
  const { formProps, isSaving, refusal, submit } = useSubmit(options);

  return (
    <Form className="contents" {...formProps} onSubmit={submitWith(submit)}>
      <ResponsiveDialogBody className="flex flex-col gap-5">
        {children}
        <FormRefusal>{refusal}</FormRefusal>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter className={aside ? "flex-wrap" : undefined}>
        {aside ? (
          <Text
            as="p"
            className="min-w-48 flex-1 sm:self-center"
            size="label"
            tone="muted"
          >
            {aside}
          </Text>
        ) : null}
        <ResponsiveDialogClose onClick={onCancel}>Cancel</ResponsiveDialogClose>
        <Button
          disabled={isSaving}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {isSaving ? <Spinner aria-hidden="true" size="xs" /> : null}
          {submitLabel}
        </Button>
      </ResponsiveDialogFooter>
    </Form>
  );
}
