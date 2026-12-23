"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { RowCard, RowCell, RowTitle } from "@/components/list/rows/row-card";
import { Notice } from "@/components/state/notice";
import { deviceName } from "@/features/account/lib/device-name";
import type { usePushNotifications } from "@/hooks/use-push-notifications";
import { withPending } from "@/lib/with-pending";

export type PushState = ReturnType<typeof usePushNotifications>;
type PushDevice = FunctionReturnType<
  typeof api.notifications.push_queries.getUserSubscriptions
>[number];

const BROWSER_COPY = {
  added: {
    action: "Remove this browser",
    error: "Couldn’t remove this browser. Try again.",
    text: "This browser gets push notifications.",
  },
  missing: {
    action: "Add this browser",
    error:
      "Couldn’t add this browser. Check your browser settings and try again.",
    text: "This browser is not on the list, so it stays quiet.",
  },
} as const;

/** Why this browser can't be added, when that is so. */
function findObstacle(push: PushState): string | null {
  if (!push.isSupported) {
    return "This browser can’t get push notifications. Install Reflet as an app to get them here.";
  }
  return push.permissionState === "denied"
    ? "Notifications are blocked in this browser. Allow them for this site in the browser settings to get them here."
    : null;
}

function ThisBrowser({ push }: { push: PushState }) {
  const [isUpdating, setIsUpdating] = useState(false);
  const copy = push.isSubscribed ? BROWSER_COPY.added : BROWSER_COPY.missing;
  const obstacle = findObstacle(push);

  if (push.isLoading) {
    return null;
  }
  if (obstacle) {
    return <Notice>{obstacle}</Notice>;
  }

  const toggleThisBrowser = async () => {
    const isDone = await withPending(
      setIsUpdating,
      push.isSubscribed ? push.unsubscribe : push.subscribe
    );
    if (!isDone) {
      toast.error(copy.error);
    }
  };

  return (
    <Notice
      action={
        <Button
          disabled={isUpdating}
          focusableWhenDisabled
          onClick={toggleThisBrowser}
          variant="surface"
        >
          {isUpdating ? <Spinner data-icon="inline-start" size="xs" /> : null}
          {copy.action}
        </Button>
      }
    >
      {copy.text}
    </Notice>
  );
}

function DeviceRow({ device }: { device: PushDevice }) {
  const removeDevice = useMutation(api.notifications.push_queries.unsubscribe);
  const [isRemoving, setIsRemoving] = useState(false);
  const name = deviceName(device.userAgent);
  const added = formatDistanceToNow(device.createdAt, { addSuffix: true });

  const remove = () =>
    withPending(setIsRemoving, async () => {
      try {
        await removeDevice({ endpoint: device.endpoint });
      } catch {
        toast.error("Couldn’t remove that device. Try again.");
      }
    });

  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <RowCell>
        <RowTitle sub={`Added ${added}`} title={name} />
      </RowCell>
      <Button
        aria-label={`Remove ${name}`}
        disabled={isRemoving}
        focusableWhenDisabled
        onClick={remove}
        tone="danger"
        variant="ghost"
      >
        Remove
      </Button>
    </li>
  );
}

interface PushDevicesProps {
  devices: readonly PushDevice[] | undefined;
  push: PushState;
}

export function PushDevices({ devices, push }: PushDevicesProps) {
  return (
    <div className="flex flex-col gap-3">
      <ThisBrowser push={push} />
      {devices && devices.length > 0 ? (
        <RowCard label="Added devices">
          {devices.map((device) => (
            <DeviceRow device={device} key={device._id} />
          ))}
        </RowCard>
      ) : null}
    </div>
  );
}
