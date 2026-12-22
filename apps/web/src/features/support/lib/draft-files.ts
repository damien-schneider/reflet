import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { FRESH_UPLOAD_WINDOW_MS } from "@reflet/backend/convex/shared/fresh_upload";
import {
  ATTACHMENT_UPLOAD_POLICY,
  isAllowedAttachmentType,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_EMAIL,
} from "@reflet/backend/convex/support/email/inbound/attachments";
import { z } from "zod";
import type { DraftFile } from "@/store/inbox-drafts";

export const ATTACHMENT_ACCEPT = Object.keys(
  ATTACHMENT_UPLOAD_POLICY.contentTypes
).join(",");

/** Uploads are thrown away unless they are sent. Leave a margin for the trip. */
const REUPLOAD_AFTER_MS = FRESH_UPLOAD_WINDOW_MS - 5 * 60 * 1000;

const uploadAnswer = z.object({
  storageId: z.custom<Id<"_storage">>((value) => typeof value === "string"),
});

export const postFile = async (
  uploadUrl: string,
  file: File
): Promise<Id<"_storage">> => {
  const response = await fetch(uploadUrl, {
    body: file,
    headers: { "Content-Type": file.type },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Upload answered ${response.status}`);
  }
  return uploadAnswer.parse(await response.json()).storageId;
};

export interface FileSelection {
  accepted: File[];
  /** One sentence about what was left out, or null. */
  problem: string | null;
}

/** Says no before the upload, not after it. */
export const selectFiles = (
  files: readonly File[],
  alreadyAttached: number
): FileSelection => {
  const supported = files.filter((file) => isAllowedAttachmentType(file.type));
  const small = supported.filter((file) => file.size <= MAX_ATTACHMENT_BYTES);
  const accepted = small.slice(
    0,
    Math.max(0, MAX_ATTACHMENTS_PER_EMAIL - alreadyAttached)
  );
  if (accepted.length === files.length) {
    return { accepted, problem: null };
  }
  if (supported.length < files.length) {
    return {
      accepted,
      problem: "Attach PNG, JPEG, WebP, GIF or PDF files.",
    };
  }
  return {
    accepted,
    problem:
      small.length < supported.length
        ? "Files can be up to 10 MB each."
        : `Attach up to ${MAX_ATTACHMENTS_PER_EMAIL} files to a message.`,
  };
};

export const needsNewUpload = (
  { startedAt, state }: Pick<DraftFile, "startedAt" | "state">,
  now: number
): boolean => state === "failed" || now - startedAt > REUPLOAD_AFTER_MS;
