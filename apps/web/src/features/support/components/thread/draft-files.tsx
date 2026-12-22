import { AttachmentList } from "@/components/message/attachment-list";
import type { DraftFile } from "@/store/inbox-drafts";

interface DraftFilesProps {
  files: readonly DraftFile[];
  onRemove: (previewUrl: string) => void;
}

/** Files that leave with the reply. Shown from this device, so at once. */
export function DraftFiles({ files, onRemove }: DraftFilesProps) {
  return (
    <AttachmentList
      attachments={files.map(({ contentType, filename, preview, state }) => ({
        contentType,
        filename,
        isUploading: state === "uploading",
        skipped: state === "failed" ? "upload_failed" : undefined,
        url: preview.url,
      }))}
      onRemove={({ url }) => {
        if (url) {
          onRemove(url);
        }
      }}
    />
  );
}
