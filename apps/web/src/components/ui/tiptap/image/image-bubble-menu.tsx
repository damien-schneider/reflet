"use client";

import { Toolbar, ToolbarButton } from "@ctrl-ui/react/ui/toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { Icon } from "@phosphor-icons/react";
import {
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";
import type { ImageAlignment } from "@/lib/image-layout";
import { alignmentOf } from "@/lib/image-layout";

const ALIGNMENTS: readonly {
  icon: Icon;
  label: string;
  value: ImageAlignment;
}[] = [
  { icon: TextAlignLeft, label: "Align left", value: "left" },
  { icon: TextAlignCenter, label: "Align center", value: "center" },
  { icon: TextAlignRight, label: "Align right", value: "right" },
];

const BUBBLE_OFFSET_Y = 40;

interface MenuState {
  align: ImageAlignment;
  left: number;
  top: number;
}

/** The menu of the selected image, or nothing when no image is selected. */
const menuOf = (editor: Editor): MenuState | null => {
  const { view } = editor;
  const frame = editor.isActive("image")
    ? view.nodeDOM(view.state.selection.from)
    : null;
  const img = frame instanceof Element ? frame.querySelector("img") : null;
  if (!img) {
    return null;
  }
  const { left, top, width } = img.getBoundingClientRect();
  const page = view.dom.getBoundingClientRect();
  return {
    align: alignmentOf(editor.getAttributes("image").align),
    left: left - page.left + width / 2,
    top: top - page.top - BUBBLE_OFFSET_Y,
  };
};

function useImageMenu(editor: Editor): MenuState | null {
  const [menu, setMenu] = useState<MenuState | null>(null);

  useEffect(() => {
    const updateMenu = () => setMenu(menuOf(editor));
    // Every selection change is a transaction too.
    editor.on("transaction", updateMenu);
    updateMenu();
    return () => {
      editor.off("transaction", updateMenu);
    };
  }, [editor]);

  return menu;
}

export function ImageBubbleMenu({ editor }: { editor: Editor }) {
  const menu = useImageMenu(editor);
  if (!menu) {
    return null;
  }

  const align = (value: ImageAlignment) =>
    editor.chain().focus().updateAttributes("image", { align: value }).run();

  return (
    <div
      className="tiptap-image-bubble-menu pointer-events-auto absolute z-50 -translate-x-1/2"
      style={{ left: menu.left, top: menu.top }}
    >
      <Toolbar aria-label="Image alignment" variant="floating">
        {ALIGNMENTS.map(({ icon: Icon, label, value }) => (
          <Tooltip key={value}>
            <TooltipTrigger
              aria-label={label}
              aria-pressed={menu.align === value}
              render={<ToolbarButton iconOnly onClick={() => align(value)} />}
            >
              <Icon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
      </Toolbar>
    </div>
  );
}
