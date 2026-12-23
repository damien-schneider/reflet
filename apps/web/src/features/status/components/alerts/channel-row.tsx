"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { DotsThree, PencilSimple, Trash } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { Ref } from "react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { ChannelValues } from "@/features/status/components/alerts/channel-form";
import { ChannelForm } from "@/features/status/components/alerts/channel-form";
import { ChannelMark } from "@/features/status/components/alerts/channel-mark";
import { channelLabel } from "@/features/status/lib/health/audience-words";
import { deliveryWords } from "@/features/status/lib/health/channel-words";
import type { AlertChannel } from "@/features/status/lib/health/health-types";
import { useInlineEditor } from "@/hooks/use-inline-editor";
import { convexErrorMessage } from "@/lib/convex-error-message";

function useSendTest(channel: AlertChannel) {
  const sendTestAlert = useMutation(api.status.alertChannels.sendTestAlert);
  return async () => {
    try {
      await sendTestAlert({ channelId: channel._id });
      toast.success(`A test is on its way to ${channelLabel(channel)}`);
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t send the test. Try again.")
      );
    }
  };
}

/** Who it is and whether the last alert arrived. The reason comes with a failure. */
export function ChannelSummary({
  channel,
  showsAddress = false,
}: {
  channel: AlertChannel;
  showsAddress?: boolean;
}) {
  const delivery = deliveryWords(channel);
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <span className="mt-0.5">
        <ChannelMark kind={channel.kind} />
      </span>
      <div className="min-w-0 flex-1">
        <Text as="p" className="truncate" size="label" weight="medium">
          {channelLabel(channel)}
        </Text>
        {showsAddress ? (
          <Text as="p" className="truncate" mono size="caption" tone="muted">
            {channel.maskedUrl}
          </Text>
        ) : null}
        <Text
          as="p"
          className="[overflow-wrap:anywhere]"
          size="caption"
          tone={delivery.hasFailed ? "danger" : "muted"}
        >
          {delivery.text}
          {channel.lastDelivery?.error
            ? `. ${channel.lastDelivery.error}`
            : null}
        </Text>
      </div>
    </div>
  );
}

function ChannelMenu({
  channel,
  onEdit,
  triggerRef,
}: {
  channel: AlertChannel;
  onEdit: () => void;
  triggerRef?: Ref<HTMLButtonElement>;
}) {
  const removeChannel = useMutation(
    api.status.alertChannels.removeAlertChannel
  );
  const [isConfirming, setIsConfirming] = useState(false);
  const label = channelLabel(channel);
  const remove = async () => {
    try {
      await removeChannel({ channelId: channel._id });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t remove the channel. Try again.")
      );
    }
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${label}`}
          iconOnly
          ref={triggerRef}
          variant="ghost"
        >
          <DotsThree aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimple aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setIsConfirming(true)} tone="danger">
            <Trash aria-hidden="true" />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DestructiveConfirmDialog
        confirmLabel="Remove channel"
        description="Alerts stop going there. You’ll need its address again to add it back."
        onConfirm={remove}
        onOpenChange={setIsConfirming}
        open={isConfirming}
        title={`Remove ${label}?`}
      />
    </>
  );
}

export function ChannelRow({ channel }: { channel: AlertChannel }) {
  const updateChannel = useMutation(
    api.status.alertChannels.updateAlertChannel
  );
  const { backRef, close, isEditing, open } = useInlineEditor();
  const sendTest = useSendTest(channel);

  const save = async ({ label, url }: ChannelValues) => {
    await updateChannel({
      channelId: channel._id,
      label: label || null,
      url: url || undefined,
    });
    close();
  };

  if (isEditing) {
    return (
      <li className="py-4">
        <ChannelForm channel={channel} onCancel={close} onSave={save} />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-2 py-3">
      <ChannelSummary channel={channel} showsAddress />
      <Button
        aria-label={`Send a test to ${channelLabel(channel)}`}
        onClick={sendTest}
        variant="surface"
      >
        Send test
      </Button>
      <ChannelMenu channel={channel} onEdit={open} triggerRef={backRef} />
    </li>
  );
}
