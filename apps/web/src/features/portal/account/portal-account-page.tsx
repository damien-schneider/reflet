"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { UserCircleIcon } from "@phosphor-icons/react";
import { useSetAtom } from "jotai";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { NotificationSettings } from "@/features/account/components/notifications/notification-settings";
import { ProfileSettings } from "@/features/account/components/profile/profile-settings";
import { usePortal } from "@/features/portal/hooks/use-portal";
import { NOTIFICATIONS_ID } from "@/features/portal/lib/portal-links";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { signInForAtom } from "@/store/portal";

function SignInFirst() {
  const signInFor = useSetAtom(signInForAtom);
  return (
    <EmptyState
      action={
        <Button onClick={() => signInFor(null)} size="lg" variant="solid">
          Sign in
        </Button>
      }
      description="Your name, your email and what you hear about are kept with your account."
      headingLevel={1}
      icon={<UserCircleIcon aria-hidden="true" />}
      title="Sign in to see your account"
    />
  );
}

function Account({ portal }: { portal: Portal }) {
  const viewer = usePortalViewer(portal);
  if (viewer.kind === "unknown") {
    return <ListSkeleton label="Loading your account" rows={3} shape="table" />;
  }
  if (viewer.kind === "visitor") {
    return <SignInFirst />;
  }
  return (
    <>
      <PortalPageHead title="Your account" />
      <div className="flex flex-col gap-12">
        <ProfileSettings />
        <div className="flex scroll-mt-6 flex-col gap-12" id={NOTIFICATIONS_ID}>
          <NotificationSettings audience="customer" />
        </div>
      </div>
    </>
  );
}

/**
 * The account of a customer. They came for this company and have no workspace,
 * so the settings open here instead of in the dashboard of a team.
 */
export function PortalAccountPage({ request }: { request: PortalRequest }) {
  const portal = usePortal(request);
  return portal ? (
    <PortalPage className="gap-8">
      <Account portal={portal} />
    </PortalPage>
  ) : null;
}
