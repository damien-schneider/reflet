import type { WidgetState } from "../use-widget-state";
import { Attachments } from "./attachments";
import { ComposerActions } from "./composer-actions";
import { PendingAttachments } from "./pending-attachments";
import { SendButton } from "./send-button";

/** Write, show, send. Once the text is saved and only screenshots are missing, just those are left to send. */
export function ComposeStep({
  onClose,
  state,
}: {
  onClose: () => void;
  state: WidgetState;
}) {
  const { labels } = state.settings;
  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        state.requestSubmit();
      }}
    >
      {state.hasPendingAttachments ? (
        <PendingAttachments
          onClose={() => {
            state.acceptPartialReport();
            onClose();
          }}
          state={state}
        />
      ) : (
        <>
          <ReportFields state={state} />
          <SendButton isBusy={state.isSubmitting} isDisabled={!state.canSubmit}>
            {state.isSubmitting ? labels.sending : labels.submit}
          </SendButton>
        </>
      )}
    </form>
  );
}

function ReportFields({ state }: { state: WidgetState }) {
  const { allowScreenshots, labels } = state.settings;
  return (
    <>
      <textarea
        aria-label={labels.descriptionPlaceholder}
        className="field message"
        disabled={state.isEditingDisabled}
        maxLength={4000}
        onChange={(event) => state.setMessage(event.target.value)}
        placeholder={labels.descriptionPlaceholder}
        value={state.message}
      />
      {allowScreenshots && <Attachments state={state} />}
      <ComposerActions state={state} />
      <div aria-hidden="true" className="hp">
        <input
          autoComplete="off"
          name="company-website"
          onChange={(event) => state.setHoneypot(event.target.value)}
          tabIndex={-1}
          value={state.honeypot}
        />
      </div>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
    </>
  );
}
