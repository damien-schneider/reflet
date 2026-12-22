import { ImageOffIcon } from "../icons";
import type { WidgetState } from "../use-widget-state";
import { Attachments } from "./attachments";
import { SendButton } from "./send-button";

/** The text went through and some screenshots did not. Nothing is lost, and nothing has to be sent twice. */
export function PendingAttachments({
  onClose,
  state,
}: {
  onClose: () => void;
  state: WidgetState;
}) {
  const { labels } = state.settings;
  return (
    <>
      <div
        className="pending-notice"
        role={state.isSubmitting ? undefined : "alert"}
      >
        <ImageOffIcon />
        <p>{labels.attachmentUploadFailed}</p>
      </div>
      <Attachments
        drafts={state.screenshots.filter(({ id }) => state.isPendingUpload(id))}
        state={state}
      />
      <div className="stack">
        <SendButton isBusy={state.isSubmitting}>
          {state.isSubmitting ? labels.sending : labels.retryAttachments}
        </SendButton>
        <button
          className="button quiet wide"
          disabled={state.isSubmitting}
          onClick={onClose}
          type="button"
        >
          {labels.closeAnyway}
        </button>
      </div>
    </>
  );
}
