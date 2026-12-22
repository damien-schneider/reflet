"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import type { FormEvent } from "react";
import { useId } from "react";
import { WorkspaceAddress } from "@/features/organizations/components/create/workspace-address";
import { useCreateWorkspace } from "@/features/organizations/hooks/use-create-workspace";

interface CreateWorkspaceFormProps {
  /** Puts the caret in the field, for a form that was asked for. */
  autoFocus?: boolean;
  /** The page of the new workspace that opens, its setup if left out. */
  nextPage?: string;
  onCancel?: () => void;
  onCreated: () => void;
}

export function CreateWorkspaceForm({
  autoFocus,
  nextPage,
  onCancel,
  onCreated,
}: CreateWorkspaceFormProps) {
  const inputId = useId();
  const { address, canSubmit, changeName, error, isCreating, name, submit } =
    useCreateWorkspace({ nextPage, onCreated });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
      <Field invalid={Boolean(error)}>
        <FieldLabel htmlFor={inputId}>Name of your product or team</FieldLabel>
        <Input
          autoComplete="organization"
          autoFocus={autoFocus}
          disabled={isCreating}
          id={inputId}
          maxLength={100}
          onChange={(event) => changeName(event.target.value)}
          placeholder="Acme"
          size="lg"
          value={name}
        />
        {error ? (
          <FieldError match>{error}</FieldError>
        ) : (
          <WorkspaceAddress address={address} />
        )}
      </Field>
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button onClick={onCancel} variant="ghost">
            Cancel
          </Button>
        ) : null}
        <Button
          disabled={!canSubmit}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {isCreating ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Create workspace
        </Button>
      </div>
    </form>
  );
}
