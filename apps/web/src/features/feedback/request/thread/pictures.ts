import type { Attachment } from "@/components/message/attachment-list";

/** Requests and replies keep addresses of pictures and nothing else. */
export const picturesOf = (urls: readonly string[] = []): Attachment[] =>
  urls.map((url, index) => ({
    contentType: "image/png",
    filename: `Picture ${index + 1}`,
    url,
  }));
