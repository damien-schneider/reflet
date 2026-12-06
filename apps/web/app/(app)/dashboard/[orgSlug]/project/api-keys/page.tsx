"use client";

import { Card, CardContent } from "@ctrl-ui/react/ui/card";
import { ApiKeysSettings } from "@/features/feedback/components/api-keys/api-keys-settings";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";
import { WebhooksSettings } from "@/features/webhooks/components/webhooks-settings";

export default function ApiKeysPage() {
  const { isAdmin, organizationId } = useProjectContext();
  return (
    <SettingsPage
      description="Connect Reflet to your product and your own services."
      title="API keys"
    >
      {isAdmin ? (
        <>
          <ApiKeysSettings organizationId={organizationId} />
          <WebhooksSettings organizationId={organizationId} />
        </>
      ) : (
        <Card>
          <CardContent>
            <p className="text-body text-muted-foreground">
              Only admins and owners can manage API keys and webhooks.
            </p>
          </CardContent>
        </Card>
      )}
    </SettingsPage>
  );
}
