"use client";

import { Extension } from "@tiptap/core";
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

export interface CreateExtensionsOptions {
  maxLength?: number;
  onImageUpload: () => void;
  onSubmit?: () => void;
  onVideoUpload: () => void;
  placeholder: string;
}

function createSubmitExtension(onSubmit: () => void) {
  return Extension.create({
    addKeyboardShortcuts() {
      return {
        "Mod-Enter": () => {
          onSubmit();
          return true;
        },
      };
    },
    name: "submitShortcut",
  });
}

export function createExtensions(options: CreateExtensionsOptions) {
  const { placeholder, maxLength, onImageUpload, onVideoUpload, onSubmit } =
    options;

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
        return createImageNodeView;
      },
    }),
    VideoExtension,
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
    ...(onSubmit ? [createSubmitExtension(onSubmit)] : []),
  ];
}
