import { useEffect, useId, useRef } from "react";
import { CONTACT_EMAIL_PATTERN } from "../feedback/core/submission/contact-email";
import type { FeedbackDialogLabels } from "../react-feedback-dialog-types";
import type { FeedbackDialogState } from "./use-feedback-dialog";
import type { FeedbackDraft } from "./use-feedback-draft";

type Labels = Required<FeedbackDialogLabels>;

function TitleField({
  draft,
  onEdit,
  placeholder,
}: {
  draft: FeedbackDraft;
  onEdit: () => void;
  placeholder: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  return (
    <input
      aria-label="Feedback title"
      autoComplete="off"
      className="field"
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
  );
}

function EmailField({
  draft,
  labels,
}: {
  draft: FeedbackDraft;
  labels: Labels;
}) {
  const id = useId();
  return (
    <div className="email">
      <label className="label" htmlFor={id}>
        {labels.emailLabel}
      </label>
      <input
        aria-describedby={`${id}-hint`}
        autoComplete="email"
        className="field"
        id={id}
        onChange={(e) => draft.setEmail(e.target.value)}
        pattern={CONTACT_EMAIL_PATTERN}
        placeholder={labels.emailPlaceholder}
        title={labels.emailPlaceholder}
        type="email"
        value={draft.email}
      />
      <p className="hint" id={`${id}-hint`}>
        {labels.emailHint}
      </p>
    </div>
  );
}

function HoneypotField({ draft }: { draft: FeedbackDraft }) {
  return (
    <div aria-hidden="true" className="trap">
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
    <div className="actions">
      <button className="button quiet" onClick={onCancel} type="button">
        {labels.cancel}
      </button>
      <button
        aria-busy={isSubmitting}
        className="button"
        disabled={!canSubmit}
        type="submit"
      >
        {isSubmitting && <span className="spinner" />}
        {labels.submit}
      </button>
    </div>
  );
}

export function FeedbackForm({ dialog }: { dialog: FeedbackDialogState }) {
  const { draft, labels, submission } = dialog;
  const { error, isSubmitting } = submission;
  return (
    <form className="form" onSubmit={submission.submit}>
      <TitleField
        draft={draft}
        onEdit={submission.clearError}
        placeholder={labels.titlePlaceholder}
      />
      <textarea
        aria-label="Feedback description"
        className="field"
        maxLength={2000}
        onChange={(e) => draft.setDescription(e.target.value)}
        placeholder={labels.descriptionPlaceholder}
        rows={4}
        value={draft.description}
      />
      {dialog.isAnonymous && <EmailField draft={draft} labels={labels} />}
      <HoneypotField draft={draft} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <FormActions
        canSubmit={!isSubmitting && draft.title.trim() !== ""}
        isSubmitting={isSubmitting}
        labels={labels}
        onCancel={dialog.close}
      />
    </form>
  );
}
