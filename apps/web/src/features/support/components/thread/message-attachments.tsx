import { cn } from "@ctrl-ui/react/lib/cn";
import { FilePdf, Paperclip } from "@phosphor-icons/react";
import Image from "next/image";
import type { SupportMessageData } from "@/features/support/components/thread/support-message";

type Attachment = SupportMessageData["attachments"][number];
type SkipReason = NonNullable<Attachment["skipped"]>;

const THUMBNAIL_TYPES: Record<string, true> = {
  "image/gif": true,
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true,
};

const SKIPPED_LABELS: Record<SkipReason, string> = {
  download_failed: "Attachment unavailable",
  too_large: "Attachment too large",
  unsupported_type: "Unsupported attachment",
};

export function MessageAttachments({
  attachments,
  isOwn,
}: {
  attachments: Attachment[];
  isOwn: boolean;
}) {
  if (attachments.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label="Attachments"
      className={cn("mt-1 flex flex-wrap gap-2", isOwn && "justify-end")}
    >
      {attachments.map((attachment) => (
        <li
          className="max-w-full min-w-0"
          key={attachment.url ?? `${attachment.filename}:${attachment.skipped}`}
        >
          <AttachmentItem attachment={attachment} />
        </li>
      ))}
    </ul>
  );
}

function AttachmentItem({ attachment }: { attachment: Attachment }) {
  const { filename, url } = attachment;
  if (url === null) {
    const label = attachment.skipped
      ? SKIPPED_LABELS[attachment.skipped]
      : "Attachment unavailable";
    return (
      <span className="text-caption text-muted-foreground flex max-w-full items-center gap-1.5 rounded-md border border-dashed px-2 py-1 break-all">
        <Paperclip aria-hidden className="size-3.5 shrink-0" />
        {label}: {filename}
      </span>
    );
  }
  if (THUMBNAIL_TYPES[attachment.contentType]) {
    return (
      <a
        className="relative block size-24 overflow-hidden rounded-md"
        href={url}
        rel="noopener noreferrer"
        target="_blank"
        title={filename}
      >
        <Image
          alt={filename}
          className="object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
          fill
          sizes="96px"
          src={url}
        />
      </a>
    );
  }
  return (
    <a
      className="text-caption hover:bg-muted flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 break-all"
      href={url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <FilePdf aria-hidden className="size-3.5 shrink-0" />
      {filename}
    </a>
  );
}
