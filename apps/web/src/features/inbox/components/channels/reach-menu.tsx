"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { TrayArrowDownIcon } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { ReachChannels } from "@/features/inbox/components/channels/reach-channels";
import { useSupportSwitch } from "@/features/inbox/components/channels/use-support-switch";

interface ReachMenuProps {
  organizationId: Id<"organizations">;
  orgSlug: string;
}

/** At the foot of the list, for the day somebody asks "how do they find us?". */
export function ReachMenu({ organizationId, orgSlug }: ReachMenuProps) {
  const { isOn } = useSupportSwitch(organizationId);
  return (
    <Popover>
      <PopoverTrigger
        render={<Button className="w-full justify-start" variant="ghost" />}
      >
        <TrayArrowDownIcon aria-hidden="true" />
        How people reach you
        {isOn === undefined ? null : (
          <Text as="span" className="ms-auto" size="label" tone="muted">
            {isOn ? "On" : "Off"}
          </Text>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="How people reach you"
        className="w-88 max-w-[calc(100vw-1.5rem)]"
        padding="sm"
        side="top"
      >
        <ReachChannels organizationId={organizationId} orgSlug={orgSlug} />
      </PopoverContent>
    </Popover>
  );
}
