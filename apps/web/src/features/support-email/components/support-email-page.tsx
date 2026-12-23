"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { Step } from "@/components/developer/step-list";
import { StepList } from "@/components/developer/step-list";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";
import { SendingDomain } from "@/features/support-email/components/domain/sending-domain";
import { TeamProfile } from "@/features/support-email/components/profile/team-profile";
import { Forwarding } from "@/features/support-email/components/receive/forwarding";
import { InboundAddress } from "@/features/support-email/components/receive/inbound-address";
import { SendingPausedNotice } from "@/features/support-email/components/sending-paused-notice";
import { SupportOffNotice } from "@/features/support-email/components/support-off-notice";
import type { SupportEmailSettings } from "@/features/support-email/lib/support-email-types";

const SKELETON_STEPS = ["receive", "forward", "send"] as const;

const setupSteps = (
  organizationId: Id<"organizations">,
  settings: SupportEmailSettings
): Step[] => [
  {
    content: (
      <InboundAddress
        address={settings.inboundAddress}
        organizationId={organizationId}
      />
    ),
    id: "receive",
    isDone: Boolean(settings.inboundAddress),
    line: "Every email sent to it becomes a conversation in your inbox.",
    title: "Get your Reflet address",
  },
  {
    content: <Forwarding organizationId={organizationId} settings={settings} />,
    id: "forward",
    isDone: Boolean(settings.forwardingVerifiedAt),
    line: "Your customers keep writing to the address they know. Your mail app passes each email on to Reflet.",
    title: "Forward your support mailbox",
  },
  {
    content: (
      <SendingDomain organizationId={organizationId} settings={settings} />
    ),
    id: "send",
    isDone: settings.isPro && settings.domain?.status === "verified",
    line: "Optional. Customers read your whole reply in their mailbox. Without this, the email only has a link to it.",
    title: "Send replies from your own domain",
  },
];

function StepsSkeleton() {
  return (
    <div className="flex flex-col gap-7.5" role="status">
      <span className="sr-only">Loading support email</span>
      {SKELETON_STEPS.map((id) => (
        <div aria-hidden="true" className="flex gap-3.5 sm:gap-5" key={id}>
          <Skeleton className="size-7 shrink-0" />
          <div className="flex flex-1 flex-col gap-3 pt-1.5">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-3 w-80 max-w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Setup({ organizationId }: { organizationId: Id<"organizations"> }) {
  const settings = useQuery(api.support.email.settings.get, { organizationId });
  return (
    <div className="flex flex-col gap-8">
      <SupportOffNotice organizationId={organizationId} />
      <SendingPausedNotice organizationId={organizationId} />
      {settings ? (
        <StepList steps={setupSteps(organizationId, settings)} />
      ) : (
        <StepsSkeleton />
      )}
    </div>
  );
}

export function SupportEmailPage() {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  return (
    <SettingsPage
      description="Answer the email your customers send you, right from your inbox."
      title={PAGE_NAMES["/project/support-email"]}
    >
      {isAdmin ? (
        <>
          <Setup organizationId={organizationId} />
          <TeamProfile />
        </>
      ) : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="set up support email"
        />
      )}
    </SettingsPage>
  );
}
