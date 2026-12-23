"use client";

import { useState } from "react";
import type { Surface } from "@/features/widget-settings/components/options/surface-options";
import type {
  DraftTab,
  DraftWorkspace,
  WidgetDraft,
  WidgetInstall,
} from "@/features/widget-settings/lib/widget-draft";
import type {
  LiveChat,
  WidgetValues,
} from "@/features/widget-settings/lib/widget-values";
import {
  toChatConfig,
  toWidgetConfig,
} from "@/features/widget-settings/lib/widget-values";

export interface PreviewFacts {
  answers: Record<string, string>;
  hideBranding: boolean;
  /** What the workspace's sites run, or the script tag until one is seen. */
  install: WidgetInstall;
  primaryColor?: string;
  workspace: DraftWorkspace;
}

interface WidgetDraftOptions {
  chat: LiveChat | undefined;
  facts: PreviewFacts;
  surface: Surface;
  values: WidgetValues;
}

const chatDraft = ({
  chat,
  facts,
  surface,
  values,
}: WidgetDraftOptions): WidgetDraft | null => {
  const chatValues = chat && values.chats[chat._id];
  return surface === "chat" && chatValues
    ? {
        chat: toChatConfig(chatValues, {
          hideBranding: facts.hideBranding,
          organizationLogo: facts.workspace.logo,
          organizationName: facts.workspace.name,
          widgetId: chat.widgetId,
        }),
        kind: "chat",
      }
    : null;
};

/** A tab that is turned off is not in the widget, so there is none to show. */
const chosenTab = ({
  surface,
  values,
}: WidgetDraftOptions): DraftTab | undefined => {
  if (surface === "notes" && values.showReleaseNotes) {
    return "changelog";
  }
  return surface === "roadmap" && values.showRoadmap ? "roadmap" : undefined;
};

/** What the preview shows: the picked surface, with the edits on it. */
export function useWidgetDraft(options: WidgetDraftOptions) {
  const { facts, surface, values } = options;
  const [install, setInstall] = useState(facts.install);
  // Only the script tag has a tab for these two.
  const isTab = surface === "notes" || surface === "roadmap";

  const draft: WidgetDraft = chatDraft(options) ?? {
    answers: facts.answers,
    config: toWidgetConfig(values),
    install: isTab ? "script" : install,
    kind: "feedback",
    primaryColor: facts.primaryColor,
    tab: chosenTab(options),
    workspace: facts.workspace,
  };
  return { draft, setInstall: isTab ? undefined : setInstall };
}
