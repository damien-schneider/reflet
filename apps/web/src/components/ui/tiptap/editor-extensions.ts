"use client";

import CharacterCount from "@tiptap/extension-character-count";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Typography from "@tiptap/extension-typography";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { createSlashCommandExtension } from "@/components/ui/tiptap/command/command-suggestion";
import { ImageExtension } from "@/components/ui/tiptap/image/image-extension";
import { createImageNodeView } from "@/components/ui/tiptap/image/image-node-view";
import { VideoExtension } from "@/components/ui/tiptap/media/video-extension";
import { isStoredHere } from "@/components/written/outside-media";

export interface CreateExtensionsOptions {
  /** The text of an outsider: a file on another server would see who opens it. */
  holdsOutsideMedia?: boolean;
  maxLength?: number;
  onImageUpload: () => void;
  onVideoUpload: () => void;
  placeholder: string;
}

export function createExtensions(options: CreateExtensionsOptions) {
  const {
    holdsOutsideMedia = false,
    placeholder,
    maxLength,
    onImageUpload,
    onVideoUpload,
  } = options;
  const mayLoad = (src: string) => !holdsOutsideMedia || isStoredHere(src);

  return [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      link: false,
    }),
    Placeholder.configure({
      emptyEditorClass: "is-editor-empty",
      placeholder,
    }),
    Link.configure({
      HTMLAttributes: {
        class: "tiptap-link",
      },
      openOnClick: false,
    }),
    ImageExtension.configure({
      HTMLAttributes: {
        class: "tiptap-image",
      },
    }).extend({
      addNodeView() {
        return (view) => createImageNodeView({ ...view, mayLoad });
      },
    }),
    VideoExtension.configure({ mayLoad }),
    Typography,
    ...(maxLength
      ? [
          CharacterCount.configure({
            limit: maxLength,
          }),
        ]
      : []),
    Markdown.configure({
      html: true,
      transformCopiedText: true,
      transformPastedText: true,
    }),
    createSlashCommandExtension({
      onImageUpload,
      onVideoUpload,
    }),
  ];
}
