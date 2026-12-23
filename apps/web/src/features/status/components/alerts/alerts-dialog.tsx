"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogFooter,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_ALERT_CHANNELS_PER_ORG } from "@reflet/backend/convex/status/lib/alertChannels";
import { useMutation } from "convex/react";
import { FormDialog } from "@/components/ui/form/form-dialog";
import type { ChannelValues } from "@/features/status/components/alerts/channel-form";
import { ChannelForm } from "@/features/status/components/alerts/channel-form";
import { ChannelRow } from "@/features/status/components/alerts/channel-row";
import type { AlertChannel } from "@/features/status/lib/health/health-types";
import { useInlineEditor } from "@/hooks/use-inline-editor";

interface AlertsDialogProps {
  channels: readonly AlertChannel[];
  onOpenChange: (open: boolean) => void;
  open: boolean;
  organizationId: Id<"organizations">;
}

function AddChannel({
  defaultOpen,
  organizationId,
}: {
  defaultOpen: boolean;
  organizationId: Id<"organizations">;
}) {
  const addChannel = useMutation(api.status.alertChannels.addAlertChannel);
  const { backRef, close, isEditing, open } = useInlineEditor({
    startsOpen: defaultOpen,
  });
  const save = async ({ kind, label, url }: ChannelValues) => {
    await addChannel({
      kind,
      label: label || undefined,
      organizationId,
      url,
    });
    close();
  };
  return isEditing ? (
    <ChannelForm onCancel={close} onSave={save} />
  ) : (
    <Button
      className="self-start"
      onClick={open}
      ref={backRef}
      variant="surface"
    >
      <Plus aria-hidden="true" />
      Add channel
    </Button>
  );
}

export function AlertsDialog({
  channels,
  onOpenChange,
  open,
  organizationId,
}: AlertsDialogProps) {
  const isFull = channels.length >= MAX_ALERT_CHANNELS_PER_ORG;
  return (
    <FormDialog
      description="They hear about it when an incident starts and when it is resolved."
      onOpenChange={onOpenChange}
      open={open}
      title="Alert channels"
    >
      <ResponsiveDialogBody className="flex flex-col gap-4">
        {channels.length > 0 ? (
          <ul className="divide-line -my-3 flex flex-col divide-y">
            {channels.map((channel) => (
              <ChannelRow channel={channel} key={channel._id} />
            ))}
          </ul>
        ) : null}
        {isFull ? (
          <Text as="p" size="label" tone="muted">
            {MAX_ALERT_CHANNELS_PER_ORG} channels is the most a workspace can
            have. Remove one to add another.
          </Text>
        ) : (
          <AddChannel
            defaultOpen={channels.length === 0}
            organizationId={organizationId}
          />
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Done</ResponsiveDialogClose>
      </ResponsiveDialogFooter>
    </FormDialog>
  );
}
