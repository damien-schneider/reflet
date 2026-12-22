"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useMutation } from "convex/react";
import { LogoField } from "@/features/portal-settings/components/logo-field";
import { convexErrorMessage } from "@/lib/convex-error-message";

export function LogoStep({ org }: { org: MemberOrganization }) {
  const update = useMutation(api.organizations.mutations.update);

  const changeLogo = async (logo: string | null) => {
    try {
      await update({ id: org._id, logo });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save the logo. Try again.")
      );
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Text as="p" className="text-pretty" tone="muted">
        On your portal, in the widget and in emails, so people know it is you.
      </Text>
      <LogoField
        disabled={false}
        logo={org.logo ?? null}
        onChange={changeLogo}
        workspaceName={org.name}
      />
    </div>
  );
}
