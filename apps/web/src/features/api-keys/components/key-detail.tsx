"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowsClockwise, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { DomainEditor } from "@/features/api-keys/components/domain-editor";
import type { KeyActions } from "@/features/api-keys/hooks/use-keys";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import { dayLabel } from "@/lib/moment-label";

const MASKED_SECRET = "fb_sec_••••••••••••••••";

type Confirmation = "delete" | "regenerate";

const CONFIRMATIONS = {
  delete: {
    confirmLabel: "Delete key",
    description:
      "Every site and server that uses it is refused from now on. This can’t be undone. To stop it for a while, turn it off instead.",
    title: (name: string) => `Delete ${name}?`,
  },
  regenerate: {
    confirmLabel: "Regenerate",
    description:
      "The current secret key stops working at once. Your server can’t sign users or call the API until it has the new one.",
    title: (name: string) => `Regenerate the secret key of ${name}?`,
  },
} as const;

interface KeyDetailProps {
  actions: KeyActions;
  apiKey: WorkspaceKey;
}

function SecretColumn({
  apiKey,
  onAsk,
}: {
  apiKey: WorkspaceKey;
  onAsk: (confirmation: Confirmation) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Text size="label" weight="medium">
        Secret key
      </Text>
      <div className="flex items-center gap-2">
        <div className="bg-well flex min-h-8 min-w-0 flex-1 items-center rounded-md px-3">
          <Text className="truncate" mono size="label" tone="muted">
            {MASKED_SECRET}
          </Text>
        </div>
        <Button onClick={() => onAsk("regenerate")} variant="surface">
          <ArrowsClockwise aria-hidden="true" />
          Regenerate
        </Button>
      </div>
      <Text as="p" className="text-pretty" size="caption" tone="muted">
        Shown once, on {dayLabel(apiKey.secretCreatedAt)}. Your server signs
        users with it. Regenerating stops it at once, and signing fails until
        the server has the new one.
      </Text>
      {apiKey.canDelete ? (
        <div className="-ms-2 pt-1">
          <Button onClick={() => onAsk("delete")} variant="ghost">
            <Trash aria-hidden="true" />
            Delete key
          </Button>
        </div>
      ) : (
        <Text as="p" size="caption" tone="muted">
          Only the owner can delete a key. Turn it off to stop it.
        </Text>
      )}
    </div>
  );
}

/** What opens under a key: its secret on the left, its sites on the right. */
export function KeyDetail({ actions, apiKey }: KeyDetailProps) {
  const [confirmation, setConfirmation] = useState<Confirmation>("regenerate");
  const [isAsking, setIsAsking] = useState(false);
  const [draft, setDraft] = useState("");
  const copy = CONFIRMATIONS[confirmation];
  const domains = apiKey.allowedDomains ?? [];

  const handleConfirm = () =>
    confirmation === "delete"
      ? actions.remove(apiKey)
      : actions.regenerate(apiKey);

  return (
    <div className="grid gap-x-10 gap-y-6 px-4 pt-1 pb-5 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
      <SecretColumn
        apiKey={apiKey}
        onAsk={(asked) => {
          setConfirmation(asked);
          setIsAsking(true);
        }}
      />
      <DomainEditor
        domains={domains}
        draft={draft}
        hint="The widget answers on these sites and refuses browsers on any other. Leave it empty to allow every site."
        isRaised
        label="Allowed domains"
        onAdd={(domain) => actions.setDomains(apiKey, [...domains, domain])}
        onDraftChange={setDraft}
        onRemove={(domain) =>
          actions.setDomains(
            apiKey,
            domains.filter((other) => other !== domain)
          )
        }
      />
      <DestructiveConfirmDialog
        confirmLabel={copy.confirmLabel}
        description={copy.description}
        onConfirm={handleConfirm}
        onOpenChange={setIsAsking}
        open={isAsking}
        title={copy.title(apiKey.name)}
      />
    </div>
  );
}
