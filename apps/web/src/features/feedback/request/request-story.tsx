"use client";

import { useState } from "react";
import { RequestEditor } from "@/features/feedback/request/head/request-editor";
import { RequestHead } from "@/features/feedback/request/head/request-head";
import { RequestNotices } from "@/features/feedback/request/head/request-notices";
import { RequestWords } from "@/features/feedback/request/head/request-words";
import type { ScreenshotsState } from "@/features/feedback/request/report/use-screenshots";
import { WidgetReport } from "@/features/feedback/request/report/widget-report";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { RequestThread } from "@/features/feedback/request/thread/request-thread";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

import { takeFocus } from "@/lib/take-focus";

/** "kept" when nobody asked now: the edits are from an earlier visit. */
export type Editing = "asked" | "kept";

interface RequestStoryProps {
  editing: Editing | null;
  onEdited: () => void;
  onReplyTo: (reply: Reply) => void;
  request: RequestDetail;
  screenshots: ScreenshotsState;
  workspace: RequestWorkspace;
}

/** What somebody asked for, what came along, and what was said since. */
export function RequestStory({
  editing,
  onEdited,
  onReplyTo,
  request,
  screenshots,
  workspace,
}: RequestStoryProps) {
  const [wasEdited, setWasEdited] = useState(false);
  const finishEditing = () => {
    setWasEdited(true);
    onEdited();
  };
  return (
    <div className="flex flex-col gap-8">
      <RequestNotices request={request} workspace={workspace} />
      {editing ? (
        <RequestEditor
          isAskedFor={editing === "asked"}
          onDone={finishEditing}
          request={request}
        />
      ) : (
        <>
          <RequestHead
            request={request}
            titleRef={wasEdited ? takeFocus : undefined}
          />
          <RequestWords request={request} workspace={workspace} />
        </>
      )}
      <WidgetReport request={request} screenshots={screenshots} />
      <div className="flex flex-col pt-4">
        <RequestThread
          onReplyTo={onReplyTo}
          request={request}
          workspace={workspace}
        />
      </div>
    </div>
  );
}
