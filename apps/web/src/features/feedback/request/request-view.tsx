"use client";

import { useAtomValue } from "jotai";
import { useState } from "react";
import { DetailPage } from "@/components/page/detail-page";
import { useFilePicker } from "@/components/ui/use-file-picker";
import { AnswerPane } from "@/features/feedback/request/answer/answer-pane";
import { MergeDialog } from "@/features/feedback/request/bar/merge-dialog";
import { RequestBar } from "@/features/feedback/request/bar/request-bar";
import type { RequestSheet } from "@/features/feedback/request/history/request-sheets";
import { RequestSheets } from "@/features/feedback/request/history/request-sheets";
import { RequestComposer } from "@/features/feedback/request/reply/request-composer";
import { usePasteScreenshot } from "@/features/feedback/request/report/use-paste-screenshot";
import { useScreenshots } from "@/features/feedback/request/report/use-screenshots";
import type { Editing } from "@/features/feedback/request/request-story";
import { RequestStory } from "@/features/feedback/request/request-story";
import {
  useNeighbourKeys,
  useNeighbours,
} from "@/features/feedback/request/use-neighbours";
import { useRequestReply } from "@/features/feedback/request/use-request-reply";
import { requestShortcuts } from "@/features/feedback/workspace/shortcut-lists";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { PersonSheetBoundary } from "@/features/people/person-sheet";
import { hasKeptEdits } from "@/hooks/use-kept-edits";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { requestTextEditsAtom } from "@/store/requests";

interface RequestViewProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

type Panel = "edit" | "merge" | RequestSheet;

const editingOf = (from: {
  isAsked: boolean;
  isKept: boolean;
}): Editing | null => {
  if (from.isAsked) {
    return "asked";
  }
  return from.isKept ? "kept" : null;
};

/** One thing at a time may sit on top of the page. */
function usePanel(id: RequestDetail["_id"], mayEdit: boolean) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const isKept = hasKeptEdits(useAtomValue(requestTextEditsAtom), id);
  const isAsked = panel === "edit";
  useKeyboardShortcuts(
    { e: () => setPanel("edit") },
    { enabled: mayEdit && !(isAsked || isKept) }
  );
  return {
    close: () => setPanel(null),
    editing: editingOf({ isAsked, isKept: mayEdit && isKept }),
    isMerging: panel === "merge",
    open: setPanel,
    sheet: panel === "history" || panel === "sorting" ? panel : null,
  };
}

/** Every way a picture gets in: the menu, a paste, the clip in the bar. */
function useRequestScreenshots(request: RequestDetail) {
  const screenshots = useScreenshots(request._id);
  usePasteScreenshot((file) => screenshots.add(file, "paste"));
  const picker = useFilePicker({
    accept: "image/*",
    label: "Add a screenshot",
    onFile: screenshots.add,
  });
  return { picker, screenshots };
}

/** The requests around this one, and the keys that work here. */
function useWalk({ request, workspace }: RequestViewProps, canEdit: boolean) {
  const neighbours = useNeighbours(workspace.slug, request._id);
  useNeighbourKeys(neighbours);
  usePageShortcuts(
    requestShortcuts({
      canEdit,
      hasNeighbours: neighbours.position !== null,
      isAdmin: workspace.isAdmin,
      isMerged: request.mergedInto !== null,
    })
  );
  return neighbours;
}

/** The words, what came with them and what was said since. */
export function RequestView({ request, workspace }: RequestViewProps) {
  const { isAdmin, slug } = workspace;
  const isMerged = request.mergedInto !== null;
  const mayEdit = !isMerged && request.canChange;
  const mayMerge = !isMerged && isAdmin;
  const panel = usePanel(request._id, mayEdit);
  const reply = useRequestReply(request, isAdmin);
  const { picker, screenshots } = useRequestScreenshots(request);
  const about = { request, workspace };
  const neighbours = useWalk(about, mayEdit);

  return (
    <PersonSheetBoundary organizationId={workspace.id} orgSlug={slug}>
      <DetailPage
        aside={
          isMerged ? undefined : (
            <AnswerPane
              {...about}
              draft={reply.offered}
              onOpenSorting={() => panel.open("sorting")}
            />
          )
        }
        asideLabel="Our answer"
        bar={
          <RequestBar
            {...about}
            neighbours={neighbours}
            onAddScreenshot={picker.open}
            onEdit={mayEdit ? () => panel.open("edit") : undefined}
            onMerge={mayMerge ? () => panel.open("merge") : undefined}
            onOpenHistory={() => panel.open("history")}
          />
        }
        footer={
          isMerged ? undefined : (
            <RequestComposer
              {...reply.composer}
              isPublic={workspace.isPublic}
              request={request}
            />
          )
        }
      >
        <RequestStory
          {...about}
          editing={panel.editing}
          onEdited={panel.close}
          onReplyTo={reply.replyTo}
          screenshots={screenshots}
        />
        {picker.input}
      </DetailPage>
      <MergeDialog
        {...about}
        onOpenChange={(isOpen) => (isOpen ? undefined : panel.close())}
        open={panel.isMerging}
      />
      <RequestSheets
        onClose={panel.close}
        open={panel.sheet}
        request={request}
        slug={slug}
      />
    </PersonSheetBoundary>
  );
}
