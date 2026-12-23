"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { formatRelativeAge } from "@/components/list/relative-age-format";
import type { SaveState as State } from "@/features/changelog/hooks/editor/use-release-text";
import { useIsOnline } from "@/hooks/use-is-online";
import { useMinute } from "@/hooks/use-minute";

const savedText = (at: number, minute: number | null): string =>
  minute === null ? "Saved" : `Saved ${formatRelativeAge(at, minute).long}`;

interface SaveStateProps {
  onRetry: () => void;
  state: State;
}

/** What happened to the last thing typed. Quiet, until it has to be loud. */
export function SaveState({ onRetry, state }: SaveStateProps) {
  const isOnline = useIsOnline();
  const minute = useMinute();

  if (state.status === "failed") {
    return (
      <div className="flex items-center gap-1" role="alert">
        <Text size="label" title={state.message} tone="danger">
          Not saved
        </Text>
        <Button onClick={onRetry} size="xs" variant="ghost">
          Try again
        </Button>
      </div>
    );
  }
  if (state.status === "blank") {
    return (
      <Text className="max-md:hidden" size="label" tone="muted">
        Saves as you type
      </Text>
    );
  }
  if (state.status === "saving") {
    return (
      <Text role="status" size="label" tone={isOnline ? "muted" : "warning"}>
        {isOnline ? "Saving…" : "Offline. Keep this tab open."}
      </Text>
    );
  }
  return (
    <Text className="max-sm:sr-only" role="status" size="label" tone="muted">
      {savedText(state.at, minute)}
    </Text>
  );
}
