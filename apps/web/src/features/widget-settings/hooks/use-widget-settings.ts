"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useProjectContext } from "@/features/project/components/project-context";
import type { PreviewFacts } from "@/features/widget-settings/hooks/use-widget-draft";
import type {
  LiveChat,
  WidgetValues,
} from "@/features/widget-settings/lib/widget-values";
import { toWidgetValues } from "@/features/widget-settings/lib/widget-values";

interface WidgetSettings {
  chats: readonly LiveChat[];
  facts: PreviewFacts;
  isSupportOn: boolean;
  saved: WidgetValues;
}

/** Everything the Widgets page shows, or null until all of it is here. */
export function useWidgetSettings(): WidgetSettings | null {
  const { organizationId, orgSlug } = useProjectContext();
  const config = useQuery(api.organizations.widget_settings.get, {
    organizationId,
  });
  const chats = useQuery(api.widget.admin.list, { organizationId });
  const workspace = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const answers = useQuery(api.organizations.widget_preview.get, {
    organizationId,
  });
  const install = useQuery(api.feedback.install_status.get, { organizationId });

  if (!(config && chats && workspace && answers) || install === undefined) {
    return null;
  }

  const sdkVersion =
    install?.lastSeen?.sdkVersion ?? install?.firstReport?.sdkVersion;
  return {
    chats,
    facts: {
      answers,
      hideBranding: workspace.hideBranding === true,
      install: sdkVersion ? "react" : "script",
      primaryColor: workspace.primaryColor,
      workspace: {
        logo: workspace.logo,
        name: workspace.name,
        slug: workspace.slug,
      },
    },
    isSupportOn: workspace.supportEnabled === true,
    saved: toWidgetValues(config, chats),
  };
}
