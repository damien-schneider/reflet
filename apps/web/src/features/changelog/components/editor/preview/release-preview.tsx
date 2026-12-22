"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import { ReleaseArticle } from "@/features/changelog/components/editor/preview/release-article";
import { ReleaseEmail } from "@/features/changelog/components/editor/preview/release-email";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import type { PreviewView } from "@/features/changelog/lib/editor/preview-view";
import {
  PREVIEW_VIEWS,
  showPreview,
} from "@/features/changelog/lib/editor/preview-view";
import type { ReleaseText } from "@/features/changelog/lib/editor/release-text";

interface ReleasePreviewProps {
  org: MemberOrganization;
  plannedAt: number | null;
  release: Doc<"releases"> | undefined;
  requests: readonly WrittenForRequest[];
  text: ReleaseText;
  version: string;
  view: PreviewView;
}

function PreviewBody({
  org,
  plannedAt,
  release,
  requests,
  text,
  version,
  view,
}: ReleasePreviewProps) {
  const announced = requests.filter(({ isInternal }) => !isInternal);
  if (view === "page") {
    return (
      <ReleaseArticle
        plannedAt={plannedAt}
        release={release}
        requests={requests}
        text={text}
        version={version}
      />
    );
  }
  if (view === "asked" && announced.length === 0) {
    return (
      <Text as="p" tone="muted">
        Nobody asked for this yet. Link the requests it answers to see this
        email.
      </Text>
    );
  }
  return (
    <ReleaseEmail
      org={org}
      requests={view === "asked" ? announced : undefined}
      text={text}
      version={version}
    />
  );
}

/** What people will see, with the words of this very moment. */
export function ReleasePreview(props: ReleasePreviewProps) {
  return (
    <section
      aria-label="Preview"
      className="flex flex-col gap-8 pt-3 pb-10 sm:pt-5"
    >
      <ChoiceBar
        className="-ms-1 self-start"
        label="What to preview"
        onValueChange={showPreview}
        options={PREVIEW_VIEWS}
        value={props.view}
      />
      <PreviewBody {...props} />
    </section>
  );
}
