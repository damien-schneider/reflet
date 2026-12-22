import { CameraIcon, TargetIcon } from "../icons";
import type { WidgetState } from "../use-widget-state";
import { ComposerOptions } from "./options";

/** What can be added to the message, in words. */
export function ComposerActions({ state }: { state: WidgetState }) {
  const { allowScreenshots, labels } = state.settings;
  const isDisabled = state.isCapturing || state.isEditingDisabled;
  return (
    <div className="composer-actions">
      {allowScreenshots && (
        <div className="add-actions">
          <button
            className="add-action"
            disabled={isDisabled}
            onClick={() => state.setStep("picking")}
            type="button"
          >
            <TargetIcon />
            {labels.pickElement}
          </button>
          <button
            className="add-action"
            disabled={isDisabled}
            onClick={state.takeCapture}
            type="button"
          >
            <CameraIcon />
            {labels.attachScreenshot}
          </button>
        </div>
      )}
      <ComposerOptions state={state} />
    </div>
  );
}
