import type { ComponentProps } from "react";
import { AttachmentList } from "@/components/message/attachment-list";
import type { PostedBy } from "@/components/written/outside-media";
import { picturesOf } from "@/components/written/outside-media";
import { WrittenText } from "@/components/written/written-text";

type PostedTextProps = PostedBy &
  Pick<
    ComponentProps<typeof WrittenText>,
    "className" | "headingLevel" | "size" | "text"
  >;

/** What somebody wrote on a request, as a request or as a reply. */
export function PostedText({ by, ...text }: PostedTextProps) {
  return <WrittenText {...text} isFromOutside={by !== "team"} keepsLines />;
}

interface PostedPicturesProps extends PostedBy {
  urls: readonly string[] | undefined;
}

/** The pictures that came with it. */
export function PostedPictures({ by, urls }: PostedPicturesProps) {
  return <AttachmentList attachments={picturesOf(urls, { by })} />;
}
