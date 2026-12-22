import type { RefObject } from "react";
import type { FeedbackDialogLabels } from "../react-feedback-dialog-types";
import type { FeedbackDialogState } from "./use-feedback-dialog";
import type { FeedbackDraft } from "./use-feedback-draft";

type Labels = Required<FeedbackDialogLabels>;

function TitleField({
  draft,
  inputRef,
  onEdit,
  placeholder,
}: {
  draft: FeedbackDraft;
  inputRef: RefObject<HTMLInputElement | null>;
  onEdit: () => void;
  placeholder: string;
}) {
  return (
    <div className="reflet-field">
      <input
        aria-label="Feedback title"
        autoComplete="off"
        className="reflet-input"
        maxLength={100}
        onChange={(e) => {
          draft.setTitle(e.target.value);
          onEdit();
        }}
        placeholder={placeholder}
        ref={inputRef}
        required
        type="text"
        value={draft.title}
      />
    </div>
  );
}

function EmailField({
  draft,
  labels,
}: {
  draft: FeedbackDraft;
  labels: Labels;
}) {
  return (
    <div className="reflet-field">
      <label className="reflet-label" htmlFor="reflet-email">
        {labels.emailLabel}
      </label>
      <input
        autoComplete="email"
        className="reflet-input"
        id="reflet-email"
        onChange={(e) => draft.setEmail(e.target.value)}
        placeholder={labels.emailPlaceholder}
        type="email"
        value={draft.email}
      />
    </div>
  );
}

function HoneypotField({ draft }: { draft: FeedbackDraft }) {
  return (
    <div aria-hidden="true" className="reflet-hp">
      <input
        autoComplete="off"
        name="website"
        onChange={(e) => draft.setHoneypot(e.target.value)}
        tabIndex={-1}
        type="text"
        value={draft.honeypot}
      />
    </div>
  );
}

function FormActions({
  canSubmit,
  isSubmitting,
  labels,
  onCancel,
}: {
  canSubmit: boolean;
  isSubmitting: boolean;
  labels: Labels;
  onCancel: () => void;
}) {
  return (
    <div className="reflet-footer">
      <button
        className="reflet-btn reflet-btn-secondary"
        onClick={onCancel}
        type="button"
      >
        {labels.cancel}
      </button>
      <button
        className="reflet-btn reflet-btn-primary"
        disabled={!canSubmit}
        type="submit"
      >
        {isSubmitting ? <span className="reflet-spinner" /> : labels.submit}
      </button>
    </div>
  );
}

export function FeedbackForm({ dialog }: { dialog: FeedbackDialogState }) {
  const { draft, labels, submission } = dialog;
  const { error, isSubmitting } = submission;
  return (
    <form className="reflet-form" onSubmit={submission.submit}>
      <TitleField
        draft={draft}
        inputRef={dialog.titleInputRef}
        onEdit={submission.clearError}
        placeholder={labels.titlePlaceholder}
      />
      <div className="reflet-field">
        <textarea
          aria-label="Feedback description"
          className="reflet-textarea"
          maxLength={2000}
          onChange={(e) => draft.setDescription(e.target.value)}
          placeholder={labels.descriptionPlaceholder}
          rows={3}
          value={draft.description}
        />
      </div>
      {dialog.isAnonymous && <EmailField draft={draft} labels={labels} />}
      <HoneypotField draft={draft} />
      {error && <p className="reflet-error-msg">{error}</p>}
      <FormActions
        canSubmit={!isSubmitting && draft.title.trim() !== ""}
        isSubmitting={isSubmitting}
        labels={labels}
        onCancel={dialog.close}
      />
    </form>
  );
}
