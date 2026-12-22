"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";

/**
 * Questions save as you type. When a survey shows is saved on purpose, because
 * a half-typed address or number would reach people at once.
 */
export function SaveFoot({ settings }: { settings: SettingsForm }) {
  const { isDirty, isSaving, notice, reset, save } = settings;
  if (!isDirty) {
    return null;
  }
  return (
    <div className="border-line flex flex-col gap-3 border-t px-5 py-4">
      <Text
        as="p"
        className="text-pretty"
        role="status"
        size="label"
        tone={notice.isBlocking ? "danger" : "muted"}
      >
        {notice.text}
      </Text>
      <div className="flex items-center gap-2">
        <Button
          disabled={isSaving || notice.isBlocking}
          onClick={save}
          variant="solid"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
        <Button disabled={isSaving} onClick={reset} variant="ghost">
          Undo changes
        </Button>
      </div>
    </div>
  );
}
