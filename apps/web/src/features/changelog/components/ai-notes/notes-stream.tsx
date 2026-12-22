"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { closeMarks } from "@/components/written/close-marks";
import { WrittenText } from "@/components/written/written-text";
import type { NotesPhase } from "@/features/changelog/lib/editor/release-notes";
import { PHASE_LABELS } from "@/features/changelog/lib/editor/release-notes";

interface NotesStreamProps {
  onCancel: () => void;
  progress: { phase: NotesPhase; text: string };
}

/** The notes while they are written. Nothing is saved before the end. */
export function NotesStream({ onCancel, progress }: NotesStreamProps) {
  return (
    <div className="flex flex-col gap-6 pt-3 sm:pt-5">
      <div className="bg-background sticky top-14 z-1 flex min-h-9 items-center gap-2">
        <Spinner size="xs" />
        <Text className="flex-1" role="status" size="label" tone="muted">
          {PHASE_LABELS[progress.phase]}
        </Text>
        <Button onClick={onCancel} variant="surface">
          Cancel
        </Button>
      </div>
      <WrittenText text={closeMarks(progress.text)} />
    </div>
  );
}
