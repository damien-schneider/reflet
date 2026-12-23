"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { PlusIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { EditableTag } from "@/features/tags/tag-draft";
import { TagFields } from "@/features/tags/tag-form";
import { TagList } from "@/features/tags/tag-list";
import { useTagForm } from "@/features/tags/use-tag-form";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";

interface TagWorkspace {
  id: Id<"organizations">;
  isAdmin: boolean;
}

interface TagEditorProps {
  onDone: () => void;
  tag: EditableTag | null;
  tags: readonly EditableTag[];
  workspace: TagWorkspace;
}

function DeleteTag({ onDone, tag }: { onDone: () => void; tag: EditableTag }) {
  const remove = useMutation(api.organizations.tag_manager_actions.remove);
  const [isAsking, setIsAsking] = useState(false);
  const deleteTag = async () => {
    try {
      await remove({ id: tag._id });
      toast.success(`“${tag.name}” is deleted`);
      onDone();
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t delete the tag. Try again.")
      );
    }
  };
  return (
    <>
      <Button
        className="me-auto"
        onClick={() => setIsAsking(true)}
        tone="danger"
        variant="ghost"
      >
        Delete tag
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Delete tag"
        description="It comes off every request that carries it. This can’t be undone."
        onConfirm={deleteTag}
        onOpenChange={setIsAsking}
        open={isAsking}
        title={`Delete ${tag.name}?`}
      />
    </>
  );
}

function TagEditor({ onDone, tag, tags, workspace }: TagEditorProps) {
  const form = useTagForm({ tag, tags, workspaceId: workspace.id }, onDone);
  return (
    <form className="contents" noValidate onSubmit={submitWith(form.save)}>
      <DialogHeader>
        <DialogTitle>{tag ? tag.name : "New tag"}</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <TagFields form={form} />
      </DialogBody>
      <DialogFooter>
        {tag ? <DeleteTag onDone={onDone} tag={tag} /> : null}
        <Button onClick={onDone} variant="surface">
          Back
        </Button>
        <Button
          disabled={form.isSaving}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {form.isSaving ? <Spinner size="xs" /> : null}
          {tag ? "Save tag" : "Add tag"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function TagOverview({
  onEdit,
  tags,
  workspace,
}: {
  onEdit: (tag: EditableTag | null) => void;
  tags: readonly EditableTag[] | undefined;
  workspace: TagWorkspace;
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Tags</DialogTitle>
        <DialogDescription>
          {workspace.isAdmin
            ? "What your requests are about."
            : "What your requests are about. Admins can change them."}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        {tags ? (
          <TagList
            onEdit={workspace.isAdmin ? onEdit : undefined}
            tags={tags}
          />
        ) : (
          <ListSkeleton label="Loading tags" rows={3} shape="table" />
        )}
      </DialogBody>
      <DialogFooter>
        {workspace.isAdmin ? (
          <Button
            className="me-auto"
            onClick={() => onEdit(null)}
            variant="surface"
          >
            <PlusIcon aria-hidden="true" />
            New tag
          </Button>
        ) : null}
        <DialogClose>Done</DialogClose>
      </DialogFooter>
    </>
  );
}

interface TagsDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  workspace: TagWorkspace;
}

export function TagsDialog({ onOpenChange, open, workspace }: TagsDialogProps) {
  const tags = useQuery(
    api.feedback.tags.list,
    open ? { organizationId: workspace.id } : "skip"
  );
  /** Undefined shows all of them, null a new one. */
  const [editing, setEditing] = useState<EditableTag | null | undefined>();
  const showAll = () => setEditing(undefined);
  /** As a teammate leaves it, while it is open here. */
  const live = tags?.find(({ _id }) => _id === editing?._id) ?? editing;
  return (
    <Dialog
      onOpenChange={(isOpen) => {
        showAll();
        onOpenChange(isOpen);
      }}
      open={open}
    >
      <DialogContent>
        {live === undefined ? (
          <TagOverview onEdit={setEditing} tags={tags} workspace={workspace} />
        ) : (
          <TagEditor
            onDone={showAll}
            tag={live}
            tags={tags ?? []}
            workspace={workspace}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
