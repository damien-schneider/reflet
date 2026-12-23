"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { PushPromptActions } from "@/features/notifications/use-push-prompt-actions";
import { usePushPromptActions } from "@/features/notifications/use-push-prompt-actions";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { useSideQuery } from "@/hooks/use-side-query";

export function PushNotificationPrompt() {
  const { data: preferences } = useSideQuery(
    api.notifications.preferences.getPreferences,
    {}
  );
  const { isLoading, isSupported, permissionState, isSubscribed, subscribe } =
    usePushNotifications();
  const actions = usePushPromptActions(subscribe);
  const shouldHide =
    actions.isDismissed ||
    isLoading ||
    preferences === undefined ||
    preferences.pushPromptDismissed ||
    preferences.pushEnabled ||
    isSubscribed ||
    !isSupported ||
    permissionState === "denied";
  const isActionVisible =
    actions.isEnabling || actions.errorMessage !== undefined;
  if (shouldHide && !isActionVisible) {
    return null;
  }
  return <PushPromptContent actions={actions} />;
}

/** Its own strip under the list, until it is answered once. */
function PushPromptContent({
  actions: {
    dismissNotifications,
    enableNotifications,
    errorMessage,
    isEnabling,
  },
}: {
  actions: PushPromptActions;
}) {
  return (
    <aside
      aria-label="Browser notifications"
      className="border-line flex flex-col gap-2 border-t py-2.5 ps-4.5 pe-2"
    >
      <div className="flex items-center gap-2">
        <Text
          as="p"
          className="min-w-0 flex-1 text-pretty"
          size="label"
          tone="muted"
        >
          Know right away, even with Reflet closed.
        </Text>
        <Button
          className="pointer-coarse:min-h-11"
          disabled={isEnabling}
          focusableWhenDisabled
          onClick={enableNotifications}
          size="sm"
          variant="surface"
        >
          {isEnabling ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Turn on
        </Button>
        <Button
          aria-label="Dismiss notification prompt"
          className="pointer-coarse:size-11"
          disabled={isEnabling}
          focusableWhenDisabled
          iconOnly
          onClick={dismissNotifications}
          size="sm"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      {errorMessage ? (
        <Text as="p" role="alert" size="label" tone="danger">
          {errorMessage}
        </Text>
      ) : null}
    </aside>
  );
}
