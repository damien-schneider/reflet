"use client";

import { FieldGroup } from "@ctrl-ui/react/ui/field";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useId, useState } from "react";
import type { PushDevice } from "@/features/account/push-devices-section";
import { PushDevicesSection } from "@/features/account/push-devices-section";
import {
  SettingsRow,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { withPending } from "@/lib/with-pending";

type NotificationTypeKey =
  | "notifyOnStatusChange"
  | "notifyOnNewComment"
  | "notifyOnVoteMilestone"
  | "notifyOnNewSupportMessage"
  | "notifyOnInboxMessage"
  | "notifyOnNewFeedback"
  | "notifyOnInvitation"
  | "notifyOnIncident";
type EmailTypeKey =
  | "emailOnFeedbackShipped"
  | "emailOnInboxMessage"
  | "emailOnNewFeedback"
  | "emailOnWeeklyDigest";
type PreferenceKey = NotificationTypeKey | EmailTypeKey;

const NOTIFICATION_TYPES: {
  key: NotificationTypeKey;
  label: string;
  description: string;
}[] = [
  {
    description: "When the status of your feedback changes",
    key: "notifyOnStatusChange",
    label: "Status changes",
  },
  {
    description: "When someone comments on your feedback",
    key: "notifyOnNewComment",
    label: "New comments",
  },
  {
    description: "When your feedback reaches a vote milestone",
    key: "notifyOnVoteMilestone",
    label: "Vote milestones",
  },
  {
    description: "When you receive a reply from support",
    key: "notifyOnNewSupportMessage",
    label: "Support messages",
  },
  {
    description: "When a customer writes to your organization’s support inbox",
    key: "notifyOnInboxMessage",
    label: "New messages in your inbox",
  },
  {
    description:
      "When someone submits feedback to an organization you administer",
    key: "notifyOnNewFeedback",
    label: "New feedback",
  },
  {
    description: "When you’re invited to join an organization",
    key: "notifyOnInvitation",
    label: "Invitations",
  },
  {
    description: "When a status page incident starts or resolves",
    key: "notifyOnIncident",
    label: "Incidents",
  },
];

const EMAIL_TYPES: {
  key: EmailTypeKey;
  label: string;
  description: string;
}[] = [
  {
    description:
      "When a customer writes to your organization’s support inbox. One email until you open the conversation, not one per message.",
    key: "emailOnInboxMessage",
    label: "Email me when a customer writes",
  },
  {
    description:
      "When someone submits feedback to an organization you administer, including feedback awaiting your approval. Feedback flagged as spam is skipped.",
    key: "emailOnNewFeedback",
    label: "Email me about new feedback",
  },
  {
    description:
      "A weekly summary of feedback, votes and status changes in your organizations",
    key: "emailOnWeeklyDigest",
    label: "Weekly digest",
  },
  {
    description: "When feedback you voted on or submitted ships",
    key: "emailOnFeedbackShipped",
    label: "Feedback shipped",
  },
];

interface SwitchRowProps {
  checked: boolean;
  description: string;
  disabled: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}

function SwitchRow({
  checked,
  description,
  disabled,
  label,
  onCheckedChange,
}: SwitchRowProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  return (
    <SettingsRow
      description={description}
      descriptionId={descriptionId}
      htmlFor={id}
      label={label}
    >
      <Switch
        aria-describedby={descriptionId}
        checked={checked}
        disabled={disabled}
        id={id}
        onCheckedChange={onCheckedChange}
      />
    </SettingsRow>
  );
}

function pushSwitchDescription(pushEnabled: boolean, hasDevices: boolean) {
  if (!pushEnabled) {
    return "Off for your account. No device gets push notifications.";
  }
  return hasDevices
    ? "On for your account. Every device under Devices gets them."
    : "On for your account, but no device is added yet. Add one under Devices.";
}

export function NotificationSettings() {
  const preferences = useQuery(api.notifications.preferences.getPreferences);
  const updatePreferences = useMutation(
    api.notifications.preferences.updatePreferences
  );
  const devices: PushDevice[] | undefined = useQuery(
    api.notifications.push_queries.getUserSubscriptions
  );
  const push = usePushNotifications();
  const [isToggling, setIsToggling] = useState(false);

  const isPrefsLoading = preferences === undefined;
  const pushEnabled = preferences?.pushEnabled ?? false;
  const hasDevices = (devices?.length ?? 0) > 0;
  const canAddThisBrowser =
    push.isSupported && push.permissionState !== "denied";

  const handlePushToggle = (enabled: boolean) =>
    withPending(setIsToggling, async () => {
      try {
        const shouldAddThisBrowser =
          enabled && !push.isSubscribed && canAddThisBrowser;
        const added = shouldAddThisBrowser ? await push.subscribe() : true;
        if (!(added || hasDevices)) {
          toast.error(
            "Couldn’t add this browser. Check your browser settings and try again."
          );
          return;
        }
        await updatePreferences({ pushEnabled: enabled });
      } catch {
        toast.error("Couldn’t update push notifications. Try again.");
      }
    });

  const handleTypeToggle = async (key: PreferenceKey, value: boolean) => {
    try {
      await updatePreferences({ [key]: value });
    } catch {
      toast.error("Couldn’t save that preference. Try again.");
    }
  };

  return (
    <>
      <SettingsSection
        description="Applies to your whole account, on every device you add."
        title="Push notifications"
      >
        <FieldGroup variant="card">
          <SwitchRow
            checked={pushEnabled}
            description={pushSwitchDescription(pushEnabled, hasDevices)}
            disabled={
              isToggling ||
              isPrefsLoading ||
              !(pushEnabled || canAddThisBrowser || hasDevices)
            }
            label="Push notifications"
            onCheckedChange={handlePushToggle}
          />
        </FieldGroup>
      </SettingsSection>

      <PushDevicesSection devices={devices} push={push} />

      <SettingsSection
        description={
          pushEnabled
            ? "Choose which activity sends you a notification."
            : "Turn on push notifications to choose which activity notifies you."
        }
        title="Notification types"
      >
        <FieldGroup variant="card">
          {NOTIFICATION_TYPES.map((type) => (
            <SwitchRow
              checked={preferences?.[type.key] ?? true}
              description={type.description}
              disabled={!pushEnabled || isPrefsLoading}
              key={type.key}
              label={type.label}
              onCheckedChange={(value) => handleTypeToggle(type.key, value)}
            />
          ))}
        </FieldGroup>
      </SettingsSection>

      <SettingsSection
        description="Emails Reflet sends to your account address."
        title="Email notifications"
      >
        <FieldGroup variant="card">
          {EMAIL_TYPES.map((type) => (
            <SwitchRow
              checked={preferences?.[type.key] ?? true}
              description={type.description}
              disabled={isPrefsLoading}
              key={type.key}
              label={type.label}
              onCheckedChange={(value) => handleTypeToggle(type.key, value)}
            />
          ))}
        </FieldGroup>
      </SettingsSection>
    </>
  );
}
