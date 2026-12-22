"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { MAX_KEY_NAME_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useState } from "react";
import { DialogForm } from "@/components/ui/dialog-form";
import { DomainEditor } from "@/features/api-keys/components/domain-editor";
import type { NewKey } from "@/features/api-keys/hooks/use-keys";

interface NewKeyFormProps {
  onCreate: (newKey: NewKey) => Promise<void>;
  onDone: () => void;
}

function NewKeyForm({ onCreate, onDone }: NewKeyFormProps) {
  const [name, setName] = useState("");
  const [domains, setDomains] = useState<string[]>([]);
  return (
    <DialogForm
      failure="Couldn’t create the key. Try again."
      findProblem={() =>
        name.trim()
          ? null
          : "Give the key a name, so you know later what it’s for."
      }
      onDone={onDone}
      onSubmit={() =>
        onCreate({
          allowedDomains: domains.length > 0 ? domains : undefined,
          name: name.trim(),
        })
      }
      submitLabel="Create key"
    >
      <Field>
        <FieldLabel htmlFor="new-key-name">Name</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus
          id="new-key-name"
          maxLength={MAX_KEY_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
          placeholder="Production website"
          value={name}
        />
      </Field>
      <DomainEditor
        domains={domains}
        hint="Optional. With no site on the list, the public key answers everywhere."
        label="Allowed domains"
        onAdd={(domain) => setDomains([...domains, domain])}
        onRemove={(domain) =>
          setDomains(domains.filter((other) => other !== domain))
        }
      />
    </DialogForm>
  );
}

interface NewKeyDialogProps {
  onCreate: (newKey: NewKey) => Promise<void>;
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
}

export function NewKeyDialog({
  onCreate,
  onOpenChange,
  open,
}: NewKeyDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New key</DialogTitle>
          <DialogDescription>
            One for each place that talks to Reflet, so you can turn off one
            without breaking the others.
          </DialogDescription>
        </DialogHeader>
        <NewKeyForm onCreate={onCreate} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
