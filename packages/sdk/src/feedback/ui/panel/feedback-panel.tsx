import { useEffect, useRef } from "react";
import { PoweredByReflet } from "../../../reflet-mark";
import type { WidgetStep } from "../../types";
import { ComposeStep } from "../composer/compose-step";
import type { WidgetState } from "../use-widget-state";
import { EmailStep } from "./email-step";
import type { PanelControls } from "./panel-head";
import { PanelHead } from "./panel-head";
import { SentStep } from "./sent-step";

const usesFinger = () =>
  window.matchMedia?.("(pointer: coarse)").matches ?? false;

/**
 * Ready to type as soon as the panel opens. Not on a phone, where the keyboard
 * would cover the page the reporter is about to describe.
 */
function usePanelFocus(step: WidgetStep) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    if (step === "success") {
      panel?.focus({ preventScroll: true });
    }
    if (step === "compose") {
      const message = usesFinger() ? null : panel?.querySelector("textarea");
      (message ?? panel)?.focus({ preventScroll: true });
    }
  }, [step]);
  return panelRef;
}

export function FeedbackPanel({
  controls,
  state,
}: {
  controls: PanelControls;
  state: WidgetState;
}) {
  const { settings, step } = state;
  const { labels } = settings;
  const panelRef = usePanelFocus(step);
  const isAskingEmail = step === "email";
  const title = isAskingEmail ? labels.emailPromptTitle : labels.title;

  return (
    <section
      aria-label={step === "success" ? labels.successTitle : title}
      className="panel raised"
      ref={panelRef}
      tabIndex={-1}
    >
      <PanelHead
        controls={controls}
        labels={labels}
        onBack={isAskingEmail ? () => state.setStep("compose") : undefined}
        title={title}
        workspace={settings.workspace}
      />
      <PanelBody controls={controls} state={state} />
      {!settings.hideBranding && <PoweredByReflet />}
    </section>
  );
}

function PanelBody({
  controls,
  state,
}: {
  controls: PanelControls;
  state: WidgetState;
}) {
  const { labels, needsSignIn } = state.settings;
  if (needsSignIn) {
    return (
      <div className="moment">
        <h3>{labels.signInTitle}</h3>
        <p>{labels.signInBody}</p>
      </div>
    );
  }
  if (state.step === "success") {
    return <SentStep onClose={controls.close} state={state} />;
  }
  if (state.step === "email") {
    return <EmailStep labels={labels} state={state} />;
  }
  return <ComposeStep onClose={controls.close} state={state} />;
}
