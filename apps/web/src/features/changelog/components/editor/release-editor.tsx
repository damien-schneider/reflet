"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Eye, PencilSimple } from "@phosphor-icons/react";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useSearchParams } from "next/navigation";
import { DetailPage } from "@/components/page/detail-page";
import { ReleasePreview } from "@/features/changelog/components/editor/preview/release-preview";
import { ReleaseBar } from "@/features/changelog/components/editor/release-frame";
import { SaveState } from "@/features/changelog/components/editor/save-state";
import {
  TITLE_LABEL,
  WritingPane,
} from "@/features/changelog/components/editor/writing-pane";
import { PublicationPane } from "@/features/changelog/components/publication/publication-pane";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { useReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import {
  previewFrom,
  showPreview,
} from "@/features/changelog/lib/editor/preview-view";
import { releaseCrumb } from "@/features/changelog/lib/editor/release-text";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";

/** The title is on the page again only after the preview closed. */
const focusTitle = () => {
  showPreview(null);
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[aria-label="${TITLE_LABEL}"]`)
      ?.focus()
  );
};

function EditorActions({
  isPreview,
  text,
}: {
  isPreview: boolean;
  text: ReleaseEditing["text"];
}) {
  return (
    <>
      <SaveState onRetry={text.retrySave} state={text.saveState} />
      <Button
        aria-pressed={isPreview}
        onClick={() => showPreview(isPreview ? null : "page")}
        variant="ghost"
      >
        {isPreview ? (
          <PencilSimple aria-hidden="true" />
        ) : (
          <Eye aria-hidden="true" />
        )}
        {isPreview ? "Write" : "Preview"}
      </Button>
    </>
  );
}

interface ReleaseEditorProps {
  org: MemberOrganization;
  /** Undefined until the first word of a new one is saved. */
  release?: Doc<"releases">;
}

/** Writing a release on the left, what happens with it on the right. */
export function ReleaseEditor({ org, release }: ReleaseEditorProps) {
  const view = previewFrom(new URLSearchParams(useSearchParams()));
  const editing = useReleaseEditing({
    initialRelease: release,
    onCreated: (id: Id<"releases">) =>
      window.history.replaceState(
        null,
        "",
        `${editReleaseHref(org.slug, id)}${window.location.search}`
      ),
    onTitleMissing: focusTitle,
    org,
  });
  const { choice, notes, text, writtenFor } = editing;
  const isOnline = text.release?.publishedAt !== undefined;
  const paneTitle = isOnline ? "Published" : "Publish";

  return (
    <DetailPage
      aside={<PublicationPane editing={editing} title={paneTitle} />}
      asideLabel={paneTitle}
      bar={
        <ReleaseBar
          actions={<EditorActions isPreview={view !== null} text={text} />}
          label={releaseCrumb(text.release)}
          orgSlug={org.slug}
        />
      }
    >
      {view === null ? (
        <WritingPane
          notes={notes}
          orgSlug={org.slug}
          plannedAt={choice.publishAt}
          text={text}
        />
      ) : (
        <ReleasePreview
          org={org}
          plannedAt={choice.publishAt}
          release={text.release}
          requests={writtenFor.requests}
          text={text.text}
          version={text.version}
          view={view}
        />
      )}
    </DetailPage>
  );
}
