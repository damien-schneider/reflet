"use client";

import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useId, useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Turns the emails about one conversation on or off. */
export function ThreadEmailToggle({ token }: { token: string }) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const notifications = useQuery(
    api.support.email.contacts.getThreadNotifications,
    { token }
  );
  const setNotifications = useMutation(
    api.support.email.contacts.setThreadNotifications
  );
  const [isSaving, setIsSaving] = useState(false);

  if (!notifications) {
    return null;
  }

  const change = async (enabled: boolean) => {
    setIsSaving(true);
    try {
      await setNotifications({ enabled, token });
    } catch (error) {
      toast.error(
        convexErrorMessage(
          error,
          "Couldn't change the email notifications. Try again."
        )
      );
    }
    setIsSaving(false);
  };

  return (
    <div className="flex items-center justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Label htmlFor={id}>Email notifications</Label>
        <Text
          as="p"
          className="break-words"
          id={descriptionId}
          size="label"
          tone="muted"
        >
          {notifications.enabled
            ? `We email ${notifications.email} when the team replies.`
            : `Replies aren't emailed to ${notifications.email}.`}
        </Text>
      </div>
      <Switch
        aria-describedby={descriptionId}
        checked={notifications.enabled}
        disabled={isSaving}
        id={id}
        onCheckedChange={change}
      />
    </div>
  );
}
