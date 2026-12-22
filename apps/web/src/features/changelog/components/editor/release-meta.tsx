import { Text } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { longDayLabel } from "@/lib/moment-label";

/** The day a reader will see, or what the release still is. */
const dayText = (
  release: Doc<"releases"> | undefined,
  plannedAt: number | null
): string => {
  if (release?.publishedAt !== undefined) {
    return `Published ${longDayLabel(release.publishedAt)}`;
  }
  const day = release?.scheduledPublishAt ?? plannedAt;
  return day ? `Publishes ${longDayLabel(day)}` : "Draft";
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
