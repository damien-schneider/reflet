"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { FileTextIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import Image from "next/image";

const PROBLEM_LABELS = {
  download_failed: "Couldn't load",
  too_large: "Too large to keep",
  unsupported_type: "This kind of file isn't supported",
  upload_failed: "Upload failed",
} as const;

export interface Attachment {
  contentType: string;
  filename: string;
  /** Still on its way up. */
  isUploading?: boolean;
  skipped?: keyof typeof PROBLEM_LABELS;
  url: string | null;
}

/** What the browser shows as a picture. SVG stays a file: it can run code. */
const PICTURE_TYPES: ReadonlySet<string> = new Set([
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const problemOf = ({
  isUploading,
  skipped,
  url,
}: Attachment): string | null => {
  if (isUploading) {
    return null;
  }
  if (skipped) {
    return PROBLEM_LABELS[skipped];
  }
  return url === null ? PROBLEM_LABELS.download_failed : null;
};

/** Straight from storage: a customer's file stays out of the image cache. */
function Picture({ attachment }: { attachment: Attachment & { url: string } }) {
  return (
    <a
      className="bg-well relative block size-24 overflow-hidden rounded-lg border outline-offset-2"
      href={attachment.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <Image
        alt={attachment.filename}
        className={cn(
          "object-cover transition-opacity",
          attachment.isUploading && "opacity-50"
        )}
        fill
        sizes="96px"
        src={attachment.url}
        unoptimized
      />
      {attachment.isUploading ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size="sm" />
        </span>
      ) : null}
    </a>
  );
}

function FileRow({ attachment }: { attachment: Attachment }) {
  const problem = problemOf(attachment);
  const FileIcon = problem ? WarningCircleIcon : FileTextIcon;
  const row = (
    <span className="bg-pill flex h-9 max-w-full items-center gap-2 rounded-lg px-3">
      {attachment.isUploading ? (
        <Spinner size="sm" />
      ) : (
        <FileIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
      )}
      <Text as="span" className="min-w-0 truncate" size="label" weight="medium">
        {attachment.filename}
      </Text>
      {problem ? (
        <Text as="span" className="shrink-0" size="label" tone="muted">
          {problem}
        </Text>
      ) : null}
    </span>
  );
  if (problem || attachment.isUploading || attachment.url === null) {
    return row;
  }
  return (
    <a
      className="block max-w-full rounded-lg outline-offset-2"
      href={attachment.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      {row}
    </a>
  );
}

const isPicture = (
  attachment: Attachment
): attachment is Attachment & { url: string } =>
  attachment.url !== null &&
  PICTURE_TYPES.has(attachment.contentType) &&
  problemOf(attachment) === null;

interface AttachmentListProps {
  attachments: readonly Attachment[];
  className?: string;
  /** Shows a remove button on each file, for drafts. */
  onRemove?: (attachment: Attachment) => void;
}

export function AttachmentList({
  attachments,
  className,
  onRemove,
}: AttachmentListProps) {
  if (attachments.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label="Attachments"
      className={cn("flex flex-wrap items-end gap-2", className)}
    >
      {attachments.map((attachment) => (
        <li
          className="relative flex max-w-full min-w-0 items-center gap-1"
          key={attachment.url ?? `${attachment.filename}:${attachment.skipped}`}
        >
          {isPicture(attachment) ? (
            <Picture attachment={attachment} />
          ) : (
            <FileRow attachment={attachment} />
          )}
          {onRemove ? (
            <Button
              aria-label={`Remove ${attachment.filename}`}
              className={cn(isPicture(attachment) && "absolute top-1 right-1")}
              iconOnly
              onClick={() => onRemove(attachment)}
              size="xs"
              variant={isPicture(attachment) ? "scrim" : "quiet"}
            >
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
