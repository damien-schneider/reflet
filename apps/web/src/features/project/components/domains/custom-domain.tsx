"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { AddDomainForm } from "@/features/project/components/domains/add-domain-form";
import { DomainSetup } from "@/features/project/components/domains/domain-setup";
import { PortalAddress } from "@/features/project/components/domains/portal-address";
import { ProNote } from "@/features/project/components/pro-note";
import { useProjectContext } from "@/features/project/components/project-context";
import type { DomainSettings } from "@/features/project/lib/domain-facts";
import { convexErrorMessage } from "@/lib/convex-error-message";

function RemoveDomain({
  domain,
  portalAddress,
}: {
  domain: string;
  portalAddress: string;
}) {
  const { organizationId } = useProjectContext();
  const removeDomain = useMutation(api.domains.publicMutations.removeDomain);
  const [isAsking, setIsAsking] = useState(false);

  const remove = async () => {
    try {
      await removeDomain({ organizationId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t remove the domain. Try again.")
      );
    }
  };

  return (
    <div className="flex">
      <Button onClick={() => setIsAsking(true)} tone="danger" variant="surface">
        Remove domain
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Remove domain"
        description={`Links to ${domain} stop working, also the ones in emails that went out. The portal stays at ${portalAddress}.`}
        onConfirm={remove}
        onOpenChange={setIsAsking}
        open={isAsking}
        title={`Remove ${domain}?`}
      />
    </div>
  );
}

interface CustomDomainProps {
  isPro: boolean;
  /** The Reflet address, which always works. */
  portalAddress: string;
  settings: DomainSettings;
}

/** A domain added on Pro stays here after a downgrade, so it can be removed. */
export function CustomDomain({
  isPro,
  portalAddress,
  settings,
}: CustomDomainProps) {
  const { isAdmin } = useProjectContext();
  const { customDomain, customDomainStatus: status, isPublic } = settings;

  if (!customDomain) {
    if (!isPro) {
      return <ProNote>Your own domain is part of Pro.</ProNote>;
    }
    return isAdmin ? (
      <AddDomainForm />
    ) : (
      <Text as="p" tone="muted">
        No domain yet. An admin can add one.
      </Text>
    );
  }
  if (status === "removing") {
    return (
      <Text as="p" role="status" tone="muted">
        Removing {customDomain}…
      </Text>
    );
  }
  return (
    <>
      {isPro ? null : (
        <ProNote>
          Your plan no longer includes your own domain, so {customDomain} stops
          opening the portal.
        </ProNote>
      )}
      <PortalAddress
        address={customDomain}
        isLive={status === "active" && isPublic}
        note={status === "active" ? undefined : "Waiting for its DNS records"}
      />
      {status === "active" ? null : <DomainSetup settings={settings} />}
      {isAdmin ? (
        <RemoveDomain domain={customDomain} portalAddress={portalAddress} />
      ) : null}
    </>
  );
}
