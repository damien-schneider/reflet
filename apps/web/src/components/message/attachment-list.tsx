"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { FileTextIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useFileUrl } from "@/hooks/use-file-url";

const PROBLEM_LABELS = {
  download_failed: "Couldn’t load",
  too_large: "Too large to keep",
  unsupported_type: "This kind of file isn’t supported",
  upload_failed: "Upload failed",
} as const;

export interface Attachment {
  contentType: string;
  filename: string;
  /** Still on its way up. */
  isUploading?: boolean;
  /** The file itself, while it is on this device and has no `url` of ours. */
  local?: { file: File; id: string };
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
  local,
  skipped,
  url,
}: Attachment): string | null => {
  if (isUploading) {
    return null;
  }
  if (skipped) {
    return PROBLEM_LABELS[skipped];
  }
  return url || local ? null : PROBLEM_LABELS.download_failed;
};

/** Straight from storage: a customer's file stays out of the image cache. */
function Picture({ attachment }: { attachment: Attachment }) {
  return (
    <a
      className="bg-well relative block size-24 overflow-hidden rounded-lg border outline-offset-2"
      href={attachment.url ?? undefined}
      rel="noopener noreferrer"
      target="_blank"
    >
      {attachment.url ? (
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
      ) : null}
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

const isPicture = (attachment: Attachment): boolean =>
  PICTURE_TYPES.has(attachment.contentType) && problemOf(attachment) === null;

function AttachmentLink({ attachment }: { attachment: Attachment }) {
  const localUrl = useFileUrl(attachment.local?.file);
  const shown = { ...attachment, url: attachment.url ?? localUrl };
  return isPicture(attachment) ? (
    <Picture attachment={shown} />
  ) : (
    <FileRow attachment={shown} />
  );
}

const keyOf = ({ filename, local, skipped, url }: Attachment): string =>
  url ?? local?.id ?? `${filename}:${skipped}`;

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
          key={keyOf(attachment)}
        >
          <AttachmentLink attachment={attachment} />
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
