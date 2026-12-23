"use client";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  ChatCircleIcon,
  EnvelopeSimpleIcon,
  GlobeSimpleIcon,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useId } from "react";
import type { Channel } from "@/features/inbox/components/channels/channel-row";
import { ChannelRow } from "@/features/inbox/components/channels/channel-row";
import { useSupportSwitch } from "@/features/inbox/components/channels/use-support-switch";

type EmailSettings = FunctionReturnType<typeof api.support.email.settings.get>;

const emailDetail = (email: EmailSettings | undefined): string => {
  if (!email) {
    return "Forward your support address to this inbox.";
  }
  if (email.forwardingVerifiedAt !== undefined && email.forwardingAddress) {
    return `${email.forwardingAddress} arrives here.`;
  }
  return email.inboundAddress
    ? "The address is ready. Finish the forwarding."
    : "Forward your support address to this inbox.";
};

interface ReachChannelsProps {
  organizationId: Id<"organizations">;
  orgSlug: string;
}

function useChannels({
  isOn,
  organizationId,
  orgSlug,
}: ReachChannelsProps & { isOn: boolean }): Channel[] {
  const setup = useQuery(api.organizations.first_visit.getSetup, {
    organizationId,
  });
  const email = useQuery(api.support.email.settings.get, { organizationId });
  return [
    {
      detail: setup?.steps.widgetSeen
        ? "Your site has the widget. Chats arrive here."
        : "Add the widget and answer people where they are.",
      href: `/dashboard/${orgSlug}/in-app`,
      Icon: ChatCircleIcon,
      title: "Chat on your site",
    },
    {
      detail: isOn
        ? "Share the link with anyone who needs help."
        : "Hidden while messages are off.",
      href: `/${orgSlug}/support`,
      Icon: GlobeSimpleIcon,
      isExternal: true,
      title: "Your support page",
    },
    {
      detail: emailDetail(email),
      href: `/dashboard/${orgSlug}/project/support-email`,
      Icon: EnvelopeSimpleIcon,
      title: "Email",
    },
  ];
}

/** Every way a customer can start a conversation, and whether it is open. */
export function ReachChannels({ organizationId, orgSlug }: ReachChannelsProps) {
  const switchId = useId();
  const { isOn, isSaving, turn } = useSupportSwitch(organizationId);
  const channels = useChannels({
    isOn: isOn ?? false,
    organizationId,
    orgSlug,
  });
  return (
    <div className="flex flex-col gap-2">
      <div className="px-3 py-1">
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={switchId}>
              Accept messages from visitors
            </FieldLabel>
            <FieldDescription>
              {isOn === false
                ? "Off: the page and the chat are hidden, and new emails are turned away."
                : "Turning this off hides the page and the chat, and turns new emails away."}
            </FieldDescription>
          </FieldContent>
          <Switch
            checked={isOn ?? false}
            disabled={isSaving || isOn === undefined}
            id={switchId}
            onCheckedChange={turn}
          />
        </Field>
      </div>
      <div className="flex flex-col gap-0.5">
        {channels.map((channel) => (
          <ChannelRow key={channel.title} {...channel} />
        ))}
      </div>
    </div>
  );
}
