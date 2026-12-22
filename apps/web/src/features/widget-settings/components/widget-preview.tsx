"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { TextMenu } from "@/components/list/text-menu";
import { usePublishDraft } from "@/components/preview/preview-bridge";
import { PreviewFrame } from "@/components/preview/preview-frame";
import type {
  WidgetDraft,
  WidgetInstall,
} from "@/features/widget-settings/lib/widget-draft";

const INSTALLS = [
  { label: "React widget", value: "react" },
  { label: "Script tag widget", value: "script" },
] as const satisfies readonly { label: string; value: WidgetInstall }[];

const WIDGET_NAMES: Record<WidgetDraft["kind"], string> = {
  changelog: "What’s new",
  chat: "Support chat",
  feedback: "Script tag widget",
};

interface WidgetPreviewProps {
  draft: WidgetDraft;
  /** Said over the page when there is no widget on it. */
  emptyReason?: string;
  onInstallChange?: (install: WidgetInstall) => void;
}

/** The real widget on a page of its own. Nothing sent here is saved. */
export function WidgetPreview({
  draft,
  emptyReason,
  onInstallChange,
}: WidgetPreviewProps) {
  usePublishDraft("widget", draft);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-5 lg:px-8 lg:pt-6 lg:pb-8">
      <div className="flex min-h-8 items-center justify-between gap-4">
        {draft.kind === "feedback" && onInstallChange ? (
          <TextMenu
            align="start"
            className="-ms-2"
            label="Preview the"
            onValueChange={onInstallChange}
            options={INSTALLS}
            value={draft.install}
          />
        ) : (
          <Text weight="medium">{WIDGET_NAMES[draft.kind]}</Text>
        )}
        <Text className="text-end" size="label" tone="muted">
          {emptyReason ?? "Try it. Nothing you send here is saved."}
        </Text>
      </div>
      <PreviewFrame
        className="w-full flex-1"
        src="/widget-preview"
        title="Your widget with these settings"
      />
    </div>
  );
}
