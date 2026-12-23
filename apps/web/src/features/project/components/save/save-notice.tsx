import { Button } from "@ctrl-ui/react/ui/button";
import { Notice } from "@/components/state/notice";
import { useFocusOnSave } from "@/features/project/components/save/use-focus-on-save";
import type { SettingsDraft } from "@/features/project/hooks/use-settings-draft";

interface SaveNoticeProps {
  draft: Pick<SettingsDraft<object>, "error" | "save">;
}

/** A save that failed keeps every edit and says why. */
export function SaveNotice({ draft }: SaveNoticeProps) {
  const place = useFocusOnSave();
  if (!draft.error) {
    return null;
  }
  const reason = draft.error.endsWith(".") ? draft.error : `${draft.error}.`;
  return (
    <div className="contents" {...place}>
      <Notice
        action={
          <Button onClick={draft.save} variant="surface">
            Try again
          </Button>
        }
        tone="error"
      >
        {reason} Your changes are still here.
      </Notice>
    </div>
  );
}
