"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { useState } from "react";
import { PreviewPage } from "@/components/page/preview-page";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { SectionBar } from "@/features/dashboard/components/section-bar";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SaveActions } from "@/features/project/components/save/save-actions";
import { SaveNotice } from "@/features/project/components/save/save-notice";
import type { SettingsDraft } from "@/features/project/hooks/use-settings-draft";
import { useSettingsDraft } from "@/features/project/hooks/use-settings-draft";
import type {
  Surface,
  SurfaceProps,
} from "@/features/widget-settings/components/options/surface-options";
import {
  SurfaceList,
  SurfaceOptions,
} from "@/features/widget-settings/components/options/surface-options";
import { WidgetPreview } from "@/features/widget-settings/components/widget-preview";
import { useSaveWidgets } from "@/features/widget-settings/hooks/use-save-widgets";
import type { PreviewFacts } from "@/features/widget-settings/hooks/use-widget-draft";
import { useWidgetDraft } from "@/features/widget-settings/hooks/use-widget-draft";
import { useWidgetSettings } from "@/features/widget-settings/hooks/use-widget-settings";
import type {
  ChatId,
  LiveChat,
  WidgetValues,
} from "@/features/widget-settings/lib/widget-values";
import { hasInvalidChat } from "@/features/widget-settings/lib/widget-values";
import { widgetDraftsAtom } from "@/store/settings-drafts";

const TITLE = PAGE_NAMES["/project/widgets"];
const PREVIEW_LABEL = "Draft preview";

interface WidgetsEditorProps {
  chats: readonly LiveChat[];
  facts: PreviewFacts;
  isSupportOn: boolean;
  saved: WidgetValues;
}

/** Why the page in the preview has no widget on it. */
const emptyReason = (
  { enabled }: WidgetValues,
  { hasChat, surface }: { hasChat: boolean; surface: Surface }
): string | undefined => {
  if (surface === "chat") {
    return hasChat ? undefined : "No support chat yet.";
  }
  return enabled ? undefined : "The feedback widget is off.";
};

function WidgetsBar({
  canSave,
  draft,
}: {
  canSave: boolean;
  draft: SettingsDraft<WidgetValues>;
}) {
  const { isAdmin, orgSlug } = useProjectContext();
  return (
    <SectionBar
      actions={
        isAdmin ? (
          <SaveActions canSave={canSave} draft={draft} name="Widget changes" />
        ) : null
      }
      isAdmin={isAdmin}
      orgSlug={orgSlug}
    />
  );
}

function WidgetsEditor({
  chats,
  facts,
  isSupportOn,
  saved,
}: WidgetsEditorProps) {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const [surface, setSurface] = useState<Surface>("feedback");
  const [chatId, setChatId] = useState<ChatId | null>(null);
  const chat = chats.find(({ _id }) => _id === chatId) ?? chats[0];
  const draft = useSettingsDraft({
    drafts: widgetDraftsAtom,
    onSave: useSaveWidgets(saved, chats),
    organizationId,
    saved,
  });
  const preview = useWidgetDraft({
    chat,
    facts,
    surface,
    values: draft.values,
  });
  const surfaceProps: SurfaceProps = {
    chat,
    chats,
    isReadOnly: !isAdmin,
    isSupportOn,
    onChooseChat: setChatId,
    onEdit: draft.set,
    onSelect: setSurface,
    surface,
    values: draft.values,
  };

  return (
    <PreviewPage
      bar={<WidgetsBar canSave={!hasInvalidChat(draft.values)} draft={draft} />}
      preview={
        <WidgetPreview
          draft={preview.draft}
          emptyReason={emptyReason(draft.values, {
            hasChat: Boolean(chat),
            surface,
          })}
          onInstallChange={preview.setInstall}
        />
      }
      previewLabel={PREVIEW_LABEL}
      title={TITLE}
    >
      {isAdmin ? null : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="change the widgets"
        />
      )}
      <SaveNotice draft={draft} />
      <SurfaceList {...surfaceProps} />
      <SurfaceOptions {...surfaceProps} />
    </PreviewPage>
  );
}

export function WidgetsPage() {
  const { isAdmin, orgSlug } = useProjectContext();
  const settings = useWidgetSettings();

  if (!settings) {
    return (
      <PreviewPage
        bar={<SectionBar isAdmin={isAdmin} orgSlug={orgSlug} />}
        preview={null}
        previewLabel={PREVIEW_LABEL}
        title={TITLE}
      >
        <div aria-busy="true" className="flex flex-col gap-6">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      </PreviewPage>
    );
  }
  return <WidgetsEditor {...settings} />;
}
