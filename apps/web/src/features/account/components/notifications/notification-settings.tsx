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
import type { Audience } from "@/features/account/lib/notification-options";
import {
  emailOptions,
  ownPushOptions,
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

/** What to push about, for an account that has push on. */
function PushTopics({
  audience,
  onChange,
  preferences,
}: {
  audience: Audience;
  onChange: ReturnType<typeof usePreferences>["setPreference"];
  preferences: ReturnType<typeof usePreferences>["preferences"];
}) {
  const isTeam = audience === "team";
  return (
    <>
      {isTeam ? (
        <SettingsSection
          description="What push tells you about the workspaces you work in."
          layout="beside"
          title="Your team"
        >
          <PreferenceSwitches
            onChange={onChange}
            options={TEAM_PUSH_OPTIONS}
            values={preferences}
          />
        </SettingsSection>
      ) : null}
      <SettingsSection
        description={`What push tells you about ${isTeam ? "requests" : "ideas"} you sent yourself.`}
        layout="beside"
        title={isTeam ? "Your own requests" : "Your ideas"}
      >
        <PreferenceSwitches
          onChange={onChange}
          options={ownPushOptions(audience)}
          values={preferences}
        />
      </SettingsSection>
    </>
  );
}

export function NotificationSettings({ audience }: { audience: Audience }) {
  const { preferences, setPreference, update } = usePreferences();
  const devices = useQuery(api.notifications.push_queries.getUserSubscriptions);
  const push = usePushNotifications();
  const isPushOn = preferences?.pushEnabled ?? false;

  return (
    <>
      <SettingsSection
        description="On your computer and your phone, also while this page is closed."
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
        <PushTopics
          audience={audience}
          onChange={setPreference}
          preferences={preferences}
        />
      ) : null}
      <SettingsSection
        description="Sent to the address you sign in with."
        layout="beside"
        title="Emails you get"
      >
        <PreferenceSwitches
          isDisabled={preferences === undefined}
          onChange={setPreference}
          options={emailOptions(audience)}
          values={preferences}
        />
      </SettingsSection>
    </>
  );
}
