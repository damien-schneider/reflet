"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useProjectContext } from "@/features/project/components/project-context";
import { changesFrom, hasChanges } from "@/features/project/lib/draft-changes";
import type {
  ChatId,
  LiveChat,
  WidgetValues,
} from "@/features/widget-settings/lib/widget-values";

/** The feedback widget is one record, and every live chat is one more. */
export function useSaveWidgets(
  saved: WidgetValues,
  chats: readonly LiveChat[]
) {
  const { organizationId } = useProjectContext();
  const updateConfig = useMutation(api.organizations.widget_settings.update);
  const updateChat = useMutation(api.widget.admin.update);
  const updateChatSettings = useMutation(
    api.widget.admin_settings.updateSettings
  );

  const saveChat = async (widgetId: ChatId, edited: WidgetValues["chats"]) => {
    const before = saved.chats[widgetId];
    const after = edited[widgetId];
    if (!(before && after)) {
      return;
    }
    const { isActive, ...settings } = changesFrom(before, after);
    if (hasChanges(settings)) {
      await updateChatSettings({ ...settings, widgetId });
    }
    if (isActive !== undefined) {
      await updateChat({ isActive, widgetId });
    }
  };

  return async ({ chats: edited, ...config }: Partial<WidgetValues>) => {
    if (hasChanges(config)) {
      await updateConfig({ ...config, organizationId });
    }
    if (edited) {
      await Promise.all(chats.map((chat) => saveChat(chat._id, edited)));
    }
  };
}
