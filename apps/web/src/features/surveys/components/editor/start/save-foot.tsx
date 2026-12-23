"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";

/**
 * Questions save as you type. When a survey shows is saved on purpose, because
 * a half-typed address or number would reach people at once. How it went is
 * said here: a toast would lie on these very buttons.
 */
export function SaveFoot({ settings }: { settings: SettingsForm }) {
  const { error, isDirty, isSaved, isSaving, notice, reset, save } = settings;
  if (!(isDirty || isSaved)) {
    return null;
  }
  const isWrong = error !== null || notice.isBlocking;
  return (
    <div className="border-line flex flex-col gap-3 border-t px-5 py-4">
      <Text
        as="p"
        className="text-pretty"
        role="status"
        size="label"
        tone={isWrong ? "danger" : "muted"}
      >
        {isSaved ? (
          <>
            <Check
              aria-hidden="true"
              className="text-brand-text me-1.5 inline size-4 align-text-bottom"
            />
            Saved
          </>
        ) : (
          (error ?? notice.text)
        )}
      </Text>
      <div className="flex items-center gap-2">
        <Button
          disabled={isSaving || isSaved || notice.isBlocking}
          focusableWhenDisabled
          onClick={save}
          variant="solid"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
        {isDirty ? (
          <Button
            disabled={isSaving}
            focusableWhenDisabled
            onClick={reset}
            variant="ghost"
          >
            Undo changes
          </Button>
        ) : null}
      </div>
    </div>
  );
}
