import type { Workspace } from "@reflet/widget-core/api/workspace";
import { initialOf, isPicture } from "@reflet/widget-core/text/names";
import type { ComponentProps } from "react";
import type { FeedbackWidgetLabels } from "../../types";
import { ArrowLeftIcon, CloseIcon, MinusIcon } from "../icons";

export interface PanelControls {
  /** Closes for good, once there is nothing left to keep. */
  close: () => void;
  handleProps: Partial<ComponentProps<"button">>;
  /** Closes, and keeps a draft for later. */
  leave: () => void;
  minimize: () => void;
}

/** Whose panel this is. A private workspace keeps its name to itself. */
function WorkspaceMark({ workspace }: { workspace: Workspace | null }) {
  if (!workspace) {
    return null;
  }
  return isPicture(workspace.logo) ? (
    <img alt="" className="logo" height={24} src={workspace.logo} width={24} />
  ) : (
    <span aria-hidden="true" className="logo">
      {initialOf(workspace.name)}
    </span>
  );
}

/** The whole head is the handle: grab it anywhere to move the panel, or focus it and use the arrow keys. */
export function PanelHead({
  controls,
  labels,
  onBack,
  title,
  workspace,
}: {
  controls: PanelControls;
  labels: FeedbackWidgetLabels;
  onBack?: () => void;
  title: string;
  workspace: Workspace | null;
}) {
  return (
    <header className="panel-head">
      <button
        aria-label={labels.moveFeedback}
        className="drag-handle"
        title={labels.moveFeedback}
        type="button"
        {...controls.handleProps}
      />
      {onBack ? (
        <button
          aria-label={labels.back}
          className="icon-btn"
          onClick={onBack}
          title={labels.back}
          type="button"
        >
          <ArrowLeftIcon />
        </button>
      ) : (
        <WorkspaceMark workspace={workspace} />
      )}
      <h2>{title}</h2>
      <button
        aria-label={labels.minimize}
        className="icon-btn"
        onClick={controls.minimize}
        title={labels.minimize}
        type="button"
      >
        <MinusIcon />
      </button>
      <button
        aria-label={labels.close}
        className="icon-btn"
        onClick={controls.leave}
        title={labels.close}
        type="button"
      >
        <CloseIcon />
      </button>
    </header>
  );
}
