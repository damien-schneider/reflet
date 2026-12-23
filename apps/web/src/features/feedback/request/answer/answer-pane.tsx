"use client";

import { AgentBlock } from "@/features/feedback/request/agent/agent-block";
import { AnswerHead } from "@/features/feedback/request/answer/answer-head";
import { DecisionBlock } from "@/features/feedback/request/answer/decision-block";
import { DraftedReply } from "@/features/feedback/request/answer/drafted-reply";
import { WhoHears } from "@/features/feedback/request/answer/reach/who-hears";
import { SimilarRequest } from "@/features/feedback/request/answer/similar-request";
import { StageAnswer } from "@/features/feedback/request/answer/stage/stage-answer";
import { DetailsBlock } from "@/features/feedback/request/details/details-block";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface AnswerPaneProps {
  /** Null once it is used, or once the team replied. */
  draft: { onUse: (text: string) => void; onWriteAnother?: () => void } | null;
  onOpenSorting: () => void;
  request: RequestDetail;
  workspace: RequestWorkspace;
}

/** What the team answers: where it stands, what it decided and who hears. */
export function AnswerPane({
  draft,
  onOpenSorting,
  request,
  workspace,
}: AnswerPaneProps) {
  return (
    <>
      <div className="flex flex-col gap-5">
        <AnswerHead request={request} workspace={workspace} />
        <StageAnswer request={request} workspace={workspace} />
      </div>
      <DecisionBlock request={request} />
      <WhoHears request={request} />
      {draft ? <DraftedReply {...draft} request={request} /> : null}
      <DetailsBlock
        onOpenSorting={onOpenSorting}
        request={request}
        workspace={workspace}
      />
      <AgentBlock isAdmin={workspace.isAdmin} request={request} />
      <SimilarRequest request={request} slug={workspace.slug} />
    </>
  );
}
