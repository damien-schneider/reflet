"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { MAX_KEY_NAME_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useState } from "react";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import { DomainEditor } from "@/features/api-keys/components/domain-editor";
import type { NewKey } from "@/features/api-keys/hooks/use-keys";
import { parseDomain } from "@/features/api-keys/lib/key-domains";

interface NewKeyFormProps {
  onCreate: (newKey: NewKey) => Promise<void>;
  onDone: () => void;
}

function NewKeyForm({ onCreate, onDone }: NewKeyFormProps) {
  const [name, setName] = useState("");
  const [domains, setDomains] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  // A site still in the field limits the key too, without a press on "Add".
  const typed = draft.trim() ? parseDomain(draft) : null;
  const allowed =
    typed?.domain && !domains.includes(typed.domain)
      ? [...domains, typed.domain]
      : domains;
  return (
    <DialogForm
      failure="Couldn’t create the key. Try again."
      onDone={onDone}
      onSubmit={() =>
        onCreate({
          allowedDomains: allowed.length > 0 ? allowed : undefined,
          name: name.trim(),
        })
      }
      problems={{
        domains: typed?.error ?? null,
        name: name.trim()
          ? null
          : "Give the key a name, so you know later what it’s for.",
      }}
      submitLabel="Create key"
    >
      <FormField label="Name" name="name">
        <Input
          autoComplete="off"
          maxLength={MAX_KEY_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
          placeholder="Production website"
          value={name}
        />
      </FormField>
      <DomainEditor
        domains={domains}
        draft={draft}
        hint="With no site on the list, the public key answers everywhere."
        isOptional
        label="Allowed domains"
        onAdd={(domain) => setDomains([...domains, domain])}
        onDraftChange={setDraft}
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
    <FormDialog
      description="One for each place that talks to Reflet, so you can turn off one without breaking the others."
      onOpenChange={onOpenChange}
      open={open}
      title="New key"
    >
      <NewKeyForm onCreate={onCreate} onDone={() => onOpenChange(false)} />
    </FormDialog>
  );
}
