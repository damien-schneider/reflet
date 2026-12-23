import { useEffect, useRef } from "react";
import type { FeedbackWidgetLabels } from "../../types";
import type { WidgetState } from "../use-widget-state";
import { EmailField } from "./email-field";

/** Only for someone the app has not identified: without an address nobody can answer them. */
export function EmailStep({
  labels,
  state,
}: {
  labels: FeedbackWidgetLabels;
  state: WidgetState;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  return (
    <form
      className="email-step"
      onSubmit={(event) => {
        event.preventDefault();
        state.submit();
      }}
    >
      <p>{labels.emailPromptBody}</p>
      <EmailField inputRef={inputRef} labels={labels} state={state} />
      <div className="stack">
        <button className="button wide" type="submit">
          {labels.submit}
        </button>
        <button
          className="button quiet wide"
          onClick={() => {
            state.setEmail("");
            state.submitWithoutEmail();
          }}
          type="button"
        >
          {labels.sendWithoutEmail}
        </button>
      </div>
    </form>
  );
}
