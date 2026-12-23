"use client";

import {
  Code,
  Image,
  ListBullets,
  ListNumbers,
  Minus,
  Quotes,
  TextHOne,
  TextHThree,
  TextHTwo,
  VideoCamera,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";

export interface CommandItem {
  command: (props: {
    editor: Editor;
    range: { from: number; to: number };
  }) => void;
  description: string;
  icon: React.ElementType;
  title: string;
}

export interface CommandListProps {
  command: (item: CommandItem) => void;
  items: CommandItem[];
  /** Hears which option is chosen, or null when there is none any more. */
  onPoint?: (option: HTMLElement | null) => void;
}

export interface CommandListHandle {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

type EditorChain = ReturnType<Editor["chain"]>;

/** Takes the typed slash out, then does its thing. */
const replacing =
  (apply: (chain: EditorChain) => EditorChain): CommandItem["command"] =>
  ({ editor, range }) => {
    apply(editor.chain().focus().deleteRange(range)).run();
  };

const TEXT_COMMANDS: readonly CommandItem[] = [
  {
    command: replacing((chain) => chain.toggleHeading({ level: 1 })),
    description: "Large section heading",
    icon: TextHOne,
    title: "Heading 1",
  },
  {
    command: replacing((chain) => chain.toggleHeading({ level: 2 })),
    description: "Medium section heading",
    icon: TextHTwo,
    title: "Heading 2",
  },
  {
    command: replacing((chain) => chain.toggleHeading({ level: 3 })),
    description: "Small section heading",
    icon: TextHThree,
    title: "Heading 3",
  },
  {
    command: replacing((chain) => chain.toggleBulletList()),
    description: "Create a bullet list",
    icon: ListBullets,
    title: "Bullet list",
  },
  {
    command: replacing((chain) => chain.toggleOrderedList()),
    description: "Create a numbered list",
    icon: ListNumbers,
    title: "Numbered list",
  },
  {
    command: replacing((chain) => chain.toggleBlockquote()),
    description: "Capture a quote",
    icon: Quotes,
    title: "Quote",
  },
  {
    command: replacing((chain) => chain.toggleCodeBlock()),
    description: "Insert a block of code",
    icon: Code,
    title: "Code block",
  },
  {
    command: replacing((chain) => chain.setHorizontalRule()),
    description: "Insert a horizontal divider",
    icon: Minus,
    title: "Divider",
  },
];

const uploading =
  (upload: () => void): CommandItem["command"] =>
  (props) => {
    replacing((chain) => chain)(props);
    upload();
  };

export const createSlashCommands = (
  onImageUpload?: () => void,
  onVideoUpload?: () => void
): CommandItem[] => [
  ...TEXT_COMMANDS,
  ...(onImageUpload
    ? [
        {
          command: uploading(onImageUpload),
          description: "Upload an image",
          icon: Image,
          title: "Image",
        },
      ]
    : []),
  ...(onVideoUpload
    ? [
        {
          command: uploading(onVideoUpload),
          description: "Upload a video",
          icon: VideoCamera,
          title: "Video",
        },
      ]
    : []),
];
