import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { useId, useState } from "react";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import { submitWith } from "@/lib/submit-with";

interface HoursFormProps {
  onSave: (hoursText: string) => Promise<unknown>;
  saved: string;
}

/** When somebody is there to answer, in the team's own words. */
export function HoursForm({ onSave, saved }: HoursFormProps) {
  const id = useId();
  const { clearError, error, isBusy, run } = useEmailTask(
    "Couldn’t save the hours. Try again."
  );
  // Null until somebody types, so the field follows what is saved.
  const [edit, setEdit] = useState<string | null>(null);
  const hours = (edit ?? saved).trim();
  const isUnchanged = hours === saved;

  const save = async () => {
    if (isUnchanged || isBusy) {
      return;
    }
    if (await run(() => onSave(hours))) {
      setEdit(null);
    }
  };

  return (
    <form
      className="flex max-w-md flex-col items-start gap-3"
      noValidate
      onSubmit={submitWith(save)}
    >
      <Field>
        <FieldLabel htmlFor={id}>When you answer</FieldLabel>
        <Input
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          aria-invalid={error ? true : undefined}
          id={id}
          onChange={(event) => {
            setEdit(event.currentTarget.value);
            clearError();
          }}
          placeholder="Weekdays, 9 to 6, Paris time"
          value={edit ?? saved}
        />
        {error ? (
          <FieldError id={`${id}-error`} match role="alert">
            {error}
          </FieldError>
        ) : (
          <FieldDescription id={`${id}-hint`}>
            Leave it empty to say nothing about hours.
          </FieldDescription>
        )}
      </Field>
      {isUnchanged ? null : (
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          size="sm"
          type="submit"
          variant="surface"
        >
          {isBusy ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
