import { sessionSheetPlace } from "../../../sessions/ui/sessions-panel";
import { DevtoolsAccount } from "../account/devtools-account";
import { BoardTab } from "../board/board-tab";
import { CodeTab } from "../code/code-tab";
import type { useCodeLookup } from "../code/use-code-lookup";
import type { SheetTab } from "../devtools-bar";
import type { usePageHighlight } from "../find-on-page";
import { NotesPanel } from "../notes/notes-panel";
import { callReflet } from "../route/dev-route";
import { MISSING_SECRET_KEY_HINT } from "../route/route-hint";
import type { DevRouteState } from "../route/use-dev-route";
import { SessionsTab } from "../sessions/devtools-sessions";
import type { DevtoolsData } from "../use-devtools-data";
import { DevtoolsSheet } from "./devtools-sheet";

interface OpenSheet {
  code: ReturnType<typeof useCodeLookup>;
  data: DevtoolsData;
  onClose: () => void;
  onPick: () => void;
  onShowSelector: ReturnType<typeof usePageHighlight>["showSelector"];
  openTab: SheetTab;
}

function sendBlockedReason(
  route: DevRouteState,
  canConnect: boolean
): string | null {
  if (route.kind === "checking") {
    return "Connecting to the Reflet dev route…";
  }
  if (route.kind === "missing") {
    return "Add the Reflet dev route to add notes to your board.";
  }
  if (route.status.board.kind !== "disconnected") {
    return null;
  }
  return canConnect
    ? "Connect to Reflet below to add notes to your board."
    : MISSING_SECRET_KEY_HINT;
}

function SheetPanel({
  code,
  data,
  onClose,
  onPick,
  onShowSelector,
  openTab,
}: OpenSheet) {
  const { canConnect, notes, route, sessions } = data;
  if (openTab === "notes") {
    return (
      <NotesPanel
        boardCall={callReflet}
        notes={notes}
        onOpenCode={code.openCode}
        onPick={onPick}
        onShowSelector={onShowSelector}
        sendBlockedReason={sendBlockedReason(route, canConnect)}
      />
    );
  }
  if (openTab === "inbox") {
    return (
      <BoardTab
        canConnect={canConnect}
        onOpenCode={code.openCode}
        onShowSelector={onShowSelector}
        route={route}
      />
    );
  }
  if (openTab === "sessions") {
    return (
      <SessionsTab
        actions={{
          onStarted: onClose,
          onWriteNote: () => {
            onClose();
            onPick();
          },
        }}
        canConnect={canConnect}
        route={route}
        sessions={sessions}
      />
    );
  }
  return (
    code.codeLookup && (
      <CodeTab
        lookup={code.codeLookup}
        onSelectFrame={code.selectFrame}
        route={route}
      />
    )
  );
}

/** The panel of the devtools: the open tab, and the account below it unless a session is open. */
export function LayerSheet({
  onSelectTab,
  side,
  tabs,
  ...panel
}: OpenSheet & {
  onSelectTab: (tab: SheetTab) => void;
  side: "left" | "right";
  tabs: SheetTab[];
}) {
  const { data, onClose, openTab } = panel;
  const { canConnect, publicKey, refresh, route, sessions } = data;
  const place =
    openTab === "sessions" && sessions.state.kind === "ready"
      ? sessionSheetPlace(sessions.navigation)
      : null;
  return (
    <DevtoolsSheet
      footer={
        place === null && (
          <DevtoolsAccount
            connectKey={canConnect ? publicKey : null}
            refresh={refresh}
            route={route}
            sessions={sessions}
          />
        )
      }
      navigation={{ onSelectTab, place, tab: openTab, tabs }}
      onClose={onClose}
      side={side}
    >
      <SheetPanel {...panel} />
    </DevtoolsSheet>
  );
}
