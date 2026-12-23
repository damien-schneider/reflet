"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { PostedPictures, PostedText } from "@/components/written/posted-text";
import { AuthorLine } from "@/features/feedback/request/head/author-line";
import { ContactLine } from "@/features/feedback/request/head/contact-line";
import { InShort } from "@/features/feedback/request/head/in-short";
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
  const { attachments, author, contactEmail, description } = request;
  return (
    <section
      aria-label="What they said"
      className="flex max-w-160 flex-col gap-2.5"
    >
      <AuthorLine request={request} workspace={workspace} />
      {contactEmail ? <ContactLine email={contactEmail} /> : null}
      {description.trim() ? (
        <PostedText by={author.kind} text={description} />
      ) : (
        <Text tone="muted">They wrote nothing besides the title.</Text>
      )}
      <PostedPictures by={author.kind} urls={attachments} />
      <InShort request={request} />
    </section>
  );
}
