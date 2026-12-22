"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { AttachmentList } from "@/components/message/attachment-list";
import { WrittenText } from "@/components/written/written-text";
import { AuthorLine } from "@/features/feedback/request/head/author-line";
import { InShort } from "@/features/feedback/request/head/in-short";
import { picturesOf } from "@/features/feedback/request/thread/pictures";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface RequestWordsProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

/** The request in the words of whoever asked. */
export function RequestWords({ request, workspace }: RequestWordsProps) {
  return (
    <section
      aria-label="What they said"
      className="flex max-w-160 flex-col gap-2.5"
    >
      <AuthorLine request={request} workspace={workspace} />
      {request.description.trim() ? (
        <WrittenText keepsLines text={request.description} />
      ) : (
        <Text tone="muted">They wrote nothing besides the title.</Text>
      )}
      <AttachmentList attachments={picturesOf(request.attachments)} />
      <InShort request={request} />
    </section>
  );
}
