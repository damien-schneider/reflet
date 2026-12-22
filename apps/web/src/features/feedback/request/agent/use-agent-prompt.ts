"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { buildAgentPrompt } from "@/features/feedback/request/agent/agent-prompt";
import type { Editor } from "@/features/feedback/request/agent/open-agent";
import {
  openCopilotWorkspace,
  openEditor,
} from "@/features/feedback/request/agent/open-agent";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { useCopyFeedback } from "@/hooks/use-copy-feedback";

/** Screenshots from the widget count as attachments for an agent. */
function usePictureUrls({
  _id,
  attachments = [],
}: Pick<RequestDetail, "_id" | "attachments">): string[] {
  const screenshots = useQuery(api.feedback.screenshots.getByFeedback, {
    feedbackId: _id,
  });
  const captured = (screenshots ?? []).flatMap(({ annotatedUrl, url }) => {
    const address = annotatedUrl ?? url;
    return address ? [address] : [];
  });
  return [...attachments, ...captured];
}

/** Everything an agent needs to start, and the ways to hand it over. */
export function useAgentPrompt(request: RequestDetail) {
  const { copy, state } = useCopyFeedback();
  const attachments = usePictureUrls(request);
  const codingPrompt = useQuery(
    api.feedback.clarification.generateCodingPrompt,
    { feedbackId: request._id }
  )?.prompt;
  const repository = useQuery(
    api.integrations.github.queries.getConnectionStatus,
    { organizationId: request.organizationId }
  )?.repositoryFullName;

  const prompt = () =>
    buildAgentPrompt({
      attachments,
      description: request.description,
      reportContext: request.context,
      tags: request.tags,
      title: request.title,
    });

  const copyText = async (text: string, done?: string) => {
    try {
      await copy(text);
      if (done) {
        toast.success(done);
      }
    } catch {
      toast.error("Couldn’t copy it. Your browser blocked the clipboard.");
    }
  };

  return {
    copyCommand: () =>
      copyText(
        `/reflet ${request._id}`,
        "Command copied. Paste it into an agent that is connected to Reflet."
      ),
    copyPrompt: () => copyText(prompt()),
    copyShortPrompt: codingPrompt
      ? () => copyText(codingPrompt, "Prompt copied.")
      : undefined,
    copyState: state,
    openIn: async (editor: Editor) => {
      const text = prompt();
      await copyText(text, "The prompt is on your clipboard too.");
      openEditor(editor, text);
    },
    openWorkspace: repository
      ? () => openCopilotWorkspace(repository, prompt())
      : undefined,
  };
}

export type AgentPrompt = ReturnType<typeof useAgentPrompt>;
