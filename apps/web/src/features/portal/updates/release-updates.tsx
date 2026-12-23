"use client";

import type { ButtonVariant } from "@ctrl-ui/react/ui/button";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  BellIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  RssIcon,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { EmailSubscribeForm } from "@/components/ui/email-subscribe/email-subscribe-form";
import type { Portal } from "@/features/portal/lib/portal-request";
import { releaseFeedUrl } from "@/features/portal/lib/release-feed";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { UpdatesPopover } from "@/features/portal/updates/updates-popover";
import { useSideQuery } from "@/hooks/use-side-query";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";

type Org = Portal["org"];

const NOT_SAVED = "That didn’t go through. Try it again.";

function FeedAddress({ slug }: { slug: string }) {
  const address = releaseFeedUrl(slug);
  return (
    <div className="flex items-center gap-2">
      <ButtonLink
        className="flex-1"
        href={address}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        variant="solid"
      >
        <RssIcon aria-hidden="true" />
        Open the feed
      </ButtonLink>
      <CopyButton
        label="Copy the feed’s address"
        size="lg"
        text="Copy"
        value={address}
        variant="surface"
      />
    </div>
  );
}

const useOwnSubscription = (
  { _id: organizationId }: Org,
  viewer: PortalViewer
) =>
  useSideQuery(
    api.changelog.subscriptions.isSubscribed,
    viewer.kind === "person" ? { organizationId } : "skip"
  );

interface AccountEmailsProps {
  email: string;
  org: Org;
  subscription: ReturnType<typeof useOwnSubscription>;
}

function AccountEmails({
  email,
  org,
  subscription: { askAgain, data: isOn, hasFailed },
}: AccountEmailsProps) {
  const args = { organizationId: org._id };
  const subscribe = useMutation(api.changelog.subscriptions.subscribe);
  const unsubscribe = useMutation(api.changelog.subscriptions.unsubscribe);
  const [isSaving, setIsSaving] = useState(false);

  const change = async () => {
    setIsSaving(true);
    try {
      if (isOn) {
        await unsubscribe(args);
      } else {
        await subscribe(args);
        capture("changelog_subscribed", { method: "authenticated" });
      }
      askAgain();
    } catch (error) {
      toast.error(convexErrorMessage(error, NOT_SAVED));
    }
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 items-center gap-2" role="status">
        {isOn ? (
          <CheckCircleIcon
            aria-hidden="true"
            className="text-olive size-4.5 shrink-0"
          />
        ) : null}
        <Text as="p" className="min-w-0 truncate" size="label" title={email}>
          {isOn ? `On its way to ${email}` : `To ${email}`}
        </Text>
      </div>
      <Button
        disabled={isSaving || (isOn === undefined && !hasFailed)}
        focusableWhenDisabled
        onClick={change}
        size="lg"
        variant={isOn ? "surface" : "solid"}
      >
        {isOn ? "Stop these emails" : "Subscribe"}
      </Button>
    </div>
  );
}

function VisitorEmails({ org }: { org: Org }) {
  const subscribe = useMutation(api.changelog.subscriptions.subscribeByEmail);
  return (
    <EmailSubscribeForm
      onSubscribe={async (email) => {
        await subscribe({ email, organizationId: org._id });
        capture("changelog_subscribed", { method: "email" });
      }}
    />
  );
}

interface UpdatesProps {
  icon: ReactNode;
  label: string;
  portal: Portal;
  variant?: ButtonVariant;
}

function EmailUpdates({ icon, label, portal, variant }: UpdatesProps) {
  const { org } = portal;
  const viewer = usePortalViewer(portal);
  const subscription = useOwnSubscription(org, viewer);
  const isOn = subscription.data;
  return (
    <UpdatesPopover
      description={`An email each time ${org.name} publishes a release. Leave whenever you like.`}
      icon={icon}
      label={isOn ? "Subscribed" : label}
      title="Release notes by email"
      variant={isOn ? "surface" : variant}
    >
      {viewer.kind === "person" && viewer.person.email ? (
        <AccountEmails
          email={viewer.person.email}
          org={org}
          subscription={subscription}
        />
      ) : null}
      {viewer.kind === "visitor" ? <VisitorEmails org={org} /> : null}
    </UpdatesPopover>
  );
}

function FeedUpdates({ portal: { org }, ...button }: UpdatesProps) {
  return (
    <UpdatesPopover
      {...button}
      description={`Add ${org.name} to a feed reader and new releases show up there.`}
      title="Follow new releases"
    >
      <FeedAddress slug={org.slug} />
    </UpdatesPopover>
  );
}

interface ReleaseUpdatesProps extends Omit<UpdatesProps, "icon"> {
  /** A bell where the page is about plans, a letter beside a release. */
  mark?: "bell" | "letter";
}

/**
 * Release notes by email. A workspace whose plan sends none offers its feed
 * instead, so nobody waits for an email that never comes.
 */
export function ReleaseUpdates({
  mark = "letter",
  ...updates
}: ReleaseUpdatesProps) {
  const { org } = updates.portal;
  const { data: plan, hasFailed } = useSideQuery(
    api.billing.queries.getPublicPlanFeatures,
    {
      organizationId: org._id,
    }
  );
  const Icon = mark === "bell" ? BellIcon : EnvelopeSimpleIcon;
  const icon = <Icon aria-hidden="true" />;
  // Nobody is promised an email while the plan is not known.
  if (plan?.canEmailSubscribers ?? !hasFailed) {
    return <EmailUpdates {...updates} icon={icon} />;
  }
  return org.isPublic ? <FeedUpdates {...updates} icon={icon} /> : null;
}
