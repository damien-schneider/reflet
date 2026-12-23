import { AttachmentList } from "@/components/message/attachment-list";
import type { DraftFile } from "@/store/inbox-drafts";

interface DraftFilesProps {
  files: readonly DraftFile[];
  onRemove: (id: string) => void;
}

/** Files that leave with the reply. Shown from this device, so at once. */
export function DraftFiles({ files, onRemove }: DraftFilesProps) {
  return (
    <AttachmentList
      attachments={files.map(({ contentType, file, filename, id, state }) => ({
        contentType,
        filename,
        isUploading: state === "uploading",
        local: { file, id },
        skipped: state === "failed" ? "upload_failed" : undefined,
        url: null,
      }))}
      onRemove={({ local }) => {
        if (local) {
          onRemove(local.id);
        }
      }}
    />
  );
}
