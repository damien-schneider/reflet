"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { BellSlash, Warning } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { SettingsSection } from "@/features/project/components/settings-page";
import type { usePushNotifications } from "@/hooks/use-push-notifications";
import { withPending } from "@/lib/with-pending";

type PushState = ReturnType<typeof usePushNotifications>;

export interface PushDevice {
  _id: string;
  createdAt: number;
  endpoint: string;
  userAgent?: string;
}

function ThisBrowserRow({ push }: { push: PushState }) {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!push.isSupported) {
    return (
      <div className="bg-warning-subtle text-body text-warning-text flex items-start gap-3 rounded-(--radius-panel) p-3">
        <Warning aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p>
          This browser doesn’t support push notifications. Install Reflet as an
          app to get them here.
        </p>
      </div>
    );
  }

  if (push.permissionState === "denied") {
    return (
      <div className="bg-destructive-subtle text-body text-destructive-text flex items-start gap-3 rounded-(--radius-panel) p-3">
        <BellSlash aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p>
          Notifications are blocked in this browser. To get them here, allow
          notifications for this site in your browser settings.
        </p>
      </div>
    );
  }

  const toggleThisBrowser = async () => {
    const wasAdded = push.isSubscribed;
    const done = await withPending(setIsUpdating, () =>
      wasAdded ? push.unsubscribe() : push.subscribe()
    );
    if (!done) {
      toast.error(
        wasAdded
          ? "Couldn’t remove this browser. Try again."
          : "Couldn’t add this browser. Check your browser settings and try again."
      );
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-(--radius-panel) border p-4">
      <div className="min-w-0">
        <p className="text-label">This browser</p>
        <p className="text-caption text-muted-foreground">
          {push.isSubscribed
            ? "Added. It gets push notifications while they’re on for your account."
            : "Not added. It won’t get push notifications."}
        </p>
      </div>
      <Button
        disabled={push.isLoading || isUpdating}
        onClick={toggleThisBrowser}
        size="sm"
        tone={push.isSubscribed ? "danger" : undefined}
        variant={push.isSubscribed ? "ghost" : "surface"}
      >
        {push.isSubscribed ? "Remove" : "Add this browser"}
      </Button>
    </div>
  );
}

interface PushDevicesSectionProps {
  devices: PushDevice[] | undefined;
  push: PushState;
}

export function PushDevicesSection({ devices, push }: PushDevicesSectionProps) {
  const unsubscribeMutation = useMutation(
    api.notifications.push_queries.unsubscribe
  );

  const handleRemoveDevice = async (endpoint: string) => {
    try {
      await unsubscribeMutation({ endpoint });
    } catch {
      toast.error("Couldn’t remove that device. Try again.");
    }
  };

  return (
    <SettingsSection
      description="Browsers and devices added to your account. Each one gets push notifications while they’re on."
      title="Devices"
    >
      <div className="flex flex-col gap-3">
        <ThisBrowserRow push={push} />
        {devices && devices.length > 0 ? (
          <ul
            aria-label="Added devices"
            className="divide-y rounded-(--radius-panel) border"
          >
            {devices.map((device) => {
              const deviceName = parseUserAgent(device.userAgent);
              return (
                <li
                  className="flex items-center justify-between gap-4 p-4"
                  key={device._id}
                >
                  <div className="min-w-0">
                    <p className="text-label truncate">{deviceName}</p>
                    <p className="text-caption text-muted-foreground">
                      Added{" "}
                      {formatDistanceToNow(device.createdAt, {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <Button
                    aria-label={`Remove ${deviceName}`}
                    onClick={() => handleRemoveDevice(device.endpoint)}
                    size="sm"
                    tone="danger"
                    variant="ghost"
                  >
                    Remove
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </SettingsSection>
  );
}

const MOBILE_REGEX = /mobile|android|iphone|ipad/i;
const EDGE_REGEX = /edg/i;
const CHROME_REGEX = /chrome/i;
const FIREFOX_REGEX = /firefox/i;
const SAFARI_REGEX = /safari/i;

function parseUserAgent(userAgent?: string): string {
  if (!userAgent) {
    return "Unknown device";
  }
  const device = MOBILE_REGEX.test(userAgent) ? "Mobile" : "Desktop";
  return `${detectBrowser(userAgent)} on ${device}`;
}

function detectBrowser(userAgent: string): string {
  if (EDGE_REGEX.test(userAgent)) {
    return "Edge";
  }
  if (CHROME_REGEX.test(userAgent)) {
    return "Chrome";
  }
  if (FIREFOX_REGEX.test(userAgent)) {
    return "Firefox";
  }
  if (SAFARI_REGEX.test(userAgent)) {
    return "Safari";
  }
  return "Browser";
}
