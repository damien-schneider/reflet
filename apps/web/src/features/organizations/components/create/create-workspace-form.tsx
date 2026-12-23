"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import { useSubmit } from "@/components/ui/form/use-submit";
import { WorkspaceNameField } from "@/features/organizations/components/create/workspace-name-field";
import {
  CREATE_FAILURE,
  useCreateWorkspace,
} from "@/features/organizations/hooks/use-create-workspace";
import { submitWith } from "@/lib/submit-with";

interface CreateWorkspaceFormProps {
  /** The page of the new workspace that opens, its setup if left out. */
  nextPage?: string;
  onCreated: () => void;
  takesFocus?: boolean;
}

/** On a page of its own, for somebody who has no workspace yet. */
export function CreateWorkspaceForm({
  nextPage,
  onCreated,
  takesFocus,
}: CreateWorkspaceFormProps) {
  const workspace = useCreateWorkspace({ nextPage });
  const { formProps, isSaving, refusal, submit } = useSubmit({
    failure: CREATE_FAILURE,
    onDone: onCreated,
    onSubmit: workspace.create,
    problems: workspace.problems,
  });
  const isBusy = isSaving || workspace.isOpening;

  return (
    <Form className="gap-6" {...formProps} onSubmit={submitWith(submit)}>
      <WorkspaceNameField takesFocus={takesFocus} workspace={workspace} />
      <FormRefusal>{refusal}</FormRefusal>
      <Button
        className="self-end"
        disabled={isBusy}
        focusableWhenDisabled
        type="submit"
        variant="solid"
      >
        {isBusy ? <Spinner aria-hidden="true" size="xs" /> : null}
        Create workspace
      </Button>
    </Form>
  );
}
