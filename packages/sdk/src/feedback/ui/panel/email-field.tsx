import type { Ref } from "react";
import { useId, useState } from "react";
import { CONTACT_EMAIL_PATTERN } from "../../core/submission/contact-email";
import type { FeedbackWidgetLabels } from "../../types";
import type { WidgetState } from "../use-widget-state";

/** The address the team can answer to. The browser says when it is not one, in our words. */
export function EmailField({
  inputRef,
  labels,
  onInvalid,
  state,
}: {
  inputRef?: Ref<HTMLInputElement>;
  labels: FeedbackWidgetLabels;
  onInvalid?: (input: HTMLInputElement) => void;
  state: WidgetState;
}) {
  const id = useId();
  const [isInvalid, setIsInvalid] = useState(false);
  return (
    <div className="email-field">
      <label className="label" htmlFor={id}>
        {labels.emailLabel}
      </label>
      <input
        aria-describedby={isInvalid ? `${id}-error` : undefined}
        aria-invalid={isInvalid}
        autoComplete="email"
        className="field"
        disabled={state.isEditingDisabled}
        id={id}
        onChange={(event) => {
          setIsInvalid(false);
          state.setEmail(event.target.value);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setIsInvalid(true);
          onInvalid?.(event.currentTarget);
        }}
        pattern={CONTACT_EMAIL_PATTERN}
        placeholder={labels.emailPlaceholder}
        ref={inputRef}
        type="email"
        value={state.email}
      />
      {isInvalid && (
        <p className="error" id={`${id}-error`} role="alert">
          {labels.emailInvalid}
        </p>
      )}
    </div>
  );
}
