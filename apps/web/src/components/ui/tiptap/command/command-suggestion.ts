"use client";

import { Extension } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import Suggestion from "@tiptap/suggestion";
import type { Instance as TippyInstance } from "tippy.js";
import tippy from "tippy.js";
import type {
  CommandItem,
  CommandListHandle,
  CommandListProps,
} from "@/components/ui/tiptap/command/command-items";
import { createSlashCommands } from "@/components/ui/tiptap/command/command-items";
import { CommandList } from "@/components/ui/tiptap/command/command-list";
import { pointAtOption } from "@/components/ui/tiptap/command/point-at-option";

const SLASH_MENU_Z_INDEX = 100;

export interface SuggestionConfig {
  onImageUpload?: () => void;
  onVideoUpload?: () => void;
}

type SlashSuggestion = Omit<SuggestionOptions<CommandItem>, "editor">;
type SlashMenuProps = SuggestionProps<CommandItem>;

/** Stands at the slash, over a dialog too: inside of it, its edge would cut it. */
const openPopup = (
  { clientRect }: SlashMenuProps,
  content: Element
): TippyInstance | undefined =>
  tippy("body", {
    animation: false,
    appendTo: () => document.body,
    // It would call the page itself expanded. The text says it instead.
    aria: { content: null, expanded: false },
    content,
    duration: 0,
    getReferenceClientRect: () => clientRect?.() ?? new DOMRect(),
    interactive: true,
    placement: "bottom-start",
    showOnCreate: true,
    trigger: "manual",
    zIndex: SLASH_MENU_Z_INDEX,
  })[0];

const createSlashMenu: NonNullable<SlashSuggestion["render"]> = () => {
  let component: ReactRenderer<CommandListHandle, CommandListProps> | null =
    null;
  let popup: TippyInstance | undefined;

  return {
    onExit: ({ editor }) => {
      popup?.destroy();
      component?.destroy();
      pointAtOption(editor.view.dom, null);
    },
    onKeyDown: (props) => {
      // It closes the menu, not the dialog the text is in.
      if (props.event.key === "Escape") {
        props.event.stopPropagation();
      }
      return component?.ref?.onKeyDown(props) ?? false;
    },
    onStart: (props) => {
      const { command, editor, items } = props;
      component = new ReactRenderer(CommandList, {
        editor,
        props: {
          command,
          items,
          onPoint: (option: HTMLElement | null) =>
            pointAtOption(editor.view.dom, option),
        },
      });
      popup = props.clientRect
        ? openPopup(props, component.element)
        : undefined;
    },
    onUpdate: ({ clientRect, command, items }) => {
      component?.updateProps({ command, items });
      if (clientRect) {
        popup?.setProps({
          getReferenceClientRect: () => clientRect() ?? new DOMRect(),
        });
      }
    },
  };
};

const createSuggestion = ({
  onImageUpload,
  onVideoUpload,
}: SuggestionConfig): SlashSuggestion => ({
  command: ({ editor, range, props: item }) => {
    item.command({ editor, range });
  },
  items: ({ query }) => {
    const commands = createSlashCommands(onImageUpload, onVideoUpload);
    return commands.filter((item) =>
      item.title.toLowerCase().includes(query.toLowerCase())
    );
  },
  render: createSlashMenu,
});

interface SlashCommandOptions {
  suggestion: SlashSuggestion;
}

const SlashCommand = Extension.create<SlashCommandOptions>({
  addOptions() {
    return {
      suggestion: createSuggestion({}),
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
  name: "slashCommand",
});

export const createSlashCommandExtension = (config: SuggestionConfig) =>
  SlashCommand.configure({
    suggestion: {
      ...createSuggestion(config),
      char: "/",
    },
  });
