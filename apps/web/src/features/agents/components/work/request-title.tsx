import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { requestHref } from "@/features/feedback/workspace/request-links";

interface RequestTitleProps {
  feedbackId: string;
  orgSlug: string;
  title: string;
}

/** The title of a request, as the link its whole row answers to. */
export function RequestTitle({
  feedbackId,
  orgSlug,
  title,
}: RequestTitleProps) {
  return (
    <Link
      className="min-w-0 flex-1 outline-none after:absolute after:inset-0"
      href={requestHref(orgSlug, feedbackId)}
    >
      <Text as="span" className="block truncate" size="label" weight="medium">
        {title}
      </Text>
    </Link>
  );
}
