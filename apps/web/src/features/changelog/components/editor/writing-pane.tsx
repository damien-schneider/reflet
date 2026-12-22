"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { Notice } from "@/components/state/notice";
import { PageEditor } from "@/components/ui/tiptap/page/page-editor";
import { TiptapTitleEditor } from "@/components/ui/tiptap/title-editor";
import { CommitList } from "@/features/changelog/components/ai-notes/commit-list";
import { NotesStream } from "@/features/changelog/components/ai-notes/notes-stream";
import { ProposedText } from "@/features/changelog/components/ai-notes/proposed-text";
import { WriteFromCommits } from "@/features/changelog/components/ai-notes/write-from-commits";
import { ReleaseMeta } from "@/features/changelog/components/editor/release-meta";
import type { ReleaseNotes } from "@/features/changelog/hooks/editor/use-release-notes";
import type { ReleaseTextState } from "@/features/changelog/hooks/editor/use-release-text";

export const TITLE_LABEL = "Release title";

interface WritingPaneProps {
  notes: ReleaseNotes;
  orgSlug: string;
  plannedAt: number | null;
  text: ReleaseTextState;
}

/** The text is live the moment it is saved, so say so before the first key. */
function OnlineNotice({ release }: { release: Doc<"releases"> | undefined }) {
  return release?.publishedAt === undefined ? null : (
    <Notice className="mb-4">
      This release is online. Your changes go online as you type.
    </Notice>
  );
}

/** Writing a release: a title and a text, on a page. */
export function WritingPane({
  notes,
  orgSlug,
  plannedAt,
  text,
}: WritingPaneProps) {
  const { release, saveState } = text;
  if (notes.progress) {
    return <NotesStream onCancel={notes.cancel} progress={notes.progress} />;
  }
  return (
    <div className="flex flex-col pt-3 sm:pt-5">
      {saveState.status === "failed" ? (
        <Notice
          action={
            <Button onClick={text.retrySave} variant="surface">
              Try again
            </Button>
          }
          className="mb-4"
          tone="error"
        >
          Your last changes are not saved. {saveState.message}
        </Notice>
      ) : null}
      <OnlineNotice release={release} />
      {release ? (
        <ProposedText
          current={text.text}
          onApply={text.discardEdits}
          releaseId={release._id}
        />
      ) : null}
      <PageEditor
        head={(focusText) => (
          <div className="flex flex-col gap-4 pt-4 pb-5">
            <ReleaseMeta
              plannedAt={plannedAt}
              release={release}
              version={text.version}
            />
            <TiptapTitleEditor
              aria-label={TITLE_LABEL}
              autoFocus={release === undefined}
              onChange={text.setTitle}
              onEnter={focusText}
              placeholder="What is new?"
              size="display"
              value={text.text.title}
            />
          </div>
        )}
        onChange={text.setDescription}
        placeholder="Tell the people who asked what they can do now. Type / for more."
        tools={<WriteFromCommits notes={notes} orgSlug={orgSlug} />}
        value={text.text.description}
      />
      {release ? <CommitList releaseId={release._id} /> : null}
    </div>
  );
}
