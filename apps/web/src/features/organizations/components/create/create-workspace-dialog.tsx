"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useAtom } from "jotai";
import { CreateWorkspaceForm } from "@/features/organizations/components/create/create-workspace-form";
import { createWorkspaceOpenAtom } from "@/store/dashboard-atoms";

/** Opened from the workspace menu, from search and from the list of workspaces. */
export function CreateWorkspaceDialog() {
  const [isOpen, setIsOpen] = useAtom(createWorkspaceOpenAtom);
  const close = () => setIsOpen(false);

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a workspace</DialogTitle>
          <DialogDescription>
            One for each product. It has its own requests, roadmap, changelog
            and team.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <CreateWorkspaceForm autoFocus onCancel={close} onCreated={close} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
