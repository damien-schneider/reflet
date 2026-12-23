"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import { useEffect, useEffectEvent } from "react";
import {
  SAVE_BUTTON_ID,
  useFocusOnSave,
} from "@/features/project/components/save/use-focus-on-save";
import { useLeaveGuard } from "@/features/project/hooks/use-leave-guard";
import type { SettingsDraft } from "@/features/project/hooks/use-settings-draft";

function useSaveShortcut(onSave: () => void) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.key.toLowerCase() === "s" &&
      (event.metaKey || event.ctrlKey) &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      onSave();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}

interface SaveActionsProps {
  /** False while a field holds something that cannot be saved. */
  canSave?: boolean;
  draft: Pick<
    SettingsDraft<object>,
    "discard" | "isDirty" | "isSending" | "name" | "save" | "status"
  >;
}

/** Discard and Save changes, for the bar of a settings page. */
export function SaveActions({ canSave = true, draft }: SaveActionsProps) {
  const isSaving = draft.status === "saving";
  const isReady = canSave && draft.isDirty && !isSaving;
  const place = useFocusOnSave();

  const handleSave = () => {
    if (isReady) {
      draft.save();
    }
  };

  useSaveShortcut(handleSave);
  useLeaveGuard(draft);

  return (
    <>
      <div className="px-2" role="status">
        {draft.status === "saved" && !draft.isDirty ? (
          <Text
            as="span"
            className="flex items-center gap-1.5"
            size="label"
            tone="muted"
          >
            <Check aria-hidden="true" className="text-brand-text size-4" />
            Saved
          </Text>
        ) : null}
      </div>
      <div className="contents" {...place}>
        {draft.isDirty && !isSaving ? (
          <Button onClick={draft.discard} variant="ghost">
            Discard
          </Button>
        ) : null}
      </div>
      <Button
        aria-keyshortcuts="Meta+S Control+S"
        disabled={!isReady}
        focusableWhenDisabled
        id={SAVE_BUTTON_ID}
        onClick={handleSave}
        variant="solid"
      >
        {isSaving ? <Spinner aria-hidden="true" size="xs" /> : null}
        {isSaving ? "Saving…" : "Save changes"}
      </Button>
    </>
  );
}
