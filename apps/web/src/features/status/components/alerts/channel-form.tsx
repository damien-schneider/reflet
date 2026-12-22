"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { useId, useState } from "react";
import { Notice } from "@/components/state/notice";
import { ChannelMark } from "@/features/status/components/alerts/channel-mark";
import { CHANNEL_NAME } from "@/features/status/lib/health/audience-words";
import { kindFromUrl } from "@/features/status/lib/health/channel-words";
import type { AlertChannel } from "@/features/status/lib/health/health-types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

export interface ChannelValues {
  kind: AlertChannel["kind"];
  label: string;
  /** Empty while editing: keep the address that is saved. */
  url: string;
}

interface ChannelFormProps {
  /** Set when an existing channel is edited. */
  channel?: AlertChannel;
  onCancel: () => void;
  onSave: (values: ChannelValues) => Promise<unknown>;
}

function useChannelForm({ channel, onSave }: ChannelFormProps) {
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState(channel?.label ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const kind = channel?.kind ?? kindFromUrl(url.trim());
  const canSubmit = channel !== undefined || url.trim() !== "";

  const submit = () => {
    if (!canSubmit || isPending) {
      return;
    }
    withPending(setIsPending, async () => {
      try {
        await onSave({ kind, label: label.trim(), url: url.trim() });
      } catch (failure) {
        setError(
          convexErrorMessage(failure, "Couldn’t save the channel. Try again.")
        );
      }
    });
  };
  return {
    canSubmit,
    error,
    isPending,
    kind,
    label,
    setLabel,
    setUrl,
    submit,
    url,
  };
}

const LABEL_EXAMPLE: Record<AlertChannel["kind"], string> = {
  discord: "#ops-alerts",
  slack: "#ops-alerts",
  webhook: "On-call pager",
};

/** One address; Reflet reads from it whether it is Slack, Discord or yours. */
export function ChannelForm(props: ChannelFormProps) {
  const { channel, onCancel } = props;
  const form = useChannelForm(props);
  const urlId = useId();
  const labelId = useId();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <Field>
        <FieldLabel htmlFor={urlId}>Webhook address</FieldLabel>
        <Input
          autoCapitalize="off"
          autoComplete="off"
          autoFocus
          id={urlId}
          inputMode="url"
          onChange={(event) => form.setUrl(event.target.value)}
          placeholder={
            channel ? channel.maskedUrl : "https://hooks.slack.com/services/…"
          }
          spellCheck={false}
          type="text"
          value={form.url}
        />
        <FieldDescription className="flex items-center gap-1.5">
          {channel || form.url.trim() !== "" ? (
            <>
              <ChannelMark kind={form.kind} />
              {channel
                ? "Leave empty to keep the current one."
                : CHANNEL_NAME[form.kind]}
            </>
          ) : (
            "Slack, Discord or an address of your own."
          )}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={labelId}>Name</FieldLabel>
        <Input
          autoComplete="off"
          id={labelId}
          onChange={(event) => form.setLabel(event.target.value)}
          placeholder={LABEL_EXAMPLE[form.kind]}
          value={form.label}
        />
      </Field>
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="ghost">
          Cancel
        </Button>
        <Button
          disabled={!form.canSubmit || form.isPending}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {channel ? "Save" : "Add channel"}
        </Button>
      </div>
    </form>
  );
}
