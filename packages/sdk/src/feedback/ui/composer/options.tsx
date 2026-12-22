import { REFLET_SITE } from "@reflet/widget-core/icons/brand-paths";
import { SDK_VERSION } from "../../types";
import { useDetailsPopover } from "../floating/use-details-popover";
import { MoreIcon } from "../icons";
import { EmailField } from "../panel/email-field";
import type { WidgetState } from "../use-widget-state";

export function ComposerOptions({ state }: { state: WidgetState }) {
  const { labels } = state.settings;
  const popover = useDetailsPopover();
  return (
    <details className="composer-options" {...popover.detailsProps}>
      <summary
        aria-label={labels.moreOptions}
        className="icon-btn"
        {...popover.summaryProps}
        title={labels.moreOptions}
      >
        <MoreIcon />
      </summary>
      <div className="options-popover raised">
        {state.isAnonymous && (
          <EmailField
            labels={labels}
            onInvalid={(input) => {
              popover.show();
              requestAnimationFrame(() => input.focus());
            }}
            state={state}
          />
        )}
        <button
          className="menu-item discard-action"
          disabled={state.isSubmitting}
          onClick={state.close}
          type="button"
        >
          {state.hasDraft ? labels.discard : labels.cancel}
        </button>
        {state.canDismiss && (
          <button
            className="menu-item dismiss-btn"
            disabled={state.isSubmitting}
            onClick={state.dismiss}
            type="button"
          >
            {labels.dismissForDays.replace(
              "{days}",
              String(state.dismissForDays)
            )}
          </button>
        )}
        <a
          className="version-info"
          href={REFLET_SITE}
          rel="noopener noreferrer"
          target="_blank"
        >
          Reflet SDK {SDK_VERSION}
        </a>
      </div>
    </details>
  );
}
