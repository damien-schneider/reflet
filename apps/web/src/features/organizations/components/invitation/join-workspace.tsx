"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { OutsidePage } from "@/features/organizations/components/invitation/outside-page";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";
import { useAcceptInvitation } from "@/features/organizations/hooks/use-accept-invitation";
import { authClient } from "@/lib/auth-client";

type Invitation = NonNullable<
  FunctionReturnType<typeof api.organizations.invitations.getByToken>
>;

interface JoinWorkspaceProps {
  invitation: Invitation;
  token: string;
}

/** Accepting is always a press of its own, also right after signing in. */
function AcceptActions({ invitation, token }: JoinWorkspaceProps) {
  const router = useRouter();
  const { canJoin, error, join, pendingToken } = useAcceptInvitation();

  const accept = async () => {
    if (await join({ ...invitation, token })) {
      router.push("/dashboard");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!canJoin}
          focusableWhenDisabled
          onClick={accept}
          variant="solid"
        >
          {pendingToken ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Accept invitation
        </Button>
        <ButtonLink render={<Link href="/" />} variant="ghost">
          Not now
        </ButtonLink>
      </div>
    </div>
  );
}

/** Signing out leaves them here, where the form asks for the right address. */
function SwitchAccount({
  invitedEmail,
  signedInEmail,
}: {
  invitedEmail: string;
  signedInEmail: string;
}) {
  const signOut = useSignOut();
  const [isSwitching, setIsSwitching] = useState(false);

  const switchAccount = async () => {
    setIsSwitching(true);
    if (await signOut()) {
      // A new page, so nothing of the first account stays in memory.
      window.location.reload();
    } else {
      setIsSwitching(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <Text as="p" className="text-pretty wrap-anywhere">
        You’re signed in as <strong>{signedInEmail}</strong>. Sign in as{" "}
        <strong>{invitedEmail}</strong> to accept it.
      </Text>
      <Button
        disabled={isSwitching}
        focusableWhenDisabled
        onClick={switchAccount}
        variant="solid"
      >
        {isSwitching ? <Spinner data-icon="inline-start" size="xs" /> : null}
        Switch account
      </Button>
    </div>
  );
}

function JoinActions({ invitation, token }: JoinWorkspaceProps) {
  const invitedEmail = invitation.email;
  const { data: session, isPending } = authClient.useSession();
  const signedInEmail = session?.user.email;

  if (isPending) {
    return <Spinner aria-label="Checking who is signed in" size="md" />;
  }
  if (!signedInEmail) {
    return (
      <UnifiedAuthForm
        defaultEmail={invitedEmail}
        headingLevel={2}
        redirectTo={`/invite/${token}`}
      />
    );
  }
  return signedInEmail.toLowerCase() === invitedEmail.toLowerCase() ? (
    <AcceptActions invitation={invitation} token={token} />
  ) : (
    <SwitchAccount invitedEmail={invitedEmail} signedInEmail={signedInEmail} />
  );
}

/** "Join Acme", for the person the invitation was sent to. */
export function JoinWorkspace({ invitation, token }: JoinWorkspaceProps) {
  const { email, organizationLogo, organizationName, role } = invitation;
  return (
    <OutsidePage
      description={
        <>
          You’re invited as {role === "admin" ? "an admin" : "a member"}, with
          the address {email}.
        </>
      }
      mark={
        <OrgAvatar
          org={{ logo: organizationLogo, name: organizationName }}
          size="lg"
        />
      }
      title={`Join ${organizationName}`}
    >
      <JoinActions invitation={invitation} token={token} />
    </OutsidePage>
  );
}
