import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { releaseDay } from "@/features/portal/changelog/release-day";

interface ReleaseStampProps {
  /** Layout only. */
  className?: string;
  publishedAt: number;
  version?: string;
}

/** Which release, and since when. */
export function ReleaseStamp({
  className,
  publishedAt,
  version,
}: ReleaseStampProps) {
  return (
    <div className={cn("flex min-w-0 items-baseline gap-2.5", className)}>
      {version ? (
        <Text
          as="span"
          className="truncate"
          numeric
          size="label"
          title={`Version ${version}`}
          tone="muted"
        >
          <span className="sr-only">Version </span>
          {version}
        </Text>
      ) : null}
      <Text as="span" className="shrink-0" tone="muted">
        <time dateTime={new Date(publishedAt).toISOString()}>
          {releaseDay(publishedAt)}
        </time>
      </Text>
    </div>
  );
}
