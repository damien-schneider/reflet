"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { AlertsDialog } from "@/features/status/components/alerts/alerts-dialog";
import { ChannelSummary } from "@/features/status/components/alerts/channel-row";
import type { HealthScope } from "@/features/status/lib/health/health-types";

/** Where the team hears about trouble, and whether the last alert arrived. */
export function AlertsSection({ scope }: { scope: HealthScope }) {
  const [isOpen, setIsOpen] = useState(false);
  const channels = useQuery(api.status.alertChannels.listAlertChannels, {
    organizationId: scope.organizationId,
  });
  return (
    <section aria-labelledby="alerts" className="flex flex-col gap-2">
      <SectionHead
        actions={
          scope.isAdmin && channels ? (
            <Button
              aria-label={`${channels.length === 0 ? "Add" : "Edit"} alert channels`}
              className="[--cui-button-padding-inline:0px]"
              onClick={() => setIsOpen(true)}
              variant="quiet"
            >
              {channels.length === 0 ? "Add" : "Edit"}
            </Button>
          ) : null
        }
        id="alerts"
        title="Alerts"
      />
      {channels?.length === 0 ? (
        <Text as="p" className="text-pretty" size="label" tone="muted">
          Hear about an incident in Slack, Discord or your own tool, the moment
          it starts.
        </Text>
      ) : null}
      {channels && channels.length > 0 ? (
        <ul className="flex flex-col gap-3.5">
          {channels.map((channel) => (
            <li key={channel._id}>
              <ChannelSummary channel={channel} />
            </li>
          ))}
        </ul>
      ) : null}
      {channels ? (
        <AlertsDialog
          channels={channels}
          onOpenChange={setIsOpen}
          open={isOpen}
          organizationId={scope.organizationId}
        />
      ) : null}
    </section>
  );
}
