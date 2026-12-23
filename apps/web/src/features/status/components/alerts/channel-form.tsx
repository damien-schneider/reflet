"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import { Input } from "@ctrl-ui/react/ui/input";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
import { FormField } from "@/components/ui/form/form-field";
import { useProblems } from "@/components/ui/form/use-problems";
import { ChannelMark } from "@/features/status/components/alerts/channel-mark";
import { CHANNEL_NAME } from "@/features/status/lib/health/audience-words";
import { kindFromUrl } from "@/features/status/lib/health/channel-words";
import type { AlertChannel } from "@/features/status/lib/health/health-types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { takeFocus } from "@/lib/take-focus";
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
  const { errors, isReady } = useProblems({
    url: channel || url.trim() ? null : "Paste the address of the webhook.",
  });

  const submit = () => {
    if (isPending || !isReady()) {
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
    error,
    errors,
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

/** What the address turned out to be, or what it can be. */
function AddressHint({
  channel,
  kind,
  url,
}: Pick<ChannelFormProps, "channel"> & Pick<ChannelValues, "kind" | "url">) {
  if (!channel && url.trim() === "") {
    return "Slack, Discord or an address of your own.";
  }
  return (
    <>
      <ChannelMark kind={kind} />
      {channel ? "Leave empty to keep the current one." : CHANNEL_NAME[kind]}
    </>
  );
}

/** One address; Reflet reads from it whether it is Slack, Discord or yours. */
export function ChannelForm(props: ChannelFormProps) {
  const { channel, onCancel } = props;
  const form = useChannelForm(props);
  return (
    <Form
      className="gap-4"
      errors={form.errors}
      onSubmit={submitWith(form.submit)}
    >
      <FormField
        hint={
          <span className="flex items-center gap-1.5">
            <AddressHint channel={channel} kind={form.kind} url={form.url} />
          </span>
        }
        label="Webhook address"
        name="url"
      >
        <Input
          autoCapitalize="off"
          autoComplete="off"
          inputMode="url"
          onChange={(event) => form.setUrl(event.target.value)}
          placeholder={
            channel ? channel.maskedUrl : "https://hooks.slack.com/services/…"
          }
          ref={takeFocus}
          spellCheck={false}
          type="text"
          value={form.url}
        />
      </FormField>
      <FormField isOptional label="Name" name="label">
        <Input
          autoComplete="off"
          onChange={(event) => form.setLabel(event.target.value)}
          placeholder={LABEL_EXAMPLE[form.kind]}
          value={form.label}
        />
      </FormField>
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="ghost">
          Cancel
        </Button>
        <Button
          disabled={form.isPending}
          focusableWhenDisabled
          tone="primary"
          type="submit"
          variant="solid"
        >
          {channel ? "Save" : "Add channel"}
        </Button>
      </div>
    </Form>
  );
}
