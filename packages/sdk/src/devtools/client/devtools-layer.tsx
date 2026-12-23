import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import type { RefletFeedbackProps } from "../../feedback/types";
import { SelectionOutline } from "../../feedback/ui/selection-outline";
import { RecordingLayer } from "../../sessions/ui/recording/recording-layer";
import { SESSIONS_STYLES } from "../../sessions/ui/sessions-styles";
import { inspectedNode, useCodeLookup } from "./code/use-code-lookup";
import type { SheetTab } from "./devtools-bar";
import { DevtoolsBar, DevtoolsBarButtons, SHEET_TABS } from "./devtools-bar";
import { DEVTOOLS_STYLES } from "./devtools-styles";
import { usePageHighlight } from "./find-on-page";
import { LiveControls, LivePicker } from "./live/live-controls";
import { useLiveLink } from "./live/use-live-link";
import { NotePicker } from "./notes/note-picker";
import { unsentNoteCount } from "./notes/store/note-store";
import { Notices } from "./notices";
import { NotePins } from "./pins/note-pins";
import { SessionsScope } from "./sessions/devtools-sessions";
import { LayerSheet } from "./sheet/layer-sheet";
import { FIRST_SHEET_TAB, useSheetTab } from "./sheet/use-sheet-tab";
import type { DevtoolsData } from "./use-devtools-data";
import { useDevtoolsData } from "./use-devtools-data";

/** Pointing for Reflet Live, which ends with the recording it points into. */
function useLivePointing(isRecording: boolean) {
  const [isPointing, setIsPointing] = useState(false);
  if (isPointing && !isRecording) {
    setIsPointing(false);
  }
  const start = useCallback(() => setIsPointing(true), []);
  const stop = useCallback(() => setIsPointing(false), []);
  return { isPointing, start, stop };
}

export function DevtoolsLayer({
  isWidgetOpen,
  position,
  publicKey,
}: {
  isWidgetOpen: boolean;
  position: NonNullable<RefletFeedbackProps["position"]>;
  publicKey: string | null;
}) {
  const data = useDevtoolsData(publicKey);
  const { notes, sessions } = data;
  const live = useLiveLink(data.route.kind === "ready");
  const livePointing = useLivePointing(live.status.state === "recording");
  const [isPicking, setIsPicking] = useState(false);
  const startPick = useCallback(() => setIsPicking(true), []);
  const stopPick = useCallback(() => setIsPicking(false), []);
  const sheet = useSheetTab();
  const code = useCodeLookup(sheet.select);
  const isRecessed = isWidgetOpen || isPicking || livePointing.isPointing;

  return (
    <SessionsScope sessions={sessions}>
      <div
        className="dt"
        data-recessed={isRecessed}
        data-sheet-open={sheet.openTab !== null}
      >
        <style>{`${DEVTOOLS_STYLES}${SESSIONS_STYLES}`}</style>
        <NotePins
          isVisible={!isRecessed}
          notes={notes}
          onOpenCode={code.openCode}
        />
        <BarAndSheet
          code={code}
          data={data}
          onPick={startPick}
          position={position}
          sheet={sheet}
        >
          <LiveControls live={live} onPointAt={livePointing.start} />
        </BarAndSheet>
        <Notices />
        {sessions.state.kind === "ready" && (
          <RecordingLayer
            onFinished={(target) => {
              sessions.navigation.go({ target, view: "review" });
              sheet.select("sessions");
            }}
          />
        )}
        {isPicking && (
          <CodeAndNotePicker
            canReadSource={data.route.kind === "ready"}
            inspectElement={code.inspectElement}
            onDone={stopPick}
          />
        )}
        {livePointing.isPointing && (
          <LivePicker onDone={livePointing.stop} select={live.select} />
        )}
      </div>
    </SessionsScope>
  );
}

/** The bar and the sheet it opens. What the sheet talks about is outlined on the page. */
function BarAndSheet({
  children,
  code,
  data,
  onPick,
  position,
  sheet,
}: {
  children: ReactNode;
  code: ReturnType<typeof useCodeLookup>;
  data: DevtoolsData;
  onPick: () => void;
  position: NonNullable<RefletFeedbackProps["position"]>;
  sheet: ReturnType<typeof useSheetTab>;
}) {
  const { codeLookup } = code;
  const { lastTab, openTab, select } = sheet;
  const { clearHighlight, highlighted, showSelector } = usePageHighlight();
  const side = position.endsWith("right") ? "right" : "left";
  const tabs = SHEET_TABS.filter((tab) => tab !== "code" || codeLookup);
  const openPanel = (tab: SheetTab | null) =>
    select(tab ?? (tabs.includes(lastTab) ? lastTab : FIRST_SHEET_TAB));

  return (
    <>
      {openTab && (
        <LayerSheet
          code={code}
          data={data}
          onClose={() => {
            sheet.close();
            clearHighlight();
          }}
          onPick={onPick}
          onSelectTab={select}
          onShowSelector={showSelector}
          openTab={openTab}
          side={side}
          tabs={tabs}
        />
      )}
      <DevtoolsBar
        edge={position.startsWith("top") ? "top" : "bottom"}
        side={side}
      >
        <DevtoolsBarButtons
          canOpenCode
          onOpen={openPanel}
          onPick={onPick}
          unsentNoteCount={unsentNoteCount(data.notes)}
        />
        {children}
      </DevtoolsBar>
      {openTab && (
        <SelectionOutline
          node={
            (openTab === "code" && inspectedNode(codeLookup)) || highlighted
          }
        />
      )}
    </>
  );
}

function CodeAndNotePicker({
  canReadSource,
  inspectElement,
  onDone,
}: {
  canReadSource: boolean;
  inspectElement: (element: Element) => void;
  onDone: () => void;
}) {
  const inspect = useMemo(
    () => ({
      label: "Code",
      onInspect: (element: Element) => {
        onDone();
        inspectElement(element);
      },
    }),
    [inspectElement, onDone]
  );
  return (
    <NotePicker
      canReadSource={canReadSource}
      inspect={inspect}
      onDone={onDone}
    />
  );
}
