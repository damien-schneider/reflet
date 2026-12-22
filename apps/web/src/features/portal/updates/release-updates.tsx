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
import { env } from "@reflet/env/web";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { EmailSubscribeForm } from "@/components/ui/email-subscribe-form";
import type { Portal } from "@/features/portal/lib/portal-request";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { UpdatesPopover } from "@/features/portal/updates/updates-popover";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";

type Org = Portal["org"];

const NOT_SAVED = "That didn't go through. Try it again.";

function FeedAddress({ slug }: { slug: string }) {
  const address = `${env.NEXT_PUBLIC_CONVEX_SITE_URL}/rss/${encodeURIComponent(slug)}`;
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
        label="Copy the feed's address"
        size="lg"
        text="Copy"
        value={address}
        variant="surface"
      />
    </div>
  );
}

function AccountEmails({ email, org }: { email: string; org: Org }) {
  const args = { organizationId: org._id };
  const isOn = useQuery(api.changelog.subscriptions.isSubscribed, args);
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
        disabled={isSaving || isOn === undefined}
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

interface ReleaseUpdatesProps {
  label: string;
  /** A bell where the page is about plans, a letter beside a release. */
  mark?: "bell" | "letter";
  portal: Portal;
  variant?: ButtonVariant;
}

/**
 * Release notes by email. A workspace whose plan sends none offers its feed
 * instead, so nobody waits for an email that never comes.
 */
export function ReleaseUpdates({
  label,
  mark = "letter",
  portal,
  variant,
}: ReleaseUpdatesProps) {
  const { org } = portal;
  const viewer = usePortalViewer(portal);
  const plan = useQuery(api.billing.queries.getPublicPlanFeatures, {
    organizationId: org._id,
  });
  const isOn = useQuery(
    api.changelog.subscriptions.isSubscribed,
    viewer.kind === "person" ? { organizationId: org._id } : "skip"
  );
  const Icon = mark === "bell" ? BellIcon : EnvelopeSimpleIcon;
  const canEmail = plan?.canEmailSubscribers ?? true;
  if (!(canEmail || org.isPublic)) {
    return null;
  }
  return (
    <UpdatesPopover
      description={
        canEmail
          ? `An email each time ${org.name} publishes a release. Leave whenever you like.`
          : `Add ${org.name} to a feed reader and new releases show up there.`
      }
      icon={<Icon aria-hidden="true" />}
      label={canEmail && isOn ? "Subscribed" : label}
      title={canEmail ? "Release notes by email" : "Follow new releases"}
      variant={canEmail && isOn ? "surface" : variant}
    >
      {canEmail ? null : <FeedAddress slug={org.slug} />}
      {canEmail && viewer.kind === "person" && viewer.person.email ? (
        <AccountEmails email={viewer.person.email} org={org} />
      ) : null}
      {canEmail && viewer.kind === "visitor" ? (
        <VisitorEmails org={org} />
      ) : null}
    </UpdatesPopover>
  );
}
