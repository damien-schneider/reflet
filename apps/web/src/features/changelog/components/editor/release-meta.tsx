import { Text } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { format } from "date-fns";

const DAY_FORMAT = "MMMM d, yyyy";

/** The day a reader will see, or what the release still is. */
const dayText = (
  release: Doc<"releases"> | undefined,
  plannedAt: number | null
): string => {
  if (release?.publishedAt !== undefined) {
    return `Published ${format(release.publishedAt, DAY_FORMAT)}`;
  }
  const day = release?.scheduledPublishAt ?? plannedAt;
  return day ? `Publishes ${format(day, DAY_FORMAT)}` : "Draft";
};

interface ReleaseMetaProps {
  /** The day picked for a release that is not scheduled yet. */
  plannedAt?: number | null;
  release: Doc<"releases"> | undefined;
  version: string;
}

/** "4.2 Publishes January 8, 2027", over the title. */
export function ReleaseMeta({
  plannedAt = null,
  release,
  version,
}: ReleaseMetaProps) {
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
        {dayText(release, plannedAt)}
      </Text>
    </p>
  );
}
