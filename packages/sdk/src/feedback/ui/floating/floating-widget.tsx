import { Launcher } from "../launcher";
import { FeedbackPanel } from "../panel/feedback-panel";
import { SelectionOutline } from "../selection-outline";
import type { WidgetState } from "../use-widget-state";
import { useFloatingPosition } from "./position/use-floating-position";
import { useFloatingWidgetKeyboard } from "./use-floating-widget-keyboard";
import type { WidgetLauncher } from "./use-widget-launcher";

interface FloatingWidgetProps {
  hotkey: string | null;
  launcher: WidgetLauncher & { custom: boolean };
  state: WidgetState;
}

export function FloatingWidget({
  hotkey,
  launcher,
  state,
}: FloatingWidgetProps) {
  const { isSettling, position } = state.settings;
  const showPanel = state.isOpen && !launcher.minimized;
  const floating = useFloatingPosition(position, showPanel);

  useFloatingWidgetKeyboard({
    anchorRef: floating.rootRef,
    hotkey,
    launcher,
    showPanel,
    state,
  });

  return (
    <div
      className="root"
      data-editing={
        state.isOpen && (state.step === "picking" || state.step === "annotate")
      }
      data-moved={Boolean(floating.position)}
      data-position={position}
      data-settling={isSettling && !state.isOpen}
      ref={floating.rootRef}
    >
      <style>{floating.styles}</style>
      {showPanel ? (
        <FloatingPanel
          handleProps={floating.handleProps}
          launcher={launcher}
          state={state}
        />
      ) : (
        <WaitingLauncher launcher={launcher} state={state} />
      )}
    </div>
  );
}

function FloatingPanel({
  handleProps,
  launcher,
  state,
}: {
  handleProps: ReturnType<typeof useFloatingPosition>["handleProps"];
  launcher: WidgetLauncher;
  state: WidgetState;
}) {
  return (
    <>
      {state.step === "compose" &&
        state.screenshots.map(({ id, selectedNode }) =>
          selectedNode ? (
            <SelectionOutline key={id} node={selectedNode} />
          ) : null
        )}
      <FeedbackPanel
        controls={{
          close: launcher.close,
          handleProps,
          leave: launcher.leave,
          minimize: launcher.minimize,
        }}
        state={state}
      />
    </>
  );
}

/** A team can take the launcher away. A draft that waits still needs one to come back. */
function WaitingLauncher({
  launcher,
  state,
}: Omit<FloatingWidgetProps, "hotkey">) {
  const { labels, launcher: shape } = state.settings;
  if (launcher.custom || (shape === "hidden" && !state.isOpen)) {
    return null;
  }
  const waiting =
    state.step === "success" ? labels.successTitle : labels.resume;
  return (
    <Launcher
      buttonRef={launcher.triggerProps.ref}
      label={state.isOpen ? waiting : labels.trigger}
      onClick={launcher.triggerProps.onClick}
      shape={state.isOpen || shape === "hidden" ? "icon_text" : shape}
    />
  );
}
