"use client";

import { useAtom } from "jotai";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { WorkspaceNameField } from "@/features/organizations/components/create/workspace-name-field";
import {
  CREATE_FAILURE,
  useCreateWorkspace,
} from "@/features/organizations/hooks/use-create-workspace";
import { useDeparture } from "@/hooks/use-departure";
import { createWorkspaceOpenAtom } from "@/store/dashboard-atoms";

function NewWorkspaceForm({
  isOpen,
  onDone,
}: {
  isOpen: boolean;
  onDone: () => void;
}) {
  const workspace = useCreateWorkspace({ isOpen });
  return (
    <DialogForm
      failure={CREATE_FAILURE}
      onDone={onDone}
      onSubmit={workspace.create}
      problems={workspace.problems}
      submitLabel="Create workspace"
    >
      <WorkspaceNameField workspace={workspace} />
    </DialogForm>
  );
}

/** Opened from the workspace menu, from search and from the list of workspaces. */
export function CreateWorkspaceDialog() {
  const [isOpen, setIsOpen] = useAtom(createWorkspaceOpenAtom);
  useDeparture(isOpen, () => setIsOpen(false));
  return (
    <FormDialog
      description="One for each product. It has its own requests, roadmap, changelog and team."
      onOpenChange={setIsOpen}
      open={isOpen}
      title="Create a workspace"
    >
      <NewWorkspaceForm isOpen={isOpen} onDone={() => setIsOpen(false)} />
    </FormDialog>
  );
}
