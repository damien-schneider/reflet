"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  PreferenceSwitches,
  SwitchRow,
} from "@/features/account/components/notifications/preference-switches";
import type { PushState } from "@/features/account/components/notifications/push-devices";
import { PushDevices } from "@/features/account/components/notifications/push-devices";
import { usePreferences } from "@/features/account/hooks/use-preferences";
import {
  EMAIL_OPTIONS,
  OWN_PUSH_OPTIONS,
  TEAM_PUSH_OPTIONS,
} from "@/features/account/lib/notification-options";
import { SettingsSection } from "@/features/project/components/settings-page";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { withPending } from "@/lib/with-pending";

function describePush(isOn: boolean, hasDevices: boolean) {
  if (!isOn) {
    return "Off for your account. No device gets push notifications.";
  }
  return hasDevices
    ? "On for your account. Every device on the list gets them."
    : "On for your account, but no device is on the list yet.";
}

interface PushSwitchProps {
  hasDevices: boolean;
  isLoading: boolean;
  isOn: boolean;
  onChange: (patch: { pushEnabled: boolean }) => Promise<unknown>;
  push: PushState;
}

/** Turning it on also adds this browser, when it can be. */
function PushSwitch({
  hasDevices,
  isLoading,
  isOn,
  onChange,
  push,
}: PushSwitchProps) {
  const [isToggling, setIsToggling] = useState(false);
  const canAddThisBrowser =
    push.isSupported && push.permissionState !== "denied";

  const handleToggle = (pushEnabled: boolean) =>
    withPending(setIsToggling, async () => {
      try {
        const shouldAdd =
          pushEnabled && !push.isSubscribed && canAddThisBrowser;
        const isAdded = shouldAdd ? await push.subscribe() : true;
        if (!(isAdded || hasDevices)) {
          toast.error(
            "Couldn’t add this browser. Check your browser settings and try again."
          );
          return;
        }
        await onChange({ pushEnabled });
      } catch {
        toast.error("Couldn’t update push notifications. Try again.");
      }
    });

  return (
    <SwitchRow
      hint={describePush(isOn, hasDevices)}
      isDisabled={
        isToggling || isLoading || !(isOn || canAddThisBrowser || hasDevices)
      }
      isOn={isOn}
      label="Push notifications"
      onChange={handleToggle}
    />
  );
}

export function NotificationSettings() {
  const { preferences, setPreference, update } = usePreferences();
  const devices = useQuery(api.notifications.push_queries.getUserSubscriptions);
  const push = usePushNotifications();
  const isPushOn = preferences?.pushEnabled ?? false;

  return (
    <>
      <SettingsSection
        description="On your computer and your phone, also while Reflet is closed."
        layout="beside"
        title="Push"
      >
        <PushSwitch
          hasDevices={(devices?.length ?? 0) > 0}
          isLoading={preferences === undefined}
          isOn={isPushOn}
          onChange={update}
          push={push}
        />
        <PushDevices devices={devices} push={push} />
        {isPushOn || preferences === undefined ? null : (
          <Text as="p" tone="muted">
            Turn push on to choose what it tells you.
          </Text>
        )}
      </SettingsSection>
      {isPushOn ? (
        <>
          <SettingsSection
            description="What push tells you about the workspaces you work in."
            layout="beside"
            title="Your team"
          >
            <PreferenceSwitches
              onChange={setPreference}
              options={TEAM_PUSH_OPTIONS}
              values={preferences}
            />
          </SettingsSection>
          <SettingsSection
            description="What push tells you about requests you sent yourself."
            layout="beside"
            title="Your own requests"
          >
            <PreferenceSwitches
              onChange={setPreference}
              options={OWN_PUSH_OPTIONS}
              values={preferences}
            />
          </SettingsSection>
        </>
      ) : null}
      <SettingsSection
        description="Sent to the address you sign in with."
        layout="beside"
        title="Email"
      >
        <PreferenceSwitches
          isDisabled={preferences === undefined}
          onChange={setPreference}
          options={EMAIL_OPTIONS}
          values={preferences}
        />
      </SettingsSection>
    </>
  );
}
