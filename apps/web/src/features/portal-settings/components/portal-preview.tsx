"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Desktop, DeviceMobile, Globe } from "@phosphor-icons/react";
import { useState } from "react";
import type { PortalDraft } from "@/components/preview/preview-bridge";
import { usePublishDraft } from "@/components/preview/preview-bridge";
import { PreviewFrame } from "@/components/preview/preview-frame";

const DEVICES = [
  { icon: Desktop, label: "Desktop", value: "desktop" },
  { icon: DeviceMobile, label: "Phone", value: "phone" },
] as const;

type Device = (typeof DEVICES)[number]["value"];

interface PortalPreviewProps {
  /** Where visitors find it, e.g. "feedback.acme.com". */
  address: string;
  draft: PortalDraft;
  orgSlug: string;
}

/** The workspace's own portal, wearing what is not saved yet. */
export function PortalPreview({ address, draft, orgSlug }: PortalPreviewProps) {
  const [device, setDevice] = useState<Device>("desktop");
  usePublishDraft("portal", draft);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-5 lg:px-8 lg:pt-6 lg:pb-8">
      <div className="flex min-h-8 items-center justify-between gap-4">
        <span className="flex min-w-0 items-center gap-2.5">
          <Globe
            aria-hidden="true"
            className="text-muted-foreground size-4.25 shrink-0"
          />
          <Text className="truncate" tone="muted">
            {address}
          </Text>
        </span>
        <fieldset className="flex max-lg:hidden">
          <legend className="sr-only">Preview size</legend>
          {DEVICES.map(({ icon: DeviceIcon, label, value }) => (
            <Button
              aria-label={label}
              aria-pressed={value === device}
              iconOnly
              key={value}
              onClick={() => setDevice(value)}
              size="sm"
              variant="quiet"
            >
              <DeviceIcon
                aria-hidden="true"
                className={value === device ? "text-foreground" : undefined}
                weight={value === device ? "fill" : "regular"}
              />
            </Button>
          ))}
        </fieldset>
      </div>
      <PreviewFrame
        className={cn(
          "w-full flex-1",
          device === "phone" && "max-h-211 self-center lg:max-w-97.5"
        )}
        src={`/${orgSlug}`}
        title="Your portal with these settings"
      />
    </div>
  );
}
