import { lazy, Suspense, useContext, useSyncExternalStore } from "react";
import { DEFAULT_API_URL } from "../client";
import { RefletContext } from "../react-context";
import { hasTeamActivation } from "../sessions/team/team-activation";
import type { FeedbackWidgetLabels, RefletFeedbackProps } from "./types";
import { DEFAULT_WIDGET_LABELS, DEFAULT_WIDGET_OFFSET } from "./types";
import { Annotator } from "./ui/annotator";
import { FloatingWidget } from "./ui/floating/floating-widget";
import type { WidgetLauncher } from "./ui/floating/use-widget-launcher";
import { useWidgetLauncher } from "./ui/floating/use-widget-launcher";
import {
  useHasDevtoolsOnPage,
  useOwnsDevtools,
  useOwnsTeamTools,
} from "./ui/page-ownership";
import { ElementPicker } from "./ui/picker/element-picker";
import { ShadowPortal } from "./ui/shadow-portal";
import type { WidgetState } from "./ui/use-widget-state";
import { useWidgetState } from "./ui/use-widget-state";

// Bundlers replace NODE_ENV to exclude devtools from production.
const DevtoolsLayer =
  process.env.NODE_ENV === "development"
    ? lazy(() =>
        import("../devtools/client/devtools-layer").then((module) => ({
          default: module.DevtoolsLayer,
        }))
      )
    : null;

const TeamLayer = lazy(() =>
  import("../sessions/team/team-layer").then((module) => ({
    default: module.TeamLayer,
  }))
);

const DEFAULT_APP_URL = "https://www.reflet.app";

const ignoreChanges = () => () => undefined;

/** Activation reads the URL and storage, which only exist in the browser: the server renders without team tools. */
function useShowsTeamTools(options: {
  hasWidget: boolean;
  props: RefletFeedbackProps;
  publicKey: string | null;
}): boolean {
  const { props, publicKey } = options;
  const hasDevtoolsOnPage = useHasDevtoolsOnPage();
  const isActivated = useSyncExternalStore(
    ignoreChanges,
    () =>
      typeof props.teamTools === "object" ||
      (props.teamTools !== false &&
        publicKey !== null &&
        hasTeamActivation(publicKey)),
    () => false
  );
  return useOwnsTeamTools(isActivated && !hasDevtoolsOnPage, options.hasWidget);
}

export function RefletFeedback(props: RefletFeedbackProps) {
  const state = useWidgetState(props);
  const launcher = useWidgetLauncher(state);
  const showsWidget = props.enabled !== false && !state.isDismissed;
  const ownsDevtools = useOwnsDevtools(
    props.devtools !== false && DevtoolsLayer !== null,
    showsWidget
  );
  const showsDevtools = ownsDevtools && DevtoolsLayer !== null;
  const showsTeamTools = useShowsTeamTools({
    hasWidget: showsWidget,
    props,
    publicKey: state.publicKey,
  });
  if (!(showsWidget || showsDevtools || showsTeamTools)) {
    return null;
  }
  return (
    <>
      {showsWidget && props.renderTrigger?.(launcher.triggerProps)}
      <ShadowPortal
        offset={props.offset ?? DEFAULT_WIDGET_OFFSET}
        primaryColor={props.primaryColor}
        theme={props.theme ?? "auto"}
      >
        {showsWidget && (
          <WidgetContents launcher={launcher} props={props} state={state} />
        )}
        {showsDevtools && (
          <Suspense fallback={null}>
            <DevtoolsLayer
              isWidgetOpen={showsWidget && state.isOpen}
              position={props.position ?? "bottom-right"}
              publicKey={state.publicKey}
            />
          </Suspense>
        )}
        {showsTeamTools && (
          <TeamTools props={props} publicKey={state.publicKey} />
        )}
      </ShadowPortal>
    </>
  );
}

function TeamTools({
  props,
  publicKey,
}: {
  props: RefletFeedbackProps;
  publicKey: string | null;
}) {
  const context = useContext(RefletContext);
  const position = props.position ?? "bottom-right";
  if (typeof props.teamTools === "object") {
    return (
      <Suspense fallback={null}>
        <TeamLayer bridge={props.teamTools} position={position} />
      </Suspense>
    );
  }
  if (publicKey === null) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <TeamLayer
        connection={{
          apiUrl: props.baseUrl ?? context?.baseUrl ?? DEFAULT_API_URL,
          appUrl: props.appUrl ?? DEFAULT_APP_URL,
          publicKey,
        }}
        position={position}
      />
    </Suspense>
  );
}

function WidgetContents({
  launcher,
  props,
  state,
}: {
  launcher: WidgetLauncher;
  props: RefletFeedbackProps;
  state: WidgetState;
}) {
  const labels = { ...DEFAULT_WIDGET_LABELS, ...props.labels };
  return (
    <>
      <div
        aria-hidden="true"
        className="capture-halo"
        data-active={state.isCapturing}
      />
      <FloatingWidget
        config={{
          hotkey: props.hotkey ?? null,
          labels,
          position: props.position ?? "bottom-right",
        }}
        launcher={{ ...launcher, custom: Boolean(props.renderTrigger) }}
        state={state}
      />
      <WidgetAnnotation labels={labels} state={state} />
      {state.isOpen && state.step === "picking" && (
        <ElementPicker
          labels={labels}
          onCancel={() => state.setStep("compose")}
          onPick={state.selectElement}
        />
      )}
    </>
  );
}

function WidgetAnnotation({
  labels,
  state,
}: {
  labels: FeedbackWidgetLabels;
  state: WidgetState;
}) {
  const screenshot = state.activeScreenshot;
  const annotating =
    state.isOpen && state.step === "annotate" && screenshot !== null;
  if (!(annotating && screenshot)) {
    return null;
  }
  const retake = () => {
    state.setStep("compose");
    state.retakeCapture(screenshot.id);
  };
  return (
    <Annotator
      capture={screenshot.image}
      editor={{
        annotations: state.annotations,
        onChange: state.setAnnotations,
        onDone: () => state.setStep("compose"),
        onRetake: screenshot.selection ? undefined : retake,
        trigger: state.annotationTrigger?.thumbnail,
      }}
      labels={labels}
      note={
        screenshot.selection && {
          comment: screenshot.selection.comment ?? "",
          onChange: (comment) =>
            state.setSelectionComment(screenshot.id, comment),
        }
      }
    />
  );
}
