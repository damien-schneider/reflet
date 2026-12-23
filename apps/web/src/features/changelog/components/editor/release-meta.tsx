import { Text } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { longDayLabel } from "@/lib/moment-label";

/** The day a reader will see, or what the release still is. */
const dayText = (release: Doc<"releases"> | undefined): string => {
  if (release?.publishedAt !== undefined) {
    return `Published ${longDayLabel(release.publishedAt)}`;
  }
  return release?.scheduledPublishAt === undefined
    ? "Draft"
    : `Publishes ${longDayLabel(release.scheduledPublishAt)}`;
};

interface ReleaseMetaProps {
  release: Doc<"releases"> | undefined;
  version: string;
}

/** "4.2 Publishes January 8, 2027", over the title. */
export function ReleaseMeta({ release, version }: ReleaseMetaProps) {
  return (
    <p className="flex min-w-0 items-baseline gap-2">
      {version ? (
        <Text
          className="max-w-40 truncate"
          numeric
          size="caption"
          title={version}
          tone="muted"
          weight="semibold"
        >
          {version}
        </Text>
      ) : null}
      <Text size="label" tone="muted">
        {dayText(release)}
      </Text>
    </p>
  );
}
