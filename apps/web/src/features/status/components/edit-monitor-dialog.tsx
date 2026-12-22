"use client";

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@ctrl-ui/react/ui/autocomplete";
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
import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import type { FormEvent } from "react";
import { useState } from "react";
import { ResponseChecksFields } from "@/features/status/components/response-checks";
import type {
  ResponseChecks,
  ResponseChecksDraft,
} from "@/features/status/lib/response-checks";
import { responseChecksFromDraft } from "@/features/status/lib/response-checks";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

// Matches the server's limit on monitor and group names.
const MAX_NAME_CHARS = 100;

export interface EditableMonitor extends ResponseChecks {
  groupName?: string;
  name: string;
}

export interface MonitorEdits {
  bodyKeyword: string | null;
  expectedStatusCodes: number[] | null;
  groupName: string | null;
  name: string;
}

interface EditMonitorDialogProps {
  groupNames: string[];
  monitor: EditableMonitor;
  onOpenChange: (open: boolean) => void;
  onSave: (edits: MonitorEdits) => Promise<unknown>;
  open: boolean;
}

export function EditMonitorDialog({
  groupNames,
  monitor,
  onOpenChange,
  onSave,
  open,
}: EditMonitorDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>Edit {monitor.name}</DialogTitle>
          <DialogDescription>
            The name and group are shown on your public status page.
          </DialogDescription>
        </DialogHeader>
        <EditMonitorForm
          groupNames={groupNames}
          monitor={monitor}
          onSave={async (edits) => {
            await onSave(edits);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

interface MonitorDraft {
  checks: ResponseChecksDraft;
  groupName: string;
  name: string;
}

/** The form edits a snapshot taken when the dialog opens, so live updates never overwrite typing. */
const draftFromMonitor = (monitor: EditableMonitor): MonitorDraft => ({
  checks: {
    keyword: monitor.bodyKeyword ?? "",
    statusCodes: monitor.expectedStatusCodes?.join(", ") ?? "",
  },
  groupName: monitor.groupName ?? "",
  name: monitor.name,
});

function EditMonitorForm({
  groupNames,
  monitor,
  onSave,
}: Pick<EditMonitorDialogProps, "groupNames" | "monitor" | "onSave">) {
  const [draft, setDraft] = useState(() => draftFromMonitor(monitor));
  const [isSaving, setIsSaving] = useState(false);
  const { checks, groupName, name } = draft;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }
    const { bodyKeyword, expectedStatusCodes } =
      responseChecksFromDraft(checks);
    await withPending(setIsSaving, async () => {
      try {
        await onSave({
          bodyKeyword: bodyKeyword ?? null,
          expectedStatusCodes: expectedStatusCodes ?? null,
          groupName: groupName.trim() || null,
          name: name.trim(),
        });
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t save the monitor. Try again.")
        );
      }
    });
  };

  return (
    <form className="contents" onSubmit={handleSubmit}>
      <DialogBody className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input
              autoComplete="off"
              maxLength={MAX_NAME_CHARS}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
              required
              value={name}
            />
          </Field>
          <Field>
            <FieldLabel>Group</FieldLabel>
            <Autocomplete
              items={groupNames}
              onValueChange={(value) =>
                setDraft({ ...draft, groupName: value })
              }
              value={groupName}
            >
              <AutocompleteInput
                autoComplete="off"
                maxLength={MAX_NAME_CHARS}
                placeholder="No group"
              />
              <AutocompleteContent>
                <AutocompleteList>
                  {(group: string) => (
                    <AutocompleteItem key={group} value={group}>
                      {group}
                    </AutocompleteItem>
                  )}
                </AutocompleteList>
              </AutocompleteContent>
            </Autocomplete>
            <FieldDescription>Pick a group or type a new one.</FieldDescription>
          </Field>
        </div>
        <ResponseChecksFields
          draft={checks}
          onDraftChange={(next) => setDraft({ ...draft, checks: next })}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button
          disabled={isSaving}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
